package com.techstore.identity.infrastructure.keycloak;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.sun.net.httpserver.HttpServer;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.images.builder.Transferable;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** Adaptador {@link KeycloakAccounts} contra Keycloak 26.8.2 y frente a esperas largas (research R11, T032). */
class KeycloakAccountsIT {

    private static final String SECRET = "secreto-prueba-accounts-1234567890";
    private static final UUID SIN_CELULAR = UUID.fromString("01940000-0000-7000-8000-000000000212");
    private static final UUID CON_CELULAR = UUID.fromString("01940000-0000-7000-8000-000000000210");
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
        accounts = new KeycloakAccounts(issuer, new KeycloakAdminProperties(SECRET));
    }

    @AfterAll
    static void stop() {
        if (keycloak != null) {
            keycloak.stop();
        }
    }

    @Test
    void R11_readsConnectionDateRemovesPhoneAndSyncsGroup() {
        assertThat(accounts.phoneConnectedAt(SIN_CELULAR)).isEmpty();
        assertThat(accounts.phoneConnectedAt(CON_CELULAR)).hasValue(CONNECTED_AT);

        accounts.setPhoneRequired(SIN_CELULAR, true);
        accounts.setPhoneRequired(SIN_CELULAR, false);

        accounts.removePhone(CON_CELULAR);
        accounts.closeSessions(CON_CELULAR);
        assertThat(accounts.phoneConnectedAt(CON_CELULAR)).isEmpty();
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
                    new KeycloakAdminProperties(SECRET));
            Instant started = Instant.now();
            assertThatThrownBy(() -> hanging.phoneConnectedAt(SIN_CELULAR))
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

    private static String realmJson() {
        ObjectNode realm = (ObjectNode) JsonMapper.shared()
                .readTree(Path.of("../infra/keycloak/realm-techstore.json").toFile());
        realm.get("clients").forEach(client -> {
            if ("techstore-identity".equals(client.get("clientId").asString())) {
                ((ObjectNode) client).put("secret", SECRET);
            }
        });
        ArrayNode users = realm.withArrayProperty("users");
        addUser(users, SIN_CELULAR, "jramos", null);
        addUser(users, CON_CELULAR, "eparedes", "SecretoElenaPrueba20");
        return realm.toString();
    }

    private static void addUser(ArrayNode users, UUID id, String username, String otpSecret) {
        ObjectNode user = users.addObject();
        user.put("id", id.toString()).put("username", username).put("enabled", true);
        ArrayNode credentials = user.putArray("credentials");
        credentials
                .addObject()
                .put("type", "password")
                .put("value", "ClaveDePrueba123")
                .put("temporary", false);
        if (otpSecret != null) {
            credentials
                    .addObject()
                    .put("type", "otp")
                    .put("userLabel", "Celular")
                    .put("createdDate", CONNECTED_AT.toEpochMilli())
                    .put("secretData", "{\"value\":\"" + otpSecret + "\"}")
                    .put(
                            "credentialData",
                            "{\"subType\":\"totp\",\"period\":30,\"digits\":6,\"counter\":0,\"algorithm\":\"HmacSHA1\"}");
        }
    }
}
