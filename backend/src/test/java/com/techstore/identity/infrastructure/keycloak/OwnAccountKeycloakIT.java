package com.techstore.identity.infrastructure.keycloak;

import static com.techstore.identity.AccountPages.APP_ACCOUNT;
import static com.techstore.identity.AccountPages.WEB_ACCOUNT;
import static com.techstore.identity.AccountPages.hidden;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.KeycloakServer;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.identity.AccountPages;
import com.techstore.identity.application.port.out.AccountProvider.CredentialChange;
import com.techstore.identity.application.port.out.AccountProvider.CredentialKind;
import com.techstore.identity.domain.account.ConnectedPhone;
import com.techstore.shared.error.BusinessException;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** Lo que el servidor pregunta y pide a Keycloak sobre la cuenta propia (specs/009, R19, R21 y R22). */
class OwnAccountKeycloakIT {

    private static final String REALM = "techstore-cuenta-propia";
    private static final String SECRET = "secreto-de-prueba-de-cuenta-propia";
    private static final String PASSWORD = "Mesa-larga-2027";
    private static final String OTP_SECRET =
            UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    private static final UUID ELENA = UUID.randomUUID();
    private static final UUID RAUL = UUID.randomUUID();
    private static final UUID ANA = UUID.randomUUID();
    private static final UUID LUIS = UUID.randomUUID();

    private static String issuer;
    private static KeycloakAccounts accounts;
    private static KeycloakPhoneCodes codes;

    @BeforeAll
    static void createRealm() {
        ObjectNode realm = KeycloakServer.repositoryRealm();
        realm.get("clients").forEach(client -> {
            if (List.of("techstore-identity", "techstore-code-check")
                    .contains(client.get("clientId").asString())) {
                ((ObjectNode) client).put("secret", SECRET);
            }
        });
        ArrayNode users = realm.withArrayProperty("users");
        addPhone(addUser(users, "eparedes", ELENA));
        addPhone(addUser(users, "rbenavides", RAUL));
        addUser(users, "atorres", ANA);
        addUser(users, "lrojas", LUIS);
        issuer = KeycloakServer.createRealm(REALM, realm);
        KeycloakAdminProperties properties = new KeycloakAdminProperties(null, SECRET, SECRET);
        accounts = new KeycloakAccounts(issuer, properties);
        codes = new KeycloakPhoneCodes(issuer, properties);
    }

    @Test
    void R21_aGoodCodeWorksOnceAndLeavesNoSession() throws Exception {
        TotpCodes.waitForFreshWindow(8);
        String code = TotpCodes.now(OTP_SECRET);

        assertThat(codes.isValid("eparedes", TotpCodes.wrong(OTP_SECRET))).isFalse();
        assertThat(failuresOf(ELENA)).isEqualTo(1);
        assertThat(codes.isValid("eparedes", code)).isTrue();
        assertThat(failuresOf(ELENA)).isZero();
        assertThat(codes.isValid("eparedes", code)).isFalse();
        assertThat(admin("/users/" + ELENA + "/sessions")).isEmpty();
    }

    /** Nunca «código malo» si Keycloak no pudo comprobarlo. */
    @Test
    void R21_whatCannotBeCheckedIsNotAWrongCode() {
        KeycloakPhoneCodes badSecret =
                new KeycloakPhoneCodes(issuer, new KeycloakAdminProperties(null, SECRET, "otro-secreto-".repeat(4)));

        assertUnavailable(() -> codes.isValid("atorres", "123456"));
        assertUnavailable(() -> badSecret.isValid("rbenavides", "123456"));
    }

    @Test
    void R19_changesComeFromTheOldestToTheNewestWithTheirSession() throws Exception {
        Instant before = Instant.now().minusSeconds(60);
        AccountPages web = new AccountPages(new TestBrowser(0), issuer);
        web.login("atorres", PASSWORD);
        connectPhone(web);
        AccountPages app = new AccountPages(new TestBrowser(0), issuer);
        app.login("lrojas", PASSWORD);
        app.newPassword(app.fill(app.changePassword(APP_ACCOUNT), Map.of("password", PASSWORD)), "Silla-verde-2027");
        web.changePassword(WEB_ACCOUNT);

        List<CredentialChange> all = accounts.credentialChanges(before);

        assertThat(all)
                .extracting(CredentialChange::keycloakSub, CredentialChange::kind, CredentialChange::fromApp)
                .containsSubsequence(
                        org.assertj.core.groups.Tuple.tuple(ANA, CredentialKind.PHONE, false),
                        org.assertj.core.groups.Tuple.tuple(LUIS, CredentialKind.PASSWORD, true));
        assertThat(all).allSatisfy(change -> {
            assertThat(change.eventId()).isNotNull();
            assertThat(change.sessionId()).isNotBlank();
            assertThat(change.occurredAt()).isAfter(before);
        });
        assertThat(accounts.credentialChanges(LUIS, before)).singleElement().isEqualTo(all.getLast());
        assertThat(accounts.credentialChanges(LUIS, Instant.now().plusSeconds(60)))
                .isEmpty();
    }

    @Test
    void R22_removesOnlyThePhoneItIsToldAndOneAlreadyGoneIsFine() {
        List<ConnectedPhone> phones = accounts.phones(RAUL);
        assertThat(phones).hasSize(1);

        accounts.removePhone(RAUL, UUID.randomUUID());
        assertThat(accounts.phones(RAUL)).isEqualTo(phones);

        accounts.removePhone(RAUL, phones.getFirst().id());
        assertThat(accounts.phones(RAUL)).isEmpty();
        assertThatCode(() -> accounts.removePhone(RAUL, phones.getFirst().id())).doesNotThrowAnyException();
    }

    private static void connectPhone(AccountPages pages) throws Exception {
        HttpResponse<String> page = pages.connectPhone();
        assertThat(AccountPages.isBack(pages.phone(page, TotpCodes.now(hidden(page, "totpSecret")))))
                .isTrue();
    }

    private static void assertUnavailable(org.assertj.core.api.ThrowableAssert.ThrowingCallable check) {
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(check)
                .satisfies(error -> assertThat(error.code()).isEqualTo("IDENTITY_PROVIDER_UNAVAILABLE"));
    }

    private static int failuresOf(UUID sub) {
        return admin("/attack-detection/brute-force/users/" + sub)
                .path("numFailures")
                .asInt();
    }

    private static JsonNode admin(String path) {
        return RestClient.create()
                .get()
                .uri(KeycloakServer.url() + "/admin/realms/" + REALM + path)
                .header("Authorization", "Bearer " + KeycloakServer.adminToken())
                .retrieve()
                .body(JsonNode.class);
    }

    private static ArrayNode addUser(ArrayNode users, String username, UUID id) {
        ObjectNode user = users.addObject();
        user.put("id", id.toString()).put("username", username).put("enabled", true);
        ArrayNode credentials = user.putArray("credentials");
        credentials.addObject().put("type", "password").put("value", PASSWORD);
        return credentials;
    }

    private static void addPhone(ArrayNode credentials) {
        credentials
                .addObject()
                .put("type", "otp")
                .put("userLabel", "Celular")
                .put("createdDate", Instant.now().minusSeconds(3_600).toEpochMilli())
                .put("secretData", "{\"value\":\"" + OTP_SECRET + "\"}")
                .put(
                        "credentialData",
                        "{\"subType\":\"totp\",\"period\":30,\"digits\":6,\"counter\":0,\"algorithm\":\"HmacSHA1\"}");
    }
}
