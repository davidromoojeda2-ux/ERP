package com.techstore.identity.infrastructure.keycloak;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.sun.net.httpserver.HttpServer;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.images.builder.Transferable;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** Adaptador {@link KeycloakAccounts} contra Keycloak 26.8.2 y frente a esperas largas (research R11, T032). */
class KeycloakAccountsIT {

    private static final String SECRET = "secreto-prueba-accounts-1234567890";
    private static final UUID SIN_CELULAR = UUID.fromString("01940000-0000-7000-8000-000000000212");
    private static final UUID CON_CELULAR = UUID.fromString("01940000-0000-7000-8000-000000000210");
    private static final UUID CON_DOS = UUID.fromString("01940000-0000-7000-8000-000000000213");
    private static final Instant CONNECTED_AT = Instant.parse("2027-02-01T10:00:00Z");

    private static GenericContainer<?> keycloak;
    private static KeycloakAccounts accounts;

    @BeforeAll
    static void start() {
        keycloak = new GenericContainer<>("quay.io/keycloak/keycloak:26.8.2")
                .withCommand("start-dev", "--import-realm")
                .withCopyToContainer(Transferable.of(realmJson()), "/opt/keycloak/data/import/techstore-realm.json")
                .withExposedPorts(8080)
                .waitingFor(Wait.forHttp("/realms/techstore").forPort(8080))
                .withStartupTimeout(Duration.ofMinutes(4));
        keycloak.start();
        String issuer = "http://localhost:" + keycloak.getMappedPort(8080) + "/realms/techstore";
        accounts = new KeycloakAccounts(issuer, new KeycloakAdminProperties(null, SECRET));
    }

    @AfterAll
    static void stop() {
        if (keycloak != null) {
            keycloak.stop();
        }
    }

    @Test
    void R11_readsConnectionDateRemovesPhoneAndSyncsGroup() {
        assertThat(accounts.phonesConnectedAt(SIN_CELULAR)).isEmpty();
        assertThat(accounts.phonesConnectedAt(CON_CELULAR)).containsExactly(CONNECTED_AT);

        accounts.setPhoneRequired(SIN_CELULAR, true);
        assertThat(groupsOf(SIN_CELULAR)).containsExactly("codigo-celular");
        accounts.setPhoneRequired(SIN_CELULAR, false);
        assertThat(groupsOf(SIN_CELULAR)).isEmpty();

        accounts.removePhone(CON_CELULAR);
        accounts.closeSessions(CON_CELULAR);
        assertThat(accounts.phonesConnectedAt(CON_CELULAR)).isEmpty();
    }

    @Test
    void SC_007_keepsOnlyTheFirstPhone() {
        assertThat(accounts.phonesConnectedAt(CON_DOS)).containsExactly(CONNECTED_AT, CONNECTED_AT.plusSeconds(60));

        accounts.removeExtraPhones(CON_DOS);

        assertThat(accounts.phonesConnectedAt(CON_DOS)).containsExactly(CONNECTED_AT);
    }

    @Test
    void R11_anAccountDeletedInKeycloakDoesNotKeepTheEventPending() {
        assertThatCode(() -> accounts.setPhoneRequired(UUID.randomUUID(), true)).doesNotThrowAnyException();
    }

    @Test
    void R11_usesTheInternalAddressAndNotThePublicOne() {
        KeycloakAccounts internal = new KeycloakAccounts(
                "https://ingreso.techstore.invalid/realms/techstore",
                new KeycloakAdminProperties("http://localhost:" + keycloak.getMappedPort(8080) + "/", SECRET));

        assertThat(internal.phonesConnectedAt(SIN_CELULAR)).isEmpty();
    }

    @Test
    void R11_slowOrDownKeycloakFailsWithinFiveSecondsAsUnavailable() throws IOException {
        CountDownLatch release = new CountDownLatch(1);
        HttpServer slow = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        slow.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        slow.createContext("/realms/techstore", exchange -> {
            try {
                release.await();
            } catch (InterruptedException stop) {
                Thread.currentThread().interrupt();
            }
            exchange.close();
        });
        slow.start();
        try {
            KeycloakAccounts hanging = new KeycloakAccounts(
                    "http://localhost:" + slow.getAddress().getPort() + "/realms/techstore",
                    new KeycloakAdminProperties(null, SECRET));
            Instant started = Instant.now();
            assertThatThrownBy(() -> hanging.phonesConnectedAt(SIN_CELULAR))
                    .isInstanceOf(BusinessException.class)
                    .satisfies(error -> {
                        BusinessException business = (BusinessException) error;
                        assertThat(business.kind()).isEqualTo(ErrorKind.UNAVAILABLE);
                        assertThat(business.code()).isEqualTo("IDENTITY_PROVIDER_UNAVAILABLE");
                    });
            assertThat(Duration.between(started, Instant.now())).isLessThan(Duration.ofSeconds(8));
        } finally {
            release.countDown();
            slow.stop(0);
        }
    }

    private static List<String> groupsOf(UUID user) {
        String realm = "http://localhost:" + keycloak.getMappedPort(8080);
        LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", "techstore-identity");
        form.add("client_secret", SECRET);
        String token = RestClient.create()
                .post()
                .uri(realm + "/realms/techstore/protocol/openid-connect/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(JsonNode.class)
                .get("access_token")
                .asString();
        JsonNode groups = RestClient.create()
                .get()
                .uri(realm + "/admin/realms/techstore/users/" + user + "/groups")
                .header("Authorization", "Bearer " + token)
                .retrieve()
                .body(JsonNode.class);
        List<String> names = new ArrayList<>();
        groups.forEach(group -> names.add(group.get("name").asString()));
        return names;
    }

    private static String realmJson() {
        ObjectNode realm = (ObjectNode) JsonMapper.shared()
                .readTree(Path.of("../infra/keycloak/realm-techstore.json").toFile());
        realm.get("clients").forEach(client -> {
            if ("techstore-identity".equals(client.get("clientId").asString())) {
                ((ObjectNode) client).put("secret", SECRET);
            }
        });
        ArrayNode users = realm.withArrayProperty("users");
        addUser(users, SIN_CELULAR, "jramos");
        addUser(users, CON_CELULAR, "eparedes", CONNECTED_AT);
        // El más nuevo primero: manda la fecha, no el orden
        addUser(users, CON_DOS, "scampos", CONNECTED_AT.plusSeconds(60), CONNECTED_AT);
        return realm.toString();
    }

    private static void addUser(ArrayNode users, UUID id, String username, Instant... phones) {
        ObjectNode user = users.addObject();
        user.put("id", id.toString()).put("username", username).put("enabled", true);
        ArrayNode credentials = user.putArray("credentials");
        credentials
                .addObject()
                .put("type", "password")
                .put("value", "ClaveDePrueba123")
                .put("temporary", false);
        for (Instant connectedAt : phones) {
            credentials
                    .addObject()
                    .put("type", "otp")
                    .put("userLabel", "Celular " + connectedAt)
                    .put("createdDate", connectedAt.toEpochMilli())
                    .put("secretData", "{\"value\":\"SecretoElenaPrueba20\"}")
                    .put(
                            "credentialData",
                            "{\"subType\":\"totp\",\"period\":30,\"digits\":6,\"counter\":0,\"algorithm\":\"HmacSHA1\"}");
        }
    }
}
