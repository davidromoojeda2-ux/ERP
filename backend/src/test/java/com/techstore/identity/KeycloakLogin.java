package com.techstore.identity;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.channels.webbff.TestBrowser;
import java.net.URLEncoder;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Entrar a la página de Keycloak como lo haría la web, directo y sin el BFF: sirve también con el servidor sin web. El
 * código que devuelve Keycloak no se canjea, así que el reto PKCE puede ser cualquiera.
 */
public final class KeycloakLogin {

    public static final String CALLBACK = "http://localhost:4200/login/oauth2/code/keycloak";
    public static final String WRONG_PASSWORD = "El usuario o la contraseña no coinciden.";
    public static final String UPDATE_FORM = "kc-passwd-update-form";

    private final TestBrowser browser;
    private final String issuer;

    public KeycloakLogin(TestBrowser browser, String issuer) {
        this.browser = browser;
        this.issuer = issuer;
    }

    /** La respuesta después de escribir usuario y contraseña: una página, o el regreso a la web. */
    public HttpResponse<String> login(String username, String password) throws Exception {
        HttpResponse<String> page = browser.get(issuer
                + "/protocol/openid-connect/auth?client_id=techstore-web&response_type=code&scope=openid"
                + "&prompt=login&redirect_uri=" + URLEncoder.encode(CALLBACK, StandardCharsets.UTF_8)
                + "&code_challenge=" + "c".repeat(43) + "&code_challenge_method=S256");
        assertThat(page.statusCode()).as("página de ingreso de Keycloak").isEqualTo(200);
        return follow(browser.post(action(page.body()), Map.of("username", username, "password", password)));
    }

    /** En la página «Crea tu contraseña». */
    public HttpResponse<String> newPassword(HttpResponse<String> page, String password, String confirmation)
            throws Exception {
        return follow(
                browser.post(action(page.body()), Map.of("password-new", password, "password-confirm", confirmation)));
    }

    /** En la página «Escribe tu código». */
    public HttpResponse<String> code(HttpResponse<String> page, String code) throws Exception {
        return follow(browser.post(action(page.body()), Map.of("otp", code)));
    }

    public static boolean backInTheWeb(HttpResponse<String> response) {
        return response.statusCode() == 302
                && response.headers()
                        .firstValue("location")
                        .filter(to -> to.startsWith(CALLBACK))
                        .isPresent();
    }

    private HttpResponse<String> follow(HttpResponse<String> response) throws Exception {
        HttpResponse<String> current = response;
        for (int hops = 0; current.statusCode() == 302 && !backInTheWeb(current) && hops < 10; hops++) {
            current = browser.get(current.headers().firstValue("location").orElseThrow());
        }
        return current;
    }

    private static String action(String html) {
        Matcher matcher = Pattern.compile("action=\"([^\"]+)\"").matcher(html);
        assertThat(matcher.find()).as("formulario de Keycloak en %s", html).isTrue();
        return matcher.group(1).replace("&amp;", "&");
    }
}
