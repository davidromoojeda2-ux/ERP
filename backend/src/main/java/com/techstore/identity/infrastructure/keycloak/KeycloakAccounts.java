package com.techstore.identity.infrastructure.keycloak;

import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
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
class KeycloakAccounts implements AccountProvider {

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
        this.tokenUrl = issuer + "/protocol/openid-connect/token";
        this.adminBaseUrl = adminBaseUrl(issuer);
        this.properties = properties;
    }

    @Override
    public Optional<Instant> phoneConnectedAt(UUID keycloakSub) {
        JsonNode credentials = getJson("/users/" + keycloakSub + "/credentials");
        Instant earliest = null;
        for (JsonNode credential : credentials) {
            if ("otp".equals(credential.path("type").asString())) {
                long createdMillis = credential.path("createdDate").asLong(0L);
                if (createdMillis > 0L) {
                    Instant created = Instant.ofEpochMilli(createdMillis);
                    if (earliest == null || created.isBefore(earliest)) {
                        earliest = created;
                    }
                }
            }
        }
        return Optional.ofNullable(earliest);
    }

    @Override
    public void removePhone(UUID keycloakSub) {
        JsonNode credentials = getJson("/users/" + keycloakSub + "/credentials");
        for (JsonNode credential : credentials) {
            if ("otp".equals(credential.path("type").asString())) {
                String credentialId = credential.path("id").asString();
                sendWithoutBody("DELETE", "/users/" + keycloakSub + "/credentials/" + credentialId);
            }
        }
    }

    @Override
    public void closeSessions(UUID keycloakSub) {
        sendWithoutBody("POST", "/users/" + keycloakSub + "/logout");
    }

    @Override
    public void setPhoneRequired(UUID keycloakSub, boolean required) {
        String groupId = phoneGroupId();
        String path = "/users/" + keycloakSub + "/groups/" + groupId;
        sendWithoutBody(required ? "PUT" : "DELETE", path);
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

    private static String adminBaseUrl(String issuer) {
        int marker = issuer.indexOf("/realms/");
        if (marker < 0) {
            throw new IllegalArgumentException("techstore.web.issuer no apunta a un realm de Keycloak");
        }
        return issuer.substring(0, marker) + "/admin" + issuer.substring(marker);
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

    private record CachedToken(String value, Instant expiresAt) {}
}
