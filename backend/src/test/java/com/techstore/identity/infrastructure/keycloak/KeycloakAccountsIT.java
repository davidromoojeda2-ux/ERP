package com.techstore.identity.infrastructure.keycloak;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.awaitility.Awaitility.await;

import com.sun.net.httpserver.HttpServer;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.identity.KeycloakLogin;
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

/**
 * Adaptador {@link KeycloakAccounts} contra Keycloak 26.8.4 y frente a esperas largas (research R11, R12, R13, R15,
 * T032, T046).
 */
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
        keycloak = new GenericContainer<>("quay.io/keycloak/keycloak:26.8.4")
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
    void R12_createsWithoutPasswordAndAdoptsItsOwnAccountOnRetry() {
        UUID key = UUID.randomUUID();

        UUID sub = accounts.createAccount("rsalinas", "rsalinas@example.com", key);

        assertThat(accounts.createAccount("rsalinas", "rsalinas@example.com", key))
                .isEqualTo(sub);
        assertThat(admin("/users/" + sub).at("/attributes/erp_key/0").asString())
                .isEqualTo(key.toString());
        assertThat(passwords(sub)).isZero();
    }

    @Test
    void CU19_E21_anAccountThatIsNotOursKeepsItsUsername() {
        assertThatThrownBy(() -> accounts.createAccount("JRamos", null, UUID.randomUUID()))
                .isInstanceOf(BusinessException.class)
                .extracting(error -> ((BusinessException) error).code())
                .isEqualTo("USERNAME_TAKEN");
    }

    @Test
    void R13_aTemporaryPasswordAsksForANewOneAndExpires() {
        UUID sub = accounts.createAccount("lquispe", null, UUID.randomUUID());

        accounts.setTemporaryPassword(sub, "cable-mesa-74-lima");
        assertThat(admin("/users/" + sub).get("requiredActions").toString()).contains("UPDATE_PASSWORD");
        assertThat(passwords(sub)).isOne();

        accounts.expireTemporaryPassword(sub);
        assertThat(passwords(sub)).isZero();
    }

    @Test
    void R13_anOwnPasswordDoesNotExpire() {
        accounts.expireTemporaryPassword(SIN_CELULAR);
        accounts.expireTemporaryPassword(UUID.randomUUID());

        assertThat(passwords(SIN_CELULAR)).isOne();
    }

    @Test
    void FR_016_changesTheEmail() {
        UUID sub = accounts.createAccount("mtorres", "antes@example.com", UUID.randomUUID());

        accounts.updateEmail(sub, "despues@example.com");

        assertThat(admin("/users/" + sub).get("email").asString()).isEqualTo("despues@example.com");
        assertThat(admin("/users/" + sub).get("username").asString()).isEqualTo("mtorres");
    }

    @Test
    void R15_fiveWrongPasswordsLockTheAccount() throws Exception {
        UUID sub = accounts.createAccount("hflores", null, UUID.randomUUID());
        accounts.setTemporaryPassword(sub, "cable-mesa-74-lima");
        assertThat(accounts.lockedAccounts()).doesNotContain(sub);

        for (int attempt = 1; attempt <= 5; attempt++) {
            new KeycloakLogin(new TestBrowser(0), issuer()).login("hflores", "equivocada-" + attempt);
        }

        await().atMost(Duration.ofSeconds(10))
                .until(() -> accounts.lockedAccounts().contains(sub));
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
            // R15: sin respuesta, la lista sale igual, sin el dato del bloqueo
            assertThat(hanging.lockedAccounts()).isEmpty();
        } finally {
            release.countDown();
            slow.stop(0);
        }
    }

    private static String issuer() {
        return "http://localhost:" + keycloak.getMappedPort(8080) + "/realms/techstore";
    }

    private static int passwords(UUID user) {
        int count = 0;
        for (JsonNode credential : admin("/users/" + user + "/credentials")) {
            count += "password".equals(credential.get("type").asString()) ? 1 : 0;
        }
        return count;
    }

    private static JsonNode admin(String path) {
        return RestClient.create()
                .get()
                .uri("http://localhost:" + keycloak.getMappedPort(8080) + "/admin/realms/techstore" + path)
                .header("Authorization", "Bearer " + token())
                .retrieve()
                .body(JsonNode.class);
    }

    private static String token() {
        LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", "techstore-identity");
        form.add("client_secret", SECRET);
        return RestClient.create()
                .post()
                .uri(issuer() + "/protocol/openid-connect/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(JsonNode.class)
                .get("access_token")
                .asString();
    }

    private static List<String> groupsOf(UUID user) {
        List<String> names = new ArrayList<>();
        admin("/users/" + user + "/groups")
                .forEach(group -> names.add(group.get("name").asString()));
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
