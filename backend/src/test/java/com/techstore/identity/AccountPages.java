package com.techstore.identity;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.channels.webbff.TestBrowser;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** La página de ingreso como la abre Mi cuenta para cambiar la contraseña o el celular (specs/009, R17). */
public final class AccountPages {

    public static final String WEB = "techstore-web";
    public static final String WEB_ACCOUNT = "techstore-web-account";
    public static final String APP_ACCOUNT = "techstore-app-account";
    public static final String WEB_RETURN = "http://localhost:4200/login/oauth2/account";
    public static final String APP_RETURN = "com.techstore.app:/oauth2redirect";

    private static final String VERIFIER = "v".repeat(64);

    private final TestBrowser browser;
    private final String issuer;

    public AccountPages(TestBrowser browser, String issuer) {
        this.browser = browser;
        this.issuer = issuer;
    }

    /** Deja abierta la sesión de Keycloak de este navegador, como quien ya entró al ERP. */
    public HttpResponse<String> login(String username, String password) throws Exception {
        HttpResponse<String> page = open(WEB, KeycloakLogin.CALLBACK, "prompt=login");
        return fill(page, Map.of("username", username, "password", password));
    }

    /** Keycloak cuenta en segundos: en el mismo segundo del ingreso no repite la contraseña, porque la acaba de recibir. */
    public HttpResponse<String> changePassword(String client) throws Exception {
        Thread.sleep(1_100);
        return open(client, WEB_ACCOUNT.equals(client) ? WEB_RETURN : APP_RETURN, "kc_action=UPDATE_PASSWORD");
    }

    public HttpResponse<String> connectPhone() throws Exception {
        return open(WEB_ACCOUNT, WEB_RETURN, "kc_action=CONFIGURE_TOTP");
    }

    public HttpResponse<String> open(String client, String callback, String extra) throws Exception {
        String challenge = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(
                        MessageDigest.getInstance("SHA-256").digest(VERIFIER.getBytes(StandardCharsets.US_ASCII)));
        return follow(browser.get(issuer + "/protocol/openid-connect/auth?client_id=" + client
                + "&response_type=code&scope=openid&" + extra
                + "&redirect_uri=" + URLEncoder.encode(callback, StandardCharsets.UTF_8)
                + "&code_challenge_method=S256&code_challenge=" + challenge));
    }

    /** Abre una dirección que dio el servidor. */
    public HttpResponse<String> open(String url) throws Exception {
        return follow(browser.get(url));
    }

    public HttpResponse<String> fill(HttpResponse<String> page, Map<String, String> fields) throws Exception {
        return follow(browser.post(action(page), fields));
    }

    public HttpResponse<String> newPassword(HttpResponse<String> page, String password) throws Exception {
        return fill(page, Map.of("password-new", password, "password-confirm", password, "logout-sessions", "on"));
    }

    /** Conecta el celular con lo que trae el formulario, también su nombre. */
    public HttpResponse<String> phone(HttpResponse<String> page, String code) throws Exception {
        Map<String, String> fields = new HashMap<>();
        for (String name : new String[] {"totpSecret", "userLabel", "logout-sessions"}) {
            String value = hidden(page, name);
            if (value != null) {
                fields.put(name, value);
            }
        }
        fields.put("totp", code);
        return fill(page, fields);
    }

    public HttpResponse<String> cancel(HttpResponse<String> page) throws Exception {
        return fill(page, Map.of("cancel-aia", "true"));
    }

    public JsonNode exchange(HttpResponse<String> back) throws Exception {
        Matcher code = Pattern.compile("[?&]code=([^&]+)").matcher(location(back));
        assertThat(code.find()).as(location(back)).isTrue();
        return token(Map.of(
                "grant_type",
                "authorization_code",
                "client_id",
                APP_ACCOUNT,
                "code",
                URLDecoder.decode(code.group(1), StandardCharsets.UTF_8),
                "redirect_uri",
                APP_RETURN,
                "code_verifier",
                VERIFIER));
    }

    public JsonNode token(Map<String, String> form) throws Exception {
        HttpResponse<String> response = browser.post(issuer + "/protocol/openid-connect/token", form);
        return JsonMapper.shared().readTree(response.body());
    }

    public static boolean isBack(HttpResponse<String> response) {
        return response.statusCode() == 302;
    }

    public static String location(HttpResponse<String> response) {
        assertThat(response.statusCode()).as(text(response)).isEqualTo(302);
        return response.headers().firstValue("location").orElseThrow();
    }

    public static String hidden(HttpResponse<String> page, String name) {
        Matcher input = Pattern.compile("<input type=\"hidden\"[^>]*name=\"" + name + "\" value=\"([^\"]*)\"")
                .matcher(page.body());
        return input.find() ? input.group(1) : null;
    }

    public static String text(HttpResponse<String> page) {
        return page.body()
                .replaceAll("(?s)<(script|head|template|section)\\b.*?</\\1>", "")
                .replaceAll("<[^>]+>", " ")
                .replaceAll("\\s+", " ")
                .strip();
    }

    private HttpResponse<String> follow(HttpResponse<String> response) throws Exception {
        HttpResponse<String> current = response;
        for (int hops = 0; current.statusCode() == 302 && hops < 10; hops++) {
            String to = current.headers().firstValue("location").orElseThrow();
            if (!to.startsWith(issuer)) {
                return current;
            }
            current = browser.get(to);
        }
        return current;
    }

    private static String action(HttpResponse<String> page) {
        Matcher action = Pattern.compile("<form[^>]*action=\"([^\"]+)\"").matcher(page.body());
        assertThat(action.find()).as("formulario en: %s", text(page)).isTrue();
        return action.group(1).replace("&amp;", "&");
    }
}
