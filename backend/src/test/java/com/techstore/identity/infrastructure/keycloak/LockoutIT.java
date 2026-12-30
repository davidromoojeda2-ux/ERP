package com.techstore.identity.infrastructure.keycloak;

import static com.techstore.identity.KeycloakLogin.WRONG_PASSWORD;
import static com.techstore.identity.KeycloakLogin.backInTheWeb;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.awaitility.Awaitility.await;

import com.techstore.KeycloakServer;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.identity.KeycloakLogin;
import com.techstore.identity.application.port.out.AccountProvider.AccountState;
import com.techstore.identity.application.port.out.AccountProvider.Lock;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** Bloqueo por intentos con un Keycloak real y el realm del repositorio (T069, CU19_E38, CU19_E39, research R15). */
class LockoutIT {

    private static final String REALM = "techstore-intentos";
    private static final String SECRET = UUID.randomUUID().toString();
    private static final String PASSWORD = UUID.randomUUID().toString();
    private static final String OTP_SECRET =
            UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    private static final String WRONG_CODE = "Código incorrecto. Espera el siguiente.";
    private static final UUID MARCO = UUID.randomUUID();
    private static final UUID HUGO = UUID.randomUUID();
    private static final UUID SILVIA = UUID.randomUUID();

    private static String issuer;
    private static KeycloakAccounts accounts;

    @BeforeAll
    static void createRealm() {
        ObjectNode realm = KeycloakServer.repositoryRealm();
        realm.get("clients").forEach(client -> {
            if ("techstore-identity".equals(client.get("clientId").asString())) {
                ((ObjectNode) client).put("secret", SECRET);
            }
        });
        ArrayNode users = realm.withArrayProperty("users");
        addUser(users, MARCO, "mhuaman");
        addUser(users, HUGO, "hsalas");
        addUser(users, SILVIA, "scampos")
                .addObject()
                .put("type", "otp")
                .put("userLabel", "Celular")
                .put("secretData", "{\"value\":\"" + OTP_SECRET + "\"}")
                .put(
                        "credentialData",
                        "{\"subType\":\"totp\",\"period\":30,\"digits\":6,\"counter\":0,\"algorithm\":\"HmacSHA1\"}");
        issuer = KeycloakServer.createRealm(REALM, realm);
        accounts = new KeycloakAccounts(issuer, new KeycloakAdminProperties(null, SECRET, SECRET));
    }

    @Test
    void CU19_E38_afterFiveFailuresNotEvenTheRightPasswordEntersAndAnUnknownUserSeesTheSame() throws Exception {
        for (int attempt = 1; attempt <= 5; attempt++) {
            String known = login("mhuaman", "equivocada-" + attempt).body();
            String unknown = login("nadie", "equivocada-" + attempt).body();
            assertThat(known).contains(WRONG_PASSWORD);
            assertThat(unknown).contains(WRONG_PASSWORD);
            slowDown();
        }
        awaitLock(MARCO);

        HttpResponse<String> rightPassword = login("mhuaman", PASSWORD);
        assertThat(rightPassword.statusCode()).isEqualTo(200);
        assertThat(rightPassword.body()).contains(WRONG_PASSWORD).doesNotContain("bloque");
        assertThat(login("nadie", PASSWORD).body()).contains(WRONG_PASSWORD).doesNotContain("bloque");
    }

    @Test
    void CU19_E39_saysWhenItWasLockedAndUntilWhenAndUnlockingLetsThemInAtOnce() throws Exception {
        assertThat(accounts.stateOf(HUGO).map(AccountState::lock)).isEmpty();
        assertThat(accounts.unlock(HUGO)).isFalse();

        for (int attempt = 1; attempt <= 5; attempt++) {
            login("hsalas", "equivocada-" + attempt);
            slowDown();
        }
        awaitLock(HUGO);

        Lock lock = accounts.stateOf(HUGO).orElseThrow().lock();
        assertThat(lock.since()).isCloseTo(Instant.now(), within(20, ChronoUnit.SECONDS));
        assertThat(Duration.between(lock.since(), lock.until()))
                .isBetween(Duration.ofSeconds(898), Duration.ofSeconds(901));

        assertThat(accounts.unlock(HUGO)).isTrue();

        assertThat(accounts.stateOf(HUGO).orElseThrow().lock()).isNull();
        assertThat(accounts.lockedAccounts()).doesNotContain(HUGO);
        assertThat(backInTheWeb(login("hsalas", PASSWORD))).isTrue();
    }

    @Test
    void FR_023_fiveWrongCodesLockTheAccountToo() throws Exception {
        KeycloakLogin browser = new KeycloakLogin(new TestBrowser(0), issuer);
        HttpResponse<String> page = browser.login("scampos", PASSWORD);
        for (int attempt = 1; attempt <= 5; attempt++) {
            page = browser.code(page, TotpCodes.wrong(OTP_SECRET));
            assertThat(page.body()).contains(WRONG_CODE);
            slowDown();
        }
        awaitLock(SILVIA);

        assertThat(login("scampos", PASSWORD).body()).contains(WRONG_PASSWORD);
    }

    /** Quien olvidó su contraseña suele llegar ya bloqueado (CU19_E40). */
    @Test
    void CU19_E40_aNewPasswordLetsInWhoWasLocked() throws Exception {
        UUID sub = accounts.createAccount("jramos", null, UUID.randomUUID());
        accounts.setTemporaryPassword(sub, "cable-mesa-74-lima");
        for (int attempt = 1; attempt <= 5; attempt++) {
            login("jramos", "equivocada-" + attempt);
            slowDown();
        }
        awaitLock(sub);
        accounts.setTemporaryPassword(sub, "cable-mesa-75-lima");
        assertThat(login("jramos", "cable-mesa-75-lima").body()).contains(KeycloakLogin.UPDATE_FORM);
    }

    private static HttpResponse<String> login(String username, String password) throws Exception {
        return new KeycloakLogin(new TestBrowser(0), issuer).login(username, password);
    }

    /** Dos fallos en menos de un segundo son de un programa: Keycloak lo frena un minuto, no quince. */
    private static void slowDown() throws InterruptedException {
        Thread.sleep(1_050);
    }

    /** Keycloak cuenta los fallos en segundo plano. */
    private static void awaitLock(UUID user) {
        await().atMost(Duration.ofSeconds(10))
                .until(() -> accounts.lockedAccounts().contains(user));
    }

    private static ArrayNode addUser(ArrayNode users, UUID id, String username) {
        ObjectNode user = users.addObject();
        user.put("id", id.toString()).put("username", username).put("enabled", true);
        ArrayNode credentials = user.putArray("credentials");
        credentials.addObject().put("type", "password").put("value", PASSWORD);
        return credentials;
    }
}
