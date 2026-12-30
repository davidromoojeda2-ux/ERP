package com.techstore.identity.infrastructure.keycloak;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.KeycloakServer;
import com.techstore.channels.webbff.TestBrowser;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * Flujo {@code techstore-ingreso}, códigos de un solo uso y permisos mínimos de {@code techstore-identity} sobre un
 * Keycloak 26.8.4 real con el realm del repositorio (specs/007, T028, research R10 y R11).
 */
class RealmLoginFlowIT {

    private static final String REALM = "techstore-flujo";
    private static final String WEB_CLIENT = "techstore-web";
    private static final String APP_CLIENT = "techstore-app";
    private static final String IDENTITY_CLIENT = "techstore-identity";
    private static final String WEB_REDIRECT = "http://localhost:4200/login/oauth2/code/keycloak";
    private static final String APP_REDIRECT = "com.techstore.app:/oauth2redirect";
    private static final String GROUP_PATH = "/codigo-celular";

    private static final String PASSWORD = UUID.randomUUID().toString();
    private static final String WEB_SECRET = UUID.randomUUID().toString();
    private static final String IDENTITY_SECRET = UUID.randomUUID().toString();
    private static final String VERIFIER = "v".repeat(64);
    private static final String CHALLENGE = pkceChallenge(VERIFIER);

    // Al azar en cada prueba: ninguna clave del celular queda escrita en el repositorio
    private static final String ELENA_OTP_SECRET = otpSecret();
    private static final String APP_OTP_SECRET = otpSecret();
    private static final String EX_GROUP_OTP_SECRET = otpSecret();
    private static final String ANA_OTP_SECRET = otpSecret();
    private static final String CARLA_OTP_SECRET = otpSecret();

    private static final UUID ANA_ID = UUID.fromString("01940000-0000-7000-8000-000000000214");
    private static final UUID EX_GROUP_ID = UUID.fromString("01940000-0000-7000-8000-000000000291");
    private static final UUID CARLA_ID = UUID.fromString("01940000-0000-7000-8000-000000000292");

    private static String issuer;
    private static final HttpClient HTTP =
            HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    @BeforeAll
    static void createRealm() {
        issuer = KeycloakServer.createRealm(REALM, realm());
    }

    @Test
    void R10_withoutGroupAndWithoutPhoneLogsInWithPasswordOnly() throws Exception {
        TestBrowser browser = new TestBrowser(4200);
        HttpResponse<String> afterPassword = submitPassword(browser, authUrl(WEB_CLIENT, WEB_REDIRECT), "jramos");

        String code = extractAuthCode(afterPassword, WEB_REDIRECT);
        JsonNode tokens = exchangeCode(WEB_CLIENT, WEB_REDIRECT, code);
        assertThat(amrOf(tokens.get("id_token").asString())).contains("pwd").doesNotContain("otp");
    }

    @Test
    void CU19_E33_withGroupAndWithoutPhoneMustConnectItBeforeEntering() throws Exception {
        TestBrowser browser = new TestBrowser(4200);
        HttpResponse<String> afterPassword = submitPassword(browser, authUrl(WEB_CLIENT, WEB_REDIRECT), "scampos");

        // No entrega código de autorización: pide conectar el celular
        assertThat(afterPassword.statusCode()).isEqualTo(200);
        String setupSecret = hiddenValue(afterPassword.body(), "totpSecret");
        String action = formAction(afterPassword.body());

        HttpResponse<String> badAttempt = browser.post(
                action, Map.of("totp", TotpCodes.wrong(setupSecret), "totpSecret", setupSecret, "userLabel", ""));
        assertThat(badAttempt.statusCode()).isEqualTo(200);

        String nextAction = formAction(badAttempt.body());
        String nextSecret = hiddenValue(badAttempt.body(), "totpSecret");
        HttpResponse<String> connected = followKeycloakRedirects(
                browser,
                browser.post(
                        nextAction,
                        Map.of("totp", TotpCodes.now(nextSecret), "totpSecret", nextSecret, "userLabel", "")));

        String code = extractAuthCode(connected, WEB_REDIRECT);
        JsonNode tokens = exchangeCode(WEB_CLIENT, WEB_REDIRECT, code);
        JsonNode idClaims = claimsOf(tokens.get("id_token").asString());
        assertThat(amrOf(tokens.get("id_token").asString())).contains("pwd");
        assertThat(idClaims.get("auth_time").asLong()).isPositive();
    }

    @Test
    void CU19_E34_wrongOrAlreadyUsedCodeIsRejected() throws Exception {
        // Primero probamos un código incorrecto
        TestBrowser first = new TestBrowser(4200);
        HttpResponse<String> otpPage = submitPassword(first, authUrl(WEB_CLIENT, WEB_REDIRECT), "eparedes");
        assertThat(otpPage.statusCode()).isEqualTo(200);

        HttpResponse<String> wrongOtp =
                first.post(formAction(otpPage.body()), Map.of("otp", TotpCodes.wrong(ELENA_OTP_SECRET)));
        assertThat(wrongOtp.statusCode()).isEqualTo(200);

        // Aseguramos margen en la ventana de 30 s para probar que el mismo código no sirve dos veces
        Instant window = TotpCodes.waitForFreshWindow(10);
        String singleUseCode = TotpCodes.at(ELENA_OTP_SECRET, window);

        HttpResponse<String> validLogin = first.post(formAction(wrongOtp.body()), Map.of("otp", singleUseCode));
        String authCode = extractAuthCode(validLogin, WEB_REDIRECT);
        JsonNode tokens = exchangeCode(WEB_CLIENT, WEB_REDIRECT, authCode);
        assertThat(amrOf(tokens.get("id_token").asString())).contains("pwd", "otp");

        // Segundo ingreso inmediato con el mismo código dentro de los mismos 30 s: debe rechazarse
        TestBrowser replay = new TestBrowser(4200);
        HttpResponse<String> secondOtpPage = submitPassword(replay, authUrl(WEB_CLIENT, WEB_REDIRECT), "eparedes");
        assertThat(secondOtpPage.statusCode()).isEqualTo(200);
        HttpResponse<String> replayed = replay.post(formAction(secondOtpPage.body()), Map.of("otp", singleUseCode));
        assertThat(replayed.statusCode()).isEqualTo(200);
    }

    @Test
    void R10_leavingGroupWithPhoneConnectedStillAsksForCode() throws Exception {
        String serviceToken = serviceAccountToken();
        String groupId = findGroupId(serviceToken, "codigo-celular");
        HttpResponse<String> removed =
                adminRequest(serviceToken, "DELETE", "/users/" + EX_GROUP_ID + "/groups/" + groupId, null);
        assertThat(removed.statusCode()).isEqualTo(204);

        TestBrowser browser = new TestBrowser(4200);
        HttpResponse<String> afterPassword = submitPassword(browser, authUrl(WEB_CLIENT, WEB_REDIRECT), "exdelicado");
        assertThat(afterPassword.statusCode()).isEqualTo(200);

        Instant window = TotpCodes.waitForFreshWindow(6);
        HttpResponse<String> loggedIn = browser.post(
                formAction(afterPassword.body()), Map.of("otp", TotpCodes.at(EX_GROUP_OTP_SECRET, window)));
        String code = extractAuthCode(loggedIn, WEB_REDIRECT);
        JsonNode tokens = exchangeCode(WEB_CLIENT, WEB_REDIRECT, code);
        assertThat(amrOf(tokens.get("id_token").asString())).contains("otp");
    }

    @Test
    void CU19_E36_deletingPhoneStopsOldSecretFromWorking() throws Exception {
        String serviceToken = serviceAccountToken();
        HttpResponse<String> credsResponse =
                adminRequest(serviceToken, "GET", "/users/" + ANA_ID + "/credentials", null);
        assertThat(credsResponse.statusCode()).isEqualTo(200);
        JsonNode credentials = JsonMapper.shared().readTree(credsResponse.body());
        String otpCredentialId = findOtpCredentialId(credentials);

        HttpResponse<String> deleted =
                adminRequest(serviceToken, "DELETE", "/users/" + ANA_ID + "/credentials/" + otpCredentialId, null);
        assertThat(deleted.statusCode()).isEqualTo(204);

        TestBrowser browser = new TestBrowser(4200);
        HttpResponse<String> afterPassword = submitPassword(browser, authUrl(WEB_CLIENT, WEB_REDIRECT), "atorres");
        assertThat(afterPassword.statusCode()).isEqualTo(200);
        String newSecret = hiddenValue(afterPassword.body(), "totpSecret");
        assertThat(newSecret).isNotEqualTo(ANA_OTP_SECRET);

        HttpResponse<String> withOldPhone = browser.post(
                formAction(afterPassword.body()),
                Map.of("totp", TotpCodes.now(ANA_OTP_SECRET), "totpSecret", newSecret, "userLabel", ""));
        assertThat(withOldPhone.statusCode()).isEqualTo(200);
    }

    @Test
    void R10_mobileAppLoginWithCodeCarriesOtpInAccessToken() throws Exception {
        TestBrowser browser = new TestBrowser(4200);
        HttpResponse<String> otpPage = submitPassword(browser, authUrl(APP_CLIENT, APP_REDIRECT), "usuariomovil");
        assertThat(otpPage.statusCode()).isEqualTo(200);

        Instant window = TotpCodes.waitForFreshWindow(6);
        HttpResponse<String> afterOtp =
                browser.post(formAction(otpPage.body()), Map.of("otp", TotpCodes.at(APP_OTP_SECRET, window)));
        String code = extractAuthCode(afterOtp, APP_REDIRECT);
        JsonNode tokens = exchangeCode(APP_CLIENT, APP_REDIRECT, code);

        JsonNode accessClaims = claimsOf(tokens.get("access_token").asString());
        assertThat(accessClaims.get("aud").asString()).isEqualTo("techstore-mobile-api");
        assertThat(amrOf(tokens.get("access_token").asString())).contains("pwd", "otp");
        assertThat(accessClaims.get("auth_time").asLong()).isPositive();
        assertThat(accessClaims.has("realm_access")).isFalse();
        assertThat(accessClaims.has("resource_access")).isFalse();
    }

    @Test
    void R11_serviceClientManagesUsersAndGets403OutsideItsFourPermissions() throws Exception {
        String token = serviceAccountToken();

        assertThat(adminRequest(token, "GET", "/users?max=5", null).statusCode())
                .isEqualTo(200);
        assertThat(adminRequest(token, "GET", "/groups", null).statusCode()).isEqualTo(200);
        assertThat(adminRequest(token, "GET", "/events?type=USER_DISABLED_BY_TEMPORARY_LOCKOUT", null)
                        .statusCode())
                .isEqualTo(200);

        // Prohibido cambiar el realm, leer o crear clientes o darse más permisos (research R11)
        assertThat(adminRequest(token, "PUT", "", "{\"displayName\":\"Otro\"}").statusCode())
                .isEqualTo(403);
        assertThat(adminRequest(token, "GET", "/clients", null).statusCode()).isEqualTo(403);
        assertThat(adminRequest(token, "POST", "/clients", "{\"clientId\":\"intruso\"}")
                        .statusCode())
                .isEqualTo(403);

        String selfSub = claimsOf(token).get("sub").asString();
        String master = KeycloakServer.adminToken();
        String realmMgmtId = findClientUuid(master, "realm-management");
        String realmAdminRole = adminRequest(master, "GET", "/clients/" + realmMgmtId + "/roles/realm-admin", null)
                .body();
        assertThat(adminRequest(
                                token,
                                "POST",
                                "/users/" + selfSub + "/role-mappings/clients/" + realmMgmtId,
                                "[" + realmAdminRole + "]")
                        .statusCode())
                .isEqualTo(403);
    }

    @Test
    void CU08_E57_askingForTheResetLinkDirectlyIsRejectedTheSameForEveryone() throws Exception {
        String before = accountOf("jramos");

        HttpResponse<String> known = requestResetLink("jramos");
        HttpResponse<String> unknown = requestResetLink("nadie");

        assertThat(known.statusCode()).isEqualTo(400).isEqualTo(unknown.statusCode());
        assertThat(visibleText(known)).isNotBlank().isEqualTo(visibleText(unknown));
        assertThat(accountOf("jramos")).isEqualTo(before);
    }

    @Test
    void R32_onlyTheActionsInUseAreEnabled() throws Exception {
        JsonNode actions = JsonMapper.shared()
                .readTree(adminRequest(KeycloakServer.adminToken(), "GET", "/authentication/required-actions", null)
                        .body());

        List<String> enabled = actions.valueStream()
                .filter(action -> action.get("enabled").asBoolean())
                .map(action -> action.get("alias").asString())
                .toList();
        assertThat(enabled).containsExactlyInAnyOrder("UPDATE_PASSWORD", "CONFIGURE_TOTP");
        // Una versión nueva de Keycloak puede traer otra: el realm también debe declararla
        String undeclared = adminRequest(
                        KeycloakServer.adminToken(), "GET", "/authentication/unregistered-required-actions", null)
                .body();
        assertThat(JsonMapper.shared().readTree(undeclared)).isEmpty();
    }

    @Test
    void R32_firstLoginConnectsThePhoneAndThenCreatesThePassword() throws Exception {
        TestBrowser browser = new TestBrowser(4200);
        HttpResponse<String> phonePage = submitPassword(browser, authUrl(WEB_CLIENT, WEB_REDIRECT), "nueva");
        String secret = hiddenValue(phonePage.body(), "totpSecret");

        HttpResponse<String> passwordPage = followKeycloakRedirects(
                browser,
                browser.post(
                        formAction(phonePage.body()),
                        Map.of("totp", TotpCodes.now(secret), "totpSecret", secret, "userLabel", "")));
        assertThat(passwordPage.body()).contains("name=\"password-new\"");

        String newPassword = UUID.randomUUID().toString();
        HttpResponse<String> loggedIn = followKeycloakRedirects(
                browser,
                browser.post(
                        formAction(passwordPage.body()),
                        Map.of("password-new", newPassword, "password-confirm", newPassword)));
        assertThat(extractAuthCode(loggedIn, WEB_REDIRECT)).isNotBlank();
    }

    @Test
    void R32_nobodyRemovesTheirOwnPhoneByAskingKeycloakDirectly() throws Exception {
        TestBrowser browser = new TestBrowser(4200);
        HttpResponse<String> otpPage = submitPassword(browser, authUrl(WEB_CLIENT, WEB_REDIRECT), "cvega");
        Instant window = TotpCodes.waitForFreshWindow(6);
        extractAuthCode(
                browser.post(formAction(otpPage.body()), Map.of("otp", TotpCodes.at(CARLA_OTP_SECRET, window))),
                WEB_REDIRECT);
        String phone = findOtpCredentialId(carlasCredentials());

        assertActionRejected(browser, "delete_credential:" + phone);

        assertThat(findOtpCredentialId(carlasCredentials())).isEqualTo(phone);
    }

    @ParameterizedTest
    @ValueSource(
            strings = {
                "UPDATE_PROFILE",
                "UPDATE_EMAIL",
                "delete_account",
                "webauthn-register",
                "webauthn-register-passwordless",
                "CONFIGURE_RECOVERY_AUTHN_CODES"
            })
    void R32_anActionNotInUseReturnsAnErrorWhenAskedByHand(String action) throws Exception {
        TestBrowser browser = new TestBrowser(4200);
        extractAuthCode(submitPassword(browser, authUrl(WEB_CLIENT, WEB_REDIRECT), "jramos"), WEB_REDIRECT);

        assertActionRejected(browser, action);
    }

    private static void assertActionRejected(TestBrowser browser, String action) throws Exception {
        HttpResponse<String> response = followKeycloakRedirects(
                browser, browser.get(authUrl(WEB_CLIENT, WEB_REDIRECT).replace("prompt=login", "kc_action=" + action)));

        if (response.body().contains("id=\"kc-form-login\"")) {
            // Para borrar la cuenta pide otra vez la contraseña si el ingreso fue hace más de un segundo
            response = followKeycloakRedirects(
                    browser, browser.post(formAction(response.body()), Map.of("password", PASSWORD)));
        }

        assertThat(response.statusCode()).as(visibleText(response)).isEqualTo(302);
        assertThat(response.headers().firstValue("location").orElseThrow())
                .startsWith(WEB_REDIRECT)
                .contains("kc_action_status=error");
    }

    /** Lo que un restablecimiento cambiaría: las acciones pendientes y las credenciales. */
    private static String accountOf(String username) throws Exception {
        String token = KeycloakServer.adminToken();
        JsonNode user = JsonMapper.shared()
                .readTree(adminRequest(token, "GET", "/users?exact=true&username=" + username, null)
                        .body())
                .get(0);
        return user.get("requiredActions")
                + adminRequest(token, "GET", "/users/" + user.get("id").asString() + "/credentials", null)
                        .body();
    }

    private static JsonNode carlasCredentials() throws Exception {
        return JsonMapper.shared()
                .readTree(adminRequest(KeycloakServer.adminToken(), "GET", "/users/" + CARLA_ID + "/credentials", null)
                        .body());
    }

    /** Desde la página de ingreso abierta, como lo haría quien cambia la dirección a mano. */
    private static HttpResponse<String> requestResetLink(String username) throws Exception {
        TestBrowser browser = new TestBrowser(4200);
        String action =
                formAction(browser.get(authUrl(WEB_CLIENT, WEB_REDIRECT)).body());
        return browser.post(
                action.replace("/login-actions/authenticate", "/login-actions/reset-credentials"),
                Map.of("username", username));
    }

    private static String visibleText(HttpResponse<String> page) {
        return page.body()
                .replaceAll("(?s)<(script|head)\\b.*?</\\1>", "")
                .replaceAll("<[^>]+>", " ")
                .replaceAll("\\s+", " ")
                .strip();
    }

    private static ObjectNode realm() {
        ObjectNode realm = KeycloakServer.repositoryRealm();
        realm.get("clients").forEach(client -> {
            String clientId = client.get("clientId").asString();
            if (WEB_CLIENT.equals(clientId)) {
                ((ObjectNode) client).put("secret", WEB_SECRET);
            } else if (IDENTITY_CLIENT.equals(clientId)) {
                ((ObjectNode) client).put("secret", IDENTITY_SECRET);
            }
        });
        ArrayNode users = realm.withArrayProperty("users");
        addUser(users, UUID.randomUUID(), "jramos", List.of(), null);
        addUser(users, UUID.randomUUID(), "scampos", List.of(GROUP_PATH), null);
        addUser(users, UUID.randomUUID(), "eparedes", List.of(GROUP_PATH), ELENA_OTP_SECRET);
        addUser(users, UUID.randomUUID(), "usuariomovil", List.of(GROUP_PATH), APP_OTP_SECRET);
        addUser(users, EX_GROUP_ID, "exdelicado", List.of(GROUP_PATH), EX_GROUP_OTP_SECRET);
        addUser(users, ANA_ID, "atorres", List.of(GROUP_PATH), ANA_OTP_SECRET);
        addUser(users, CARLA_ID, "cvega", List.of(GROUP_PATH), CARLA_OTP_SECRET);
        addUser(users, UUID.randomUUID(), "nueva", List.of(GROUP_PATH), null);
        ((ObjectNode) users.get(users.size() - 1)).putArray("requiredActions").add("UPDATE_PASSWORD");
        return realm;
    }

    private static void addUser(ArrayNode users, UUID id, String username, List<String> groups, String otpSecret) {
        ObjectNode user = users.addObject();
        user.put("id", id.toString()).put("username", username).put("enabled", true);
        ArrayNode groupsNode = user.putArray("groups");
        groups.forEach(groupsNode::add);
        ArrayNode credentials = user.putArray("credentials");
        credentials.addObject().put("type", "password").put("value", PASSWORD).put("temporary", false);
        if (otpSecret != null) {
            credentials
                    .addObject()
                    .put("type", "otp")
                    .put("userLabel", "Celular")
                    .put("createdDate", Instant.now().minusSeconds(3_600).toEpochMilli())
                    .put("secretData", "{\"value\":\"" + otpSecret + "\"}")
                    .put(
                            "credentialData",
                            "{\"subType\":\"totp\",\"period\":30,\"digits\":6,\"counter\":0,\"algorithm\":\"HmacSHA1\"}");
        }
    }

    private static String authUrl(String clientId, String redirectUri) {
        return issuer
                + "/protocol/openid-connect/auth?client_id="
                + clientId
                + "&redirect_uri="
                + URLEncoder.encode(redirectUri, StandardCharsets.UTF_8)
                + "&response_type=code&scope=openid&prompt=login&code_challenge="
                + CHALLENGE
                + "&code_challenge_method=S256";
    }

    private static HttpResponse<String> submitPassword(TestBrowser browser, String authUrl, String username)
            throws IOException, InterruptedException {
        HttpResponse<String> page = browser.get(authUrl);
        assertThat(page.statusCode()).isEqualTo(200);
        return followKeycloakRedirects(
                browser, browser.post(formAction(page.body()), Map.of("username", username, "password", PASSWORD)));
    }

    /** Sigue las redirecciones internas de Keycloak (p. ej. a CONFIGURE_TOTP) sin tocar el regreso al cliente OAuth. */
    private static HttpResponse<String> followKeycloakRedirects(TestBrowser browser, HttpResponse<String> response)
            throws IOException, InterruptedException {
        HttpResponse<String> current = response;
        while (current.statusCode() == 302) {
            String location = current.headers().firstValue("location").orElseThrow();
            if (location.startsWith(WEB_REDIRECT) || location.startsWith(APP_REDIRECT)) {
                return current;
            }
            current = browser.get(location);
        }
        return current;
    }

    private static String formAction(String html) {
        Matcher matcher = Pattern.compile("action=\"([^\"]+)\"").matcher(html);
        assertThat(matcher.find()).as("formulario en la página de Keycloak").isTrue();
        return matcher.group(1).replace("&amp;", "&");
    }

    private static String hiddenValue(String html, String name) {
        Matcher matcher = Pattern.compile("name=\"" + Pattern.quote(name) + "\"[^>]*value=\"([^\"]+)\"")
                .matcher(html);
        if (!matcher.find()) {
            matcher = Pattern.compile("value=\"([^\"]+)\"[^>]*name=\"" + Pattern.quote(name) + "\"")
                    .matcher(html);
            assertThat(matcher.find()).as("campo oculto " + name).isTrue();
        }
        return matcher.group(1);
    }

    private static String extractAuthCode(HttpResponse<String> response, String expectedRedirect) {
        assertThat(response.statusCode()).isEqualTo(302);
        String location = response.headers().firstValue("location").orElseThrow();
        assertThat(location).startsWith(expectedRedirect);
        Matcher code = Pattern.compile("[?&]code=([^&]+)").matcher(location);
        assertThat(code.find()).isTrue();
        return java.net.URLDecoder.decode(code.group(1), StandardCharsets.UTF_8);
    }

    private static JsonNode exchangeCode(String clientId, String redirectUri, String code)
            throws IOException, InterruptedException {
        StringBuilder body = new StringBuilder("grant_type=authorization_code")
                .append("&client_id=")
                .append(clientId)
                .append("&code=")
                .append(URLEncoder.encode(code, StandardCharsets.UTF_8))
                .append("&redirect_uri=")
                .append(URLEncoder.encode(redirectUri, StandardCharsets.UTF_8))
                .append("&code_verifier=")
                .append(VERIFIER);
        if (WEB_CLIENT.equals(clientId)) {
            body.append("&client_secret=").append(URLEncoder.encode(WEB_SECRET, StandardCharsets.UTF_8));
        }
        HttpRequest request = HttpRequest.newBuilder(URI.create(issuer + "/protocol/openid-connect/token"))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString()))
                .build();
        HttpResponse<String> response = HTTP.send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return JsonMapper.shared().readTree(response.body());
    }

    private static String serviceAccountToken() throws IOException, InterruptedException {
        String body = "grant_type=client_credentials&client_id="
                + IDENTITY_CLIENT
                + "&client_secret="
                + URLEncoder.encode(IDENTITY_SECRET, StandardCharsets.UTF_8);
        HttpRequest request = HttpRequest.newBuilder(URI.create(issuer + "/protocol/openid-connect/token"))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        HttpResponse<String> response = HTTP.send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return JsonMapper.shared().readTree(response.body()).get("access_token").asString();
    }

    private static String findClientUuid(String token, String clientId) throws IOException, InterruptedException {
        HttpResponse<String> response = adminRequest(token, "GET", "/clients?clientId=" + clientId, null);
        assertThat(response.statusCode()).isEqualTo(200);
        return JsonMapper.shared().readTree(response.body()).get(0).get("id").asString();
    }

    private static HttpResponse<String> adminRequest(String token, String method, String path, String jsonBody)
            throws IOException, InterruptedException {
        HttpRequest.Builder builder = HttpRequest.newBuilder(
                        URI.create(KeycloakServer.url() + "/admin/realms/" + REALM + path))
                .timeout(Duration.ofSeconds(5))
                .header("Authorization", "Bearer " + token);
        if (jsonBody != null) {
            builder.header("Content-Type", "application/json")
                    .method(method, HttpRequest.BodyPublishers.ofString(jsonBody));
        } else {
            builder.method(method, HttpRequest.BodyPublishers.noBody());
        }
        return HTTP.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String findGroupId(String token, String groupName) throws IOException, InterruptedException {
        HttpResponse<String> response = adminRequest(token, "GET", "/groups", null);
        assertThat(response.statusCode()).isEqualTo(200);
        for (JsonNode group : JsonMapper.shared().readTree(response.body())) {
            if (groupName.equals(group.get("name").asString())) {
                return group.get("id").asString();
            }
        }
        throw new AssertionError("No existe el grupo " + groupName);
    }

    private static String findOtpCredentialId(JsonNode credentials) {
        for (JsonNode credential : credentials) {
            if ("otp".equals(credential.get("type").asString())) {
                return credential.get("id").asString();
            }
        }
        throw new AssertionError("La cuenta no tiene credencial otp");
    }

    private static JsonNode claimsOf(String jwt) {
        byte[] payload = Base64.getUrlDecoder().decode(jwt.split("\\.")[1]);
        return JsonMapper.shared().readTree(payload);
    }

    private static List<String> amrOf(String jwt) {
        JsonNode amr = claimsOf(jwt).get("amr");
        assertThat(amr).as("claim amr en el token").isNotNull();
        return JsonMapper.shared()
                .convertValue(
                        amr, JsonMapper.shared().getTypeFactory().constructCollectionType(List.class, String.class));
    }

    private static String pkceChallenge(String verifier) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (Exception impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    private static String otpSecret() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    }
}
