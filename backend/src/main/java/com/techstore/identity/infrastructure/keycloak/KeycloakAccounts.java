package com.techstore.identity.infrastructure.keycloak;

import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.domain.account.ConnectedPhone;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/**
 * Cliente HTTP mínimo hacia la API de administración de Keycloak (research R11). Ninguna llamada espera más de 5 s.
 */
@Component
final class KeycloakAccounts implements AccountProvider {

    /** Keycloak no toca lo que no llega; devolverlo desharía lo que otra persona cambió tras leerlo. */
    private static final Set<String> CHANGED_BY_OTHERS = Set.of("requiredActions", "enabled");

    private static final Logger LOG = LoggerFactory.getLogger(KeycloakAccounts.class);
    private static final String CLIENT_ID = "techstore-identity";

    /** El ingreso de la app y sus cambios de Mi cuenta: con los dos se queda con tokens (specs/009, R17). */
    private static final Set<String> APP_CLIENTS = Set.of("techstore-app", "techstore-app-account");

    private static final String PHONE_GROUP = "codigo-celular";
    private static final Duration TOKEN_MARGIN = Duration.ofSeconds(15);
    private static final Duration LOCK_DURATION = Duration.ofMinutes(15);

    /** Atributo con la clave del intento que creó la cuenta (research R12). */
    private static final String ERP_KEY = "erp_key";

    private final RestClient http;
    private final String tokenUrl;
    private final String adminBaseUrl;
    private final KeycloakAdminProperties properties;

    private CachedToken cachedToken;
    private volatile String phoneGroupId;

    KeycloakAccounts(@Value("${techstore.web.issuer}") String issuer, KeycloakAdminProperties properties) {
        KeycloakRealm realm = KeycloakRealm.of(issuer, properties);
        this.http = KeycloakRealm.http();
        this.tokenUrl = realm.openid() + "/token";
        this.adminBaseUrl = realm.admin();
        this.properties = properties;
    }

    @Override
    public UUID createAccount(String username, String email, UUID creationKey) {
        ObjectNode user = JsonMapper.shared().createObjectNode();
        user.put("username", username).put("enabled", true).put("emailVerified", false);
        if (email != null) {
            user.put("email", email);
        }
        user.putObject("attributes").putArray(ERP_KEY).add(creationKey.toString());
        try {
            URI location = withServiceToken(token -> http.post()
                    .uri(adminBaseUrl + "/users")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(user)
                    .retrieve()
                    .toBodilessEntity()
                    .getHeaders()
                    .getLocation());
            if (location == null) {
                throw unavailable();
            }
            String path = location.getPath();
            return UUID.fromString(path.substring(path.lastIndexOf('/') + 1));
        } catch (BusinessException failure) {
            if (failure.getCause() instanceof HttpClientErrorException.Conflict) {
                return adopt(username, creationKey);
            }
            throw failure;
        }
    }

    /** Ya existe: si la creó este mismo intento y se cortó antes de guardarla en el ERP, se usa (research R12). */
    private UUID adopt(String username, UUID creationKey) {
        JsonNode found = getJson("/users?exact=true&briefRepresentation=false&username="
                + URLEncoder.encode(username, StandardCharsets.UTF_8));
        for (JsonNode user : found) {
            boolean sameAttempt = creationKey
                    .toString()
                    .equals(user.path("attributes").path(ERP_KEY).path(0).asString(""));
            if (username.equals(user.path("username").asString()) && sameAttempt) {
                return UUID.fromString(user.path("id").asString());
            }
        }
        throw new BusinessException(ErrorKind.CONFLICT, "USERNAME_TAKEN");
    }

    @Override
    public void setTemporaryPassword(UUID keycloakSub, String password) {
        ObjectNode credential = JsonMapper.shared().createObjectNode();
        credential.put("type", "password").put("value", password).put("temporary", true);
        sendJson("PUT", "/users/" + keycloakSub + "/reset-password", credential);
        closeSessions(keycloakSub);
        sendWithoutBody("DELETE", attemptsOf(keycloakSub));
    }

    @Override
    public void expireTemporaryPassword(UUID keycloakSub, Instant dueAt) {
        JsonNode user;
        try {
            user = getJson("/users/" + keycloakSub);
        } catch (BusinessException failure) {
            if (failure.getCause() instanceof HttpClientErrorException.NotFound) {
                return;
            }
            throw failure;
        }
        boolean stillTemporary = false;
        for (JsonNode action : user.path("requiredActions")) {
            stillTemporary |= "UPDATE_PASSWORD".equals(action.asString());
        }
        if (!stillTemporary) {
            return;
        }
        for (JsonNode credential : getJson("/users/" + keycloakSub + "/credentials")) {
            boolean due = Instant.ofEpochMilli(credential.path("createdDate").asLong(0L))
                    .isBefore(dueAt);
            if (due && "password".equals(credential.path("type").asString())) {
                sendWithoutBody(
                        "DELETE",
                        "/users/" + keycloakSub + "/credentials/"
                                + credential.path("id").asString());
            }
        }
    }

    @Override
    public void updateEmail(UUID keycloakSub, String email) {
        ObjectNode user = (ObjectNode) getJson("/users/" + keycloakSub);
        user.put("email", email == null ? "" : email).put("emailVerified", false);
        user.remove(CHANGED_BY_OTHERS);
        sendJson("PUT", "/users/" + keycloakSub, user);
    }

    /**
     * Keycloak no lista los bloqueados: se leen sus eventos de bloqueo de los últimos 15 minutos y se confirma cada
     * uno (research R15). Si no responde, la lista sale igual, sin el dato.
     */
    @Override
    public Set<UUID> lockedAccounts() {
        try {
            Instant since = Instant.now().minus(LOCK_DURATION);
            Set<UUID> candidates = new HashSet<>();
            for (JsonNode event : events("USER_DISABLED_BY_TEMPORARY_LOCKOUT", since)) {
                if (!event.path("userId").asString("").isEmpty()) {
                    candidates.add(UUID.fromString(event.path("userId").asString()));
                }
            }
            Set<UUID> locked = new HashSet<>();
            for (UUID candidate : candidates) {
                if (isLocked(getJson(attemptsOf(candidate)))) {
                    locked.add(candidate);
                }
            }
            return locked;
        } catch (BusinessException unavailable) {
            LOG.warn("Keycloak no dijo quién está bloqueado: la lista sale sin ese dato");
            return Set.of();
        }
    }

    /** Del más nuevo al más antiguo. Keycloak filtra por día: la hora se revisa aquí. */
    private List<JsonNode> events(String filter, Instant since) {
        JsonNode found = getJson("/events?max=500&type=" + filter + "&dateFrom="
                + LocalDate.ofInstant(since, ZoneOffset.UTC).minusDays(1));
        return found.valueStream()
                .filter(event ->
                        !Instant.ofEpochMilli(event.path("time").asLong(0L)).isBefore(since))
                .toList();
    }

    @Override
    public List<CredentialChange> credentialChanges(Instant since) {
        return credentialChanges("UPDATE_CREDENTIAL", since);
    }

    @Override
    public List<CredentialChange> credentialChanges(UUID keycloakSub, Instant since) {
        return credentialChanges("UPDATE_CREDENTIAL&user=" + keycloakSub, since);
    }

    private List<CredentialChange> credentialChanges(String filter, Instant since) {
        return events(filter, since).reversed().stream()
                .map(KeycloakAccounts::credentialChange)
                .flatMap(Optional::stream)
                .toList();
    }

    private static Optional<CredentialChange> credentialChange(JsonNode event) {
        CredentialKind kind =
                switch (event.path("details").path("credential_type").asString("")) {
                    case "password" -> CredentialKind.PASSWORD;
                    case "otp" -> CredentialKind.PHONE;
                    default -> null;
                };
        String sub = event.path("userId").asString("");
        if (kind == null || sub.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(new CredentialChange(
                UUID.fromString(event.path("id").asString()),
                UUID.fromString(sub),
                kind,
                Instant.ofEpochMilli(event.path("time").asLong()),
                event.path("details").path("code_id").asString(null),
                APP_CLIENTS.contains(event.path("clientId").asString(""))));
    }

    @Override
    public Optional<AccountState> stateOf(UUID keycloakSub) {
        try {
            JsonNode attempts = getJson(attemptsOf(keycloakSub));
            Lock lock = isLocked(attempts)
                    ? new Lock(
                            Instant.ofEpochMilli(attempts.path("lastFailure").asLong(0L)),
                            Instant.ofEpochSecond(
                                    attempts.path("failedLoginNotBefore").asLong(0L)))
                    : null;
            List<AppSession> appSessions = new ArrayList<>();
            for (JsonNode session : getJson("/users/" + keycloakSub + "/sessions")) {
                if (belongsToTheApp(session)) {
                    appSessions.add(new AppSession(
                            session.path("id").asString(),
                            Instant.ofEpochMilli(session.path("start").asLong(0L))));
                }
            }
            return Optional.of(new AccountState(lock, appSessions));
        } catch (BusinessException unavailable) {
            LOG.warn("Keycloak no dijo si la cuenta está bloqueada: la ficha sale sin ese dato");
            return Optional.empty();
        }
    }

    private static boolean belongsToTheApp(JsonNode session) {
        for (JsonNode client : session.path("clients")) {
            if (APP_CLIENTS.contains(client.asString())) {
                return true;
            }
        }
        return false;
    }

    @Override
    public boolean unlock(UUID keycloakSub) {
        if (!isLocked(getJson(attemptsOf(keycloakSub)))) {
            return false;
        }
        sendWithoutBody("DELETE", attemptsOf(keycloakSub));
        return true;
    }

    private static String attemptsOf(UUID keycloakSub) {
        return "/attack-detection/brute-force/users/" + keycloakSub;
    }

    private static boolean isLocked(JsonNode attempts) {
        return attempts.path("disabled").asBoolean(false);
    }

    @Override
    public void setEnabled(UUID keycloakSub, boolean enabled) {
        try {
            ObjectNode user = (ObjectNode) getJson("/users/" + keycloakSub);
            if (user.path("enabled").asBoolean(false) != enabled) {
                user.remove(CHANGED_BY_OTHERS);
                sendJson("PUT", "/users/" + keycloakSub, user.put("enabled", enabled));
            }
        } catch (BusinessException failure) {
            ignoreIfMissing(failure, keycloakSub);
        }
    }

    /** Una cuenta borrada en Keycloak no tiene nada que cortar: el evento no se reintenta para siempre. */
    private static void ignoreIfMissing(BusinessException failure, UUID keycloakSub) {
        if (!(failure.getCause() instanceof HttpClientErrorException.NotFound)) {
            throw failure;
        }
        LOG.warn("La cuenta {} ya no existe en Keycloak", keycloakSub);
    }

    @Override
    public List<Instant> phonesConnectedAt(UUID keycloakSub) {
        return phones(keycloakSub).stream().map(ConnectedPhone::connectedAt).toList();
    }

    @Override
    public void removePhone(UUID keycloakSub) {
        phones(keycloakSub).forEach(phone -> removePhone(keycloakSub, phone.id()));
    }

    @Override
    public void removeExtraPhones(UUID keycloakSub) {
        phones(keycloakSub).stream().skip(1).forEach(phone -> removePhone(keycloakSub, phone.id()));
    }

    /** Del primero al último. Sin fecha cuenta como el más antiguo: nunca como recién conectado. */
    @Override
    public List<ConnectedPhone> phones(UUID keycloakSub) {
        List<ConnectedPhone> phones = new ArrayList<>();
        for (JsonNode credential : getJson("/users/" + keycloakSub + "/credentials")) {
            if ("otp".equals(credential.path("type").asString())) {
                Instant connectedAt =
                        Instant.ofEpochMilli(credential.path("createdDate").asLong(0L));
                phones.add(
                        new ConnectedPhone(UUID.fromString(credential.path("id").asString()), connectedAt));
            }
        }
        phones.sort(Comparator.comparing(ConnectedPhone::connectedAt));
        return phones;
    }

    @Override
    public void removePhone(UUID keycloakSub, UUID phoneId) {
        try {
            sendWithoutBody("DELETE", "/users/" + keycloakSub + "/credentials/" + phoneId);
        } catch (BusinessException failure) {
            if (!(failure.getCause() instanceof HttpClientErrorException.NotFound)) {
                throw failure;
            }
        }
    }

    @Override
    public void closeSessions(UUID keycloakSub) {
        try {
            sendWithoutBody("POST", "/users/" + keycloakSub + "/logout");
        } catch (BusinessException failure) {
            ignoreIfMissing(failure, keycloakSub);
        }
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

    private void sendJson(String method, String path, JsonNode body) {
        withServiceToken(token -> http.method(org.springframework.http.HttpMethod.valueOf(method))
                .uri(adminBaseUrl + path)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toBodilessEntity());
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

    private record CachedToken(String value, Instant expiresAt) {}
}
