package com.techstore.channels.webbff;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.security.HttpProbe;
import com.techstore.identity.H1Data;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.session.SessionRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Ingreso completo con un Keycloak real y el realm del repositorio. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class WebLoginIT {

    private static final String CALLBACK = TestBrowser.WEB + "/login/oauth2/code/keycloak";

    @LocalServerPort
    int port;

    @Autowired
    DataSource dataSource;

    @Autowired
    SessionRepository<?> sessions;

    private TestBrowser browser;

    @BeforeEach
    void load() {
        browser = new TestBrowser(port);
        H1Data.clear(dataSource);
        H1Data.load(dataSource);
    }

    @AfterEach
    void clear() {
        H1Data.clear(dataSource);
    }

    private static String location(HttpResponse<String> response) {
        assertThat(response.statusCode()).isEqualTo(302);
        return response.headers().firstValue("location").orElseThrow();
    }

    /** Llega a la página de Keycloak y devuelve su dirección. */
    private String openLogin() throws Exception {
        String closePrevious = location(browser.get("/oauth2/start"));
        assertThat(closePrevious).contains("/protocol/openid-connect/logout?");
        String back = location(browser.get(closePrevious));
        assertThat(back).startsWith(TestBrowser.WEB + "/oauth2/authorization/keycloak");
        return location(browser.get(back));
    }

    private String typePassword(String loginPage) throws Exception {
        HttpResponse<String> page = browser.get(loginPage);
        assertThat(page.statusCode()).isEqualTo(200);
        Matcher action = Pattern.compile("action=\"([^\"]+)\"").matcher(page.body());
        assertThat(action.find()).isTrue();
        return location(browser.post(
                action.group(1).replace("&amp;", "&"),
                Map.of("username", "ana", "password", KeycloakTestConfig.PASSWORD)));
    }

    @Test
    void H1_E2_anaLogsInAndSeesHerBranches() throws Exception {
        String loginPage = openLogin();
        assertThat(loginPage).contains("prompt=login", "code_challenge_method=S256");
        String before = browser.cookie("SESSION");

        String callback = typePassword(loginPage);
        assertThat(callback).startsWith(CALLBACK);
        HttpResponse<String> loggedIn = browser.get(callback);

        assertThat(location(loggedIn)).isEqualTo(TestBrowser.WEB + "/");
        assertThat(loggedIn.headers().allValues("set-cookie"))
                .filteredOn(cookie -> cookie.startsWith("SESSION="))
                .singleElement()
                .asString()
                .contains("HttpOnly", "Secure", "SameSite=Strict", "Path=/")
                .doesNotContain("Max-Age", "Expires", "Domain");
        assertThat(browser.cookie("SESSION")).isNotEqualTo(before);
        assertThat(new HttpProbe(port)
                        .get("/api/me", "Cookie", "SESSION=" + before)
                        .statusCode())
                .isEqualTo(401);

        HttpResponse<String> me = browser.get("/api/me");
        assertThat(me.statusCode()).isEqualTo(200);
        assertThat(me.body()).contains("Ana Torres", "Miraflores", "San Isidro").doesNotContain("Surco");

        // Ningún token llega al navegador; la sesión guarda solo datos simples (research R7, R14)
        assertThat(String.join("\n", browser.received)).doesNotContain("eyJ");
        String id = new String(Base64.getDecoder().decode(browser.cookie("SESSION")));
        assertThat(sessions.findById(id).getAttributeNames())
                .containsExactlyInAnyOrder("sub", "id_token", "login_at", "strong", "sid", "client");
        assertThat(sessions.findById(id).<String>getAttribute("sub")).isEqualTo(H1Data.ANA.toString());
    }

    private String sessionId() {
        return new String(Base64.getDecoder().decode(browser.cookie("SESSION")), StandardCharsets.UTF_8);
    }

    private Jwt idToken() throws Exception {
        String token = sessions.findById(sessionId()).getAttribute("id_token");
        JsonNode claims = JsonMapper.shared().readTree(Base64.getUrlDecoder().decode(token.split("\\.")[1]));
        return Jwt.withTokenValue(token)
                .header("alg", "RS256")
                .claim(
                        "auth_time",
                        Instant.ofEpochSecond(claims.get("auth_time").asLong()))
                .issuedAt(Instant.ofEpochSecond(claims.get("iat").asLong()))
                .build();
    }

    @Test
    void FR_006_loggingInAgainDeletesThePreviousSession() throws Exception {
        browser.get(typePassword(openLogin()));
        String previous = sessionId();

        // Sin pasar por /oauth2/start, que ya la cerraría
        browser.get(typePassword(location(browser.get("/oauth2/authorization/keycloak"))));

        assertThat(sessionId()).isNotEqualTo(previous);
        assertThat(sessions.findById(previous)).isNull();
    }

    /** RecentLoginValidator depende de esto: sin contraseña, Keycloak conserva la hora en que se escribió. */
    @Test
    void FR_006_keycloakKeepsThePasswordTimeWhenItDoesNotAskForIt() throws Exception {
        browser.get(typePassword(openLogin()));
        Instant password = idToken().getClaimAsInstant("auth_time");
        Thread.sleep(2500);

        String withoutPrompt =
                location(browser.get("/oauth2/authorization/keycloak")).replace("prompt=login", "x=y");
        browser.get(location(browser.get(withoutPrompt)));

        assertThat(idToken().getClaimAsInstant("auth_time")).isEqualTo(password);
        assertThat(idToken().getIssuedAt()).isAfter(password.plusSeconds(1));
    }

    @Test
    void FR_006_startingALoginClosesTheWebSession() throws Exception {
        browser.get(typePassword(openLogin()));
        assertThat(browser.get("/api/me").statusCode()).isEqualTo(200);

        browser.get("/oauth2/start");

        assertThat(browser.get("/api/me").statusCode()).isEqualTo(401);
    }

    @Test
    void R16_cancelledOrRepeatedLoginGoesBackToTheWeb() throws Exception {
        String loginPage = openLogin();
        Matcher state = Pattern.compile("[?&]state=([^&]+)").matcher(loginPage);
        assertThat(state.find()).isTrue();

        assertThat(location(browser.get(CALLBACK + "?error=access_denied&state=" + state.group(1))))
                .isEqualTo(TestBrowser.WEB + "/ingreso?error=LOGIN_FAILED");
        assertThat(browser.get("/api/me").statusCode()).isEqualTo(401);

        String callback = typePassword(openLogin());
        browser.get(callback);
        assertThat(location(browser.get(callback))).isEqualTo(TestBrowser.WEB + "/ingreso?error=LOGIN_FAILED");
    }

    @Test
    void aCallbackFromAnotherBrowserIsRejected() throws Exception {
        String callback = typePassword(openLogin());

        TestBrowser victim = new TestBrowser(port);
        assertThat(location(victim.get(callback))).isEqualTo(TestBrowser.WEB + "/ingreso?error=LOGIN_FAILED");
        assertThat(victim.get("/api/me").statusCode()).isEqualTo(401);
    }
}
