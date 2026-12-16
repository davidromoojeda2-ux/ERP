package com.techstore.channels.mobileapi;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.channels.webbff.TestWebSessions;
import com.techstore.identity.H1Data;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.session.SessionRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/** Cada credencial que no es el token de la app se rechaza (H1-E18; ADR-004, precisión 5). Keycloak es real. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class CredentialMatrixIT {

    @LocalServerPort
    int port;

    @Value("${techstore.web.issuer}")
    String issuer;

    @Autowired
    DataSource dataSource;

    @Autowired
    SessionRepository<?> sessions;

    @Autowired
    JsonMapper json;

    private HttpProbe probe;
    private TestTokens tokens;

    @BeforeEach
    void load() {
        probe = new HttpProbe(port);
        tokens = new TestTokens(issuer);
        H1Data.clear(dataSource);
        H1Data.load(dataSource);
    }

    @AfterEach
    void clear() {
        H1Data.clear(dataSource);
    }

    private HttpResponse<String> me(String token) throws Exception {
        return probe.get("/mobile/me", "Authorization", "Bearer " + token);
    }

    private void assertAna(HttpResponse<String> response) {
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(json.readTree(response.body())).isEqualTo(example("ana.json"));
    }

    private void assertUnauthenticated(String credential, HttpResponse<String> response) {
        assertThat(response.statusCode()).as(credential).isEqualTo(401);
        assertThat(response.headers().firstValue("content-type")).hasValue("application/problem+json");
        ObjectNode body = (ObjectNode) json.readTree(response.body());
        ObjectNode expected = (ObjectNode) example("unauthenticated.json");
        assertThat(body.remove("traceId").asString()).matches("[0-9a-f]{32}");
        expected.remove("traceId");
        assertThat(body).as(credential).isEqualTo(expected);
    }

    private JsonNode example(String name) {
        return json.readTree(Path.of("../contracts/examples/me", name).toFile());
    }

    @Test
    void H1_E18_aTokenFromKeycloakEntersWithoutOpeningASession() throws Exception {
        JsonNode real = new AppLogin(issuer).tokens(new TestBrowser(port), "ana");

        HttpResponse<String> response = me(real.get("access_token").asString());

        assertAna(response);
        assertThat(response.headers().firstValue("cache-control").orElseThrow()).contains("no-store");
        assertThat(response.headers().firstValue("set-cookie")).isEmpty();
    }

    /** Sin este control, los rechazos de la matriz no probarían nada. */
    @Test
    void H1_E18_theTestTokensOnlyFailBecauseOfTheirChange() throws Exception {
        assertAna(me(tokens.valid(H1Data.ANA)));
        // Tolerancia de 60 s del reloj
        assertAna(me(tokens.changed(
                H1Data.ANA,
                claims -> claims.issuedAt(Instant.now().minusSeconds(330))
                        .expiresAt(Instant.now().minusSeconds(30)))));
    }

    @Test
    void H1_E18_theAppRejectsEveryOtherToken() throws Exception {
        for (Map.Entry<String, String> token : invalidTokens().entrySet()) {
            assertUnauthenticated(token.getKey(), me(token.getValue()));
        }
    }

    private Map<String, String> invalidTokens() throws Exception {
        Instant now = Instant.now();
        String[] valid = tokens.valid(H1Data.ANA).split("\\.");
        String luis = new String(Base64.getUrlDecoder().decode(valid[1]), StandardCharsets.UTF_8)
                .replace(H1Data.ANA.toString(), H1Data.LUIS.toString());
        JsonNode real = new AppLogin(issuer).tokens(new TestBrowser(port), "ana");

        Map<String, String> invalid = new LinkedHashMap<>();
        invalid.put("vacío", "");
        invalid.put("no es un token", "x.y.z");
        invalid.put(
                "vencido",
                tokens.changed(
                        H1Data.ANA, c -> c.issuedAt(now.minusSeconds(390)).expiresAt(now.minusSeconds(90))));
        invalid.put("todavía no vale", tokens.changed(H1Data.ANA, c -> c.notBefore(now.plusSeconds(120))));
        invalid.put("con los datos de otra persona", valid[0] + "." + encode(luis) + "." + valid[2]);
        invalid.put("sin firma", encode("{\"alg\":\"none\",\"typ\":\"JWT\"}") + "." + valid[1] + ".");
        invalid.put(
                "firmado con otra clave",
                tokens.signed(KeycloakTestConfig.rsaKey(), TestTokens.KEY_ID, H1Data.ANA, c -> {}));
        invalid.put("de otro emisor", new TestTokens("http://localhost:1/realms/techstore").valid(H1Data.ANA));
        invalid.put("sin destinatario", tokens.changed(H1Data.ANA, c -> c.claims(all -> all.remove("aud"))));
        invalid.put("para otro servicio", tokens.changed(H1Data.ANA, c -> c.audience(List.of("techstore-web"))));
        invalid.put("sin persona", tokens.changed(H1Data.ANA, c -> c.claims(all -> all.remove("sub"))));
        invalid.put("ID token", real.get("id_token").asString());
        invalid.put("token de renovación", real.get("refresh_token").asString());
        return invalid;
    }

    private static String encode(String text) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(text.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void H1_E18_theTokenOnlyTravelsInItsHeader() throws Exception {
        String token = tokens.valid(H1Data.ANA);

        assertUnauthenticated("ninguna", probe.get("/mobile/me"));
        assertUnauthenticated("en la dirección", probe.get("/mobile/me?access_token=" + token));
        assertUnauthenticated("en una cookie", probe.get("/mobile/me", "Cookie", "access_token=" + token));
        assertUnauthenticated("Basic", probe.get("/mobile/me", "Authorization", "Basic YW5hOmFuYQ=="));
    }

    @Test
    void H1_E18_theCredentialOfOneChannelDoesNotWorkInTheOther() throws Exception {
        String webSession = TestWebSessions.open(sessions, H1Data.ANA, Duration.ZERO);
        assertAna(probe.get("/api/me", "Cookie", webSession));

        assertUnauthenticated("cookie web en la app", probe.get("/mobile/me", "Cookie", webSession));
        assertUnauthenticated(
                "token de la app en la web",
                probe.get("/api/me", "Authorization", "Bearer " + tokens.valid(H1Data.ANA)));
    }

    @ParameterizedTest
    @CsvSource({"/otra, 403", "/error, 403", "/sync/changes, 403", "/webhooks/meta, 403", "/mobile/otra, 404"})
    void H1_E18_anUnplannedRouteIsDeniedEvenWithAValidToken(String path, int status) throws Exception {
        HttpResponse<String> response = probe.get(path, "Authorization", "Bearer " + tokens.valid(H1Data.ANA));

        assertThat(response.statusCode()).isEqualTo(status);
        assertThat(response.headers().firstValue("content-type")).hasValue("application/problem+json");
        assertThat(response.body()).doesNotContain("Ana", "Miraflores");
    }
}
