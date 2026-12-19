package com.techstore.identity.infrastructure.keycloak;

import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;

/**
 * Cliente HTTP mínimo hacia la API de administración de Keycloak (research R11). Ninguna llamada espera más de 5 s.
 */
@Component
final class KeycloakAccounts implements AccountProvider {

    private static final Logger LOG = LoggerFactory.getLogger(KeycloakAccounts.class);
    private static final String CLIENT_ID = "techstore-identity";
    private static final String PHONE_GROUP = "codigo-celular";
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(2);
    private static final Duration READ_TIMEOUT = Duration.ofSeconds(5);
    private static final Duration TOKEN_MARGIN = Duration.ofSeconds(15);

    private final RestClient http;
    private final String tokenUrl;
    private final String adminBaseUrl;
    private final KeycloakAdminProperties properties;

    private CachedToken cachedToken;
    private volatile String phoneGroupId;

    KeycloakAccounts(@Value("${techstore.web.issuer}") String issuer, KeycloakAdminProperties properties) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(CONNECT_TIMEOUT);
        factory.setReadTimeout(READ_TIMEOUT);
        this.http = RestClient.builder().requestFactory(factory).build();
        int realm = issuer.indexOf("/realms/");
        if (realm < 0) {
            throw new IllegalArgumentException("techstore.web.issuer no apunta a un realm de Keycloak");
        }
        String server = properties.url().isEmpty() ? issuer.substring(0, realm) : properties.url();
        this.tokenUrl = server + issuer.substring(realm) + "/protocol/openid-connect/token";
        this.adminBaseUrl = server + "/admin" + issuer.substring(realm);
        this.properties = properties;
    }

    @Override
    public List<Instant> phonesConnectedAt(UUID keycloakSub) {
        return phones(keycloakSub).stream().map(Phone::connectedAt).toList();
    }

    @Override
    public void removePhone(UUID keycloakSub) {
        phones(keycloakSub).forEach(phone -> delete(keycloakSub, phone));
    }

    @Override
    public void removeExtraPhones(UUID keycloakSub) {
        phones(keycloakSub).stream().skip(1).forEach(phone -> delete(keycloakSub, phone));
    }

    /** Del primero al último. Sin fecha cuenta como el más antiguo: nunca como recién conectado. */
    private List<Phone> phones(UUID keycloakSub) {
        List<Phone> phones = new ArrayList<>();
        for (JsonNode credential : getJson("/users/" + keycloakSub + "/credentials")) {
            if ("otp".equals(credential.path("type").asString())) {
                Instant connectedAt =
                        Instant.ofEpochMilli(credential.path("createdDate").asLong(0L));
                phones.add(new Phone(credential.path("id").asString(), connectedAt));
            }
        }
        phones.sort(Comparator.comparing(Phone::connectedAt));
        return phones;
    }

    private void delete(UUID keycloakSub, Phone phone) {
        sendWithoutBody("DELETE", "/users/" + keycloakSub + "/credentials/" + phone.id());
    }

    @Override
    public void closeSessions(UUID keycloakSub) {
        sendWithoutBody("POST", "/users/" + keycloakSub + "/logout");
    }

    @Override
    public void setPhoneRequired(UUID keycloakSub, boolean required) {
        String path = "/users/" + keycloakSub + "/groups/" + phoneGroupId();
        try {
            sendWithoutBody(required ? "PUT" : "DELETE", path);
        } catch (BusinessException failure) {
            if (!(failure.getCause() instanceof HttpClientErrorException.NotFound) || exists(keycloakSub)) {
                // El grupo pudo crearse de nuevo con otro identificador
                phoneGroupId = null;
                throw failure;
            }
            LOG.warn("La cuenta {} ya no existe en Keycloak: no hay a quién pedirle el código", keycloakSub);
        }
    }

    private boolean exists(UUID keycloakSub) {
        try {
            getJson("/users/" + keycloakSub);
            return true;
        } catch (BusinessException failure) {
            if (failure.getCause() instanceof HttpClientErrorException.NotFound) {
                return false;
            }
            throw failure;
        }
    }

    private String phoneGroupId() {
        String known = phoneGroupId;
        if (known != null) {
            return known;
        }
        JsonNode groups = getJson("/groups?search=" + PHONE_GROUP + "&exact=true");
        for (JsonNode group : groups) {
            if (PHONE_GROUP.equals(group.path("name").asString())) {
                String id = group.path("id").asString();
                phoneGroupId = id;
                return id;
            }
        }
        throw unavailable();
    }

    private JsonNode getJson(String path) {
        return withServiceToken(token -> http.get()
                .uri(adminBaseUrl + path)
                .header("Authorization", "Bearer " + token)
                .retrieve()
                .body(JsonNode.class));
    }

    private void sendWithoutBody(String method, String path) {
        withServiceToken(token -> {
            RestClient.RequestBodySpec request = http.method(org.springframework.http.HttpMethod.valueOf(method))
                    .uri(adminBaseUrl + path)
                    .header("Authorization", "Bearer " + token);
            request.retrieve().toBodilessEntity();
            return null;
        });
    }

    private <T> T withServiceToken(TokenAction<T> action) {
        try {
            return action.run(serviceToken(false));
        } catch (HttpClientErrorException.Unauthorized expired) {
            try {
                return action.run(serviceToken(true));
            } catch (RestClientException failure) {
                throw unavailable(failure);
            }
        } catch (RestClientException failure) {
            throw unavailable(failure);
        }
    }

    private synchronized String serviceToken(boolean forceRefresh) {
        Instant now = Instant.now();
        if (!forceRefresh && cachedToken != null && cachedToken.expiresAt().isAfter(now)) {
            return cachedToken.value();
        }
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", CLIENT_ID);
        form.add("client_secret", properties.secret());

        JsonNode response = http.post()
                .uri(tokenUrl)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(JsonNode.class);
        if (response == null || response.path("access_token").asString("").isBlank()) {
            throw unavailable();
        }
        long expiresIn = response.path("expires_in").asLong(60L);
        Instant expiresAt = now.plusSeconds(Math.max(1L, expiresIn)).minus(TOKEN_MARGIN);
        cachedToken = new CachedToken(response.get("access_token").asString(), expiresAt);
        return cachedToken.value();
    }

    private static BusinessException unavailable() {
        return new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE");
    }

    private static BusinessException unavailable(RestClientException cause) {
        BusinessException exception = unavailable();
        exception.initCause(cause);
        return exception;
    }

    @FunctionalInterface
    private interface TokenAction<T> {
        T run(String token);
    }

    private record Phone(String id, Instant connectedAt) {}

    private record CachedToken(String value, Instant expiresAt) {}
}
