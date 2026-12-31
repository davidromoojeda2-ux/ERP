package com.techstore.identity.infrastructure.keycloak;

import static com.techstore.identity.AccountPages.APP_ACCOUNT;
import static com.techstore.identity.AccountPages.APP_RETURN;
import static com.techstore.identity.AccountPages.WEB_ACCOUNT;
import static com.techstore.identity.AccountPages.WEB_RETURN;
import static com.techstore.identity.AccountPages.hidden;
import static com.techstore.identity.AccountPages.location;
import static com.techstore.identity.AccountPages.text;
import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.KeycloakServer;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.identity.AccountPages;
import com.techstore.identity.KeycloakLogin;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** Cambios de la cuenta propia en la página de ingreso, con un Keycloak real y el realm del repositorio (T092). */
class OwnAccountFlowIT {

    private static final String REALM = "techstore-mi-cuenta";
    private static final String PASSWORD = "Mesa-larga-2027";
    private static final String NEW_PASSWORD = "Silla-verde-2027";
    private static final String OTP_SECRET =
            UUID.randomUUID().toString().replace("-", "").substring(0, 20);

    private static String issuer;

    private final TestBrowser browser = new TestBrowser(0);
    private final AccountPages pages = new AccountPages(browser, issuer);

    @BeforeAll
    static void createRealm() {
        ObjectNode realm = KeycloakServer.repositoryRealm();
        ArrayNode users = realm.withArrayProperty("users");
        for (String name : List.of(
                "atorres", "mhuaman", "jramos", "lrojas", "dquispe", "cnavarro", "pvega", "rsalinas", "hsalas")) {
            addUser(users, name);
        }
        addUser(users, "eparedes")
                .addObject()
                .put("type", "otp")
                .put("userLabel", "Celular")
                .put("createdDate", Instant.now().minusSeconds(3_600).toEpochMilli())
                .put("secretData", "{\"value\":\"" + OTP_SECRET + "\"}")
                .put(
                        "credentialData",
                        "{\"subType\":\"totp\",\"period\":30,\"digits\":6,\"counter\":0,\"algorithm\":\"HmacSHA1\"}");
        issuer = KeycloakServer.createRealm(REALM, realm);
    }

    @Test
    void CU08_E35_asksForTheCurrentPasswordEvenWithTheSessionOpenAndTheOldOneStopsWorking() throws Exception {
        String sid = sidOf(pages.login("atorres", PASSWORD));

        HttpResponse<String> current = pages.changePassword(WEB_ACCOUNT);
        assertThat(text(current))
                .contains("Escribe tu contraseña actual", "Después creas la nueva.", "Contraseña actual", "Cancelar")
                .doesNotContain("Inicia sesión", "Olvidé mi contraseña", "Entrar con otra cuenta");

        HttpResponse<String> fresh = pages.fill(current, Map.of("password", PASSWORD));
        assertThat(text(fresh)).contains("Crea tu contraseña nueva", "Al guardarla se cierran tus otras sesiones.");
        assertThat(hidden(fresh, "logout-sessions")).isEqualTo("on");

        assertThat(location(pages.newPassword(fresh, NEW_PASSWORD))).startsWith(WEB_RETURN);
        JsonNode event = lastChangeOf("atorres");
        assertThat(event.path("details").path("credential_type").asString()).isEqualTo("password");
        assertThat(event.path("details").path("code_id").asString()).isEqualTo(sid);
        assertThat(login("atorres", PASSWORD).body()).contains(KeycloakLogin.WRONG_PASSWORD);
        assertThat(location(login("atorres", NEW_PASSWORD))).startsWith(KeycloakLogin.CALLBACK);
    }

    @Test
    void CU08_E36_aWrongCurrentPasswordChangesNothingAndCountsForTheLock() throws Exception {
        pages.login("jramos", PASSWORD);

        HttpResponse<String> page = pages.fill(pages.changePassword(WEB_ACCOUNT), Map.of("password", "no es la mia"));

        assertThat(text(page))
                .contains("Escribe tu contraseña actual", "Esa no es tu contraseña actual.")
                .doesNotContain(KeycloakLogin.WRONG_PASSWORD);
        JsonNode attempts = admin("/attack-detection/brute-force/users/" + idOf("jramos"));
        assertThat(attempts.path("numFailures").asInt()).isEqualTo(1);
    }

    @ParameterizedTest
    @ValueSource(strings = {"corta", "xx-lrojas-2027"})
    void CU08_E37_theNewOneFollowsTheUsualRules(String weak) throws Exception {
        pages.login("lrojas", PASSWORD);
        HttpResponse<String> form = pages.fill(pages.changePassword(WEB_ACCOUNT), Map.of("password", PASSWORD));

        HttpResponse<String> rejected = pages.newPassword(form, weak);

        assertThat(rejected.statusCode()).isEqualTo(200);
        assertThat(rejected.body()).contains(KeycloakLogin.UPDATE_FORM, "aviso--falla");
        assertThat(location(login("lrojas", PASSWORD))).startsWith(KeycloakLogin.CALLBACK);
    }

    @Test
    void CU08_E39_cancellingGoesBackAndChangesNothing() throws Exception {
        pages.login("dquispe", PASSWORD);
        HttpResponse<String> form = pages.fill(pages.changePassword(WEB_ACCOUNT), Map.of("password", PASSWORD));

        assertThat(location(pages.cancel(form))).startsWith(WEB_RETURN);
        assertThat(location(pages.cancel(pages.connectPhone()))).startsWith(WEB_RETURN);

        assertThat(changesOf("dquispe")).isEmpty();
        assertThat(location(login("dquispe", PASSWORD))).startsWith(KeycloakLogin.CALLBACK);
    }

    /** Aprobado el 30/12/2026 (R18). También: otro celular se conecta sin quitar el primero (R22). */
    @Test
    void CU08_E35_whoUsesTheCodeAlsoTypesItAndCanConnectASecondPhone() throws Exception {
        TotpCodes.waitForFreshWindow(8);
        HttpResponse<String> otp = pages.login("eparedes", PASSWORD);
        String sid = sidOf(pages.fill(otp, Map.of("otp", TotpCodes.now(OTP_SECRET))));

        HttpResponse<String> afterPassword =
                pages.fill(pages.changePassword(WEB_ACCOUNT), Map.of("password", PASSWORD));
        assertThat(text(afterPassword)).contains("Escribe tu código");

        HttpResponse<String> connect = pages.connectPhone();
        assertThat(text(connect))
                .contains("Conecta tu celular nuevo", "El anterior sirve hasta que conectes este.", "Cancelar");
        String secret = hidden(connect, "totpSecret");
        assertThat(location(pages.phone(connect, TotpCodes.now(secret)))).startsWith(WEB_RETURN);

        JsonNode event = lastChangeOf("eparedes");
        assertThat(event.path("details").path("credential_type").asString()).isEqualTo("otp");
        assertThat(event.path("details").path("code_id").asString()).isEqualTo(sid);
        List<JsonNode> phones = admin("/users/" + idOf("eparedes") + "/credentials")
                .valueStream()
                .filter(credential -> "otp".equals(credential.path("type").asString()))
                .toList();
        assertThat(phones).hasSize(2);
        long created = phones.stream()
                .mapToLong(phone -> phone.path("createdDate").asLong())
                .max()
                .orElseThrow();
        assertThat(event.path("time").asLong() - created).isBetween(0L, 2_000L);
    }

    @Test
    void CU08_E40_turningTheCodeOnDoesNotSpeakOfAPreviousPhone() throws Exception {
        pages.login("mhuaman", PASSWORD);

        HttpResponse<String> connect = pages.connectPhone();

        assertThat(text(connect))
                .contains("Conecta tu celular", "Te pediremos un código cada vez que entres.", "Cancelar")
                .doesNotContain("El anterior", "Desde hoy entras");
        assertThat(hidden(connect, "logout-sessions")).isNull();
        String secret = hidden(connect, "totpSecret");
        assertThat(location(pages.phone(connect, TotpCodes.now(secret)))).startsWith(WEB_RETURN);
        assertThat(text(login("mhuaman", PASSWORD))).contains("Escribe tu código");
    }

    @Test
    void CU08_E42_theAppRedeemsItsCodeAndKeepsWorkingWithTheNewTokens() throws Exception {
        String sid = sidOf(pages.login("cnavarro", PASSWORD));
        HttpResponse<String> current = pages.changePassword(APP_ACCOUNT);
        assertThat(text(current)).contains("Escribe tu contraseña actual");
        HttpResponse<String> back = pages.newPassword(pages.fill(current, Map.of("password", PASSWORD)), NEW_PASSWORD);

        assertThat(location(back)).startsWith(APP_RETURN);
        JsonNode tokens = pages.exchange(back);
        JsonNode claims = claims(tokens.path("access_token").asString());
        assertThat(claims.path("aud").asString()).isEqualTo("techstore-mobile-api");
        assertThat(claims.path("sid").asString()).isEqualTo(sid);
        assertThat(claims.path("auth_time").asLong()).isPositive();
        JsonNode renewed = pages.token(Map.of(
                "grant_type",
                "refresh_token",
                "client_id",
                APP_ACCOUNT,
                "refresh_token",
                tokens.path("refresh_token").asString()));
        assertThat(claims(renewed.path("access_token").asString()).path("sid").asString())
                .isEqualTo(sid);
    }

    /** El navegador del teléfono pudo perder su sesión: nace otra, y el cambio lleva el sid de la nueva. */
    @Test
    void R17_withoutASessionInTheBrowserItAsksWhoTheyAreAndANewOneIsBorn() throws Exception {
        HttpResponse<String> current = pages.changePassword(APP_ACCOUNT);
        HttpResponse<String> back =
                pages.newPassword(pages.fill(current, Map.of("username", "pvega", "password", PASSWORD)), NEW_PASSWORD);

        String sid = claims(pages.exchange(back).path("access_token").asString())
                .path("sid")
                .asString();
        assertThat(lastChangeOf("pvega").path("details").path("code_id").asString())
                .isEqualTo(sid);
    }

    @Test
    void R17_theWebAccountClientOnlyComesBackAndNobodyRedeemsItsCode() throws Exception {
        pages.login("rsalinas", PASSWORD);
        HttpResponse<String> back = pages.cancel(pages.connectPhone());
        Matcher code = Pattern.compile("[?&]code=([^&]+)").matcher(location(back));

        if (code.find()) {
            JsonNode answer = pages.token(Map.of(
                    "grant_type",
                    "authorization_code",
                    "client_id",
                    WEB_ACCOUNT,
                    "code",
                    code.group(1),
                    "redirect_uri",
                    WEB_RETURN,
                    "code_verifier",
                    "v".repeat(64)));
            assertThat(answer.has("access_token")).isFalse();
        }
        HttpResponse<String> elsewhere = pages.open(WEB_ACCOUNT, "http://localhost:4200/otra", "prompt=login");
        assertThat(elsewhere.statusCode()).isEqualTo(400);
    }

    private static HttpResponse<String> login(String username, String password) throws Exception {
        return new AccountPages(new TestBrowser(0), issuer).login(username, password);
    }

    /** Keycloak agrega a la vuelta el identificador de su sesión. */
    private static String sidOf(HttpResponse<String> back) {
        Matcher sid = Pattern.compile("[?&]session_state=([^&]+)").matcher(location(back));
        assertThat(sid.find()).as(location(back)).isTrue();
        return sid.group(1);
    }

    private static JsonNode lastChangeOf(String username) {
        List<JsonNode> changes = changesOf(username);
        assertThat(changes).isNotEmpty();
        return changes.getFirst();
    }

    private static List<JsonNode> changesOf(String username) {
        return admin("/events?type=UPDATE_CREDENTIAL&user=" + idOf(username))
                .valueStream()
                .toList();
    }

    private static String idOf(String username) {
        return admin("/users?exact=true&username=" + username).get(0).path("id").asString();
    }

    private static JsonNode admin(String path) {
        return RestClient.create()
                .get()
                .uri(KeycloakServer.url() + "/admin/realms/" + REALM + path)
                .header("Authorization", "Bearer " + KeycloakServer.adminToken())
                .retrieve()
                .body(JsonNode.class);
    }

    private static JsonNode claims(String jwt) {
        return JsonMapper.shared().readTree(Base64.getUrlDecoder().decode(jwt.split("\\.")[1]));
    }

    private static ArrayNode addUser(ArrayNode users, String username) {
        ObjectNode user = users.addObject();
        user.put("id", UUID.randomUUID().toString()).put("username", username).put("enabled", true);
        ArrayNode credentials = user.putArray("credentials");
        credentials.addObject().put("type", "password").put("value", PASSWORD);
        return credentials;
    }
}
