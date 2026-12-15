package com.techstore.channels.webbff;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.TechstoreApplication;
import com.techstore.channels.security.HttpProbe;
import com.techstore.identity.H1Data;
import java.io.IOException;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.bson.Document;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.context.TypeExcludeFilter;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.type.classreading.MetadataReader;
import org.springframework.core.type.classreading.MetadataReaderFactory;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.testcontainers.mongodb.MongoDBContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/** Sesión web ya abierta. Todo corre con Keycloak apagado: quien ya ingresó sigue trabajando (H1-E23, research R7). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class WebSessionIT {

    private static final String CSRF = "valor-csrf";

    @LocalServerPort
    int port;

    @Autowired
    DataSource dataSource;

    @Autowired
    SessionRepository<?> sessions;

    @Autowired
    MongoTemplate mongo;

    @Autowired
    JsonMapper json;

    private HttpProbe probe;

    @BeforeEach
    void load() {
        probe = new HttpProbe(port);
        H1Data.clear(dataSource);
        H1Data.load(dataSource);
    }

    @AfterEach
    void clear() {
        H1Data.clear(dataSource);
    }

    private String login(UUID sub, Duration unused) {
        return login(sessions, sub, unused);
    }

    private static <S extends Session> String login(SessionRepository<S> repository, UUID sub, Duration unused) {
        S session = repository.createSession();
        session.setAttribute("sub", sub.toString());
        session.setAttribute("id_token", "token-de-" + sub);
        session.setLastAccessedTime(Instant.now().minus(unused));
        repository.save(session);
        return cookie(session.getId());
    }

    private static String cookie(String id) {
        return "SESSION=" + Base64.getEncoder().encodeToString(id.getBytes(StandardCharsets.UTF_8));
    }

    private HttpResponse<String> logout(String cookies) throws IOException, InterruptedException {
        return probe.send("POST", "/api/logout", "", "Cookie", cookies + "; XSRF-TOKEN=" + CSRF, "X-XSRF-TOKEN", CSRF);
    }

    private void assertProblem(HttpResponse<String> response, int status, String example) {
        assertThat(response.statusCode()).isEqualTo(status);
        assertThat(response.headers().firstValue("content-type")).hasValue("application/problem+json");
        assertThat(response.headers().firstValue("location")).isEmpty();
        ObjectNode body = (ObjectNode) json.readTree(response.body());
        ObjectNode expected = (ObjectNode)
                json.readTree(Path.of("../contracts/examples/me", example).toFile());
        assertThat(body.remove("traceId").asString()).matches("[0-9a-f]{32}");
        expected.remove("traceId");
        assertThat(body).isEqualTo(expected);
    }

    @Test
    void H1_E1_withoutSessionThereIsNoData() throws Exception {
        HttpResponse<String> response = probe.get("/api/me");

        assertProblem(response, 401, "unauthenticated.json");
        assertThat(response.headers().allValues("set-cookie")).noneMatch(cookie -> cookie.startsWith("SESSION="));
        assertProblem(probe.get("/api/otra"), 401, "unauthenticated.json");
        assertProblem(probe.get("/oauth2/otra"), 401, "unauthenticated.json");
    }

    @Test
    void H1_E18_theWebDoesNotAcceptBearerTokens() throws Exception {
        assertProblem(probe.get("/api/me", "Authorization", "Bearer x.y.z"), 401, "unauthenticated.json");
    }

    @Test
    void H1_E16_theSessionExpiresAfter30MinutesWithoutUse() throws Exception {
        assertThat(probe.get("/api/me", "Cookie", login(H1Data.ANA, Duration.ofMinutes(29)))
                        .statusCode())
                .isEqualTo(200);
        assertProblem(
                probe.get("/api/me", "Cookie", login(H1Data.ANA, Duration.ofMinutes(31))), 401, "session-expired.json");
    }

    @Test
    void H1_E16_usingTheWebKeepsTheSessionAlive() throws Exception {
        String ana = login(H1Data.ANA, Duration.ofMinutes(29));
        probe.get("/api/me", "Cookie", ana);

        String id = new String(Base64.getDecoder().decode(ana.substring("SESSION=".length())), StandardCharsets.UTF_8);
        assertThat(sessions.findById(id).getLastAccessedTime())
                .isAfter(Instant.now().minusSeconds(60));
    }

    @Test
    void H1_E13_closingRequiresTheCsrfToken() throws Exception {
        String ana = login(H1Data.ANA, Duration.ZERO);

        assertProblem(probe.send("POST", "/api/logout", "", "Cookie", ana), 403, "csrf-invalid.json");
        assertProblem(
                probe.send("POST", "/api/logout", "", "Cookie", ana + "; XSRF-TOKEN=" + CSRF, "X-XSRF-TOKEN", "otro"),
                403,
                "csrf-invalid.json");
        HttpResponse<String> stillOpen = probe.get("/api/me", "Cookie", ana);
        assertThat(stillOpen.statusCode()).isEqualTo(200);
        assertThat(stillOpen.headers().allValues("set-cookie"))
                .filteredOn(cookie -> cookie.startsWith("XSRF-TOKEN="))
                .singleElement()
                .asString()
                .contains("Secure", "SameSite=Strict", "Path=/")
                .doesNotContain("HttpOnly");
    }

    @Test
    void H1_E13_closingEndsTheSessionAndReturnsTheKeycloakAddress() throws Exception {
        String ana = login(H1Data.ANA, Duration.ZERO);

        HttpResponse<String> response = logout(ana);

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("content-type").orElseThrow()).startsWith("application/json");
        assertThat(response.headers().firstValue("cache-control").orElseThrow()).contains("no-store");
        JsonNode body = json.readTree(response.body());
        assertThat(body.propertyNames()).containsExactly("endSessionUrl");
        assertThat(body.get("endSessionUrl").asString())
                .isEqualTo("http://localhost:1/realms/techstore/protocol/openid-connect/logout"
                        + "?client_id=techstore-web&post_logout_redirect_uri=http%3A%2F%2Flocalhost%3A4200%2Fingreso"
                        + "&id_token_hint=token-de-" + H1Data.ANA);
        assertThat(response.headers().allValues("set-cookie"))
                .anyMatch(cookie -> cookie.startsWith("SESSION=;") && cookie.contains("Max-Age=0"));
        assertThat(probe.get("/api/me", "Cookie", ana).statusCode()).isEqualTo(401);
        assertProblem(logout("otra=1"), 401, "unauthenticated.json");
    }

    /** Una solicitud que empezó antes del cierre guarda su copia después. */
    @Test
    void FR_006_aRequestInProgressDoesNotReviveAClosedSession() throws Exception {
        reviveAfterLogout(sessions);
    }

    private <S extends Session> void reviveAfterLogout(SessionRepository<S> repository) throws Exception {
        String ana = login(H1Data.ANA, Duration.ZERO);
        S inProgress = repository.findById(
                new String(Base64.getDecoder().decode(ana.substring("SESSION=".length())), StandardCharsets.UTF_8));

        assertThat(logout(ana).statusCode()).isEqualTo(200);
        repository.save(inProgress);

        assertThat(probe.get("/api/me", "Cookie", ana).statusCode()).isEqualTo(401);
    }

    @Test
    void H1_E13_aDeactivatedUserCanAlsoClose() throws Exception {
        for (UUID sub : List.of(H1Data.PEDRO, H1Data.ONLY_IN_KEYCLOAK)) {
            String session = login(sub, Duration.ZERO);
            assertProblem(probe.get("/api/me", "Cookie", session), 403, "no-access.json");
            assertThat(logout(session).statusCode()).isEqualTo(200);
        }
    }

    @Test
    void H1_E23_twoCopiesShareTheSession(
            @Autowired PostgreSQLContainer postgres, @Autowired MongoDBContainer mongoContainer) throws Exception {
        String ana = login(H1Data.ANA, Duration.ZERO);
        try (ConfigurableApplicationContext copy = new SpringApplicationBuilder(TechstoreApplication.class)
                .initializers(
                        context -> context.getBeanFactory().registerSingleton("withoutTests", new WithoutTestClasses()))
                .run(
                        "--server.port=0",
                        "--spring.datasource.url=" + postgres.getJdbcUrl(),
                        "--spring.datasource.username=" + postgres.getUsername(),
                        "--spring.datasource.password=" + postgres.getPassword(),
                        "--spring.mongodb.uri=" + mongoContainer.getReplicaSetUrl())) {
            HttpProbe other = new HttpProbe(copy.getEnvironment().getRequiredProperty("local.server.port", int.class));
            assertThat(other.get("/api/me", "Cookie", ana).body()).contains("Ana Torres");
            assertThat(logout(ana).statusCode()).isEqualTo(200);
            assertThat(other.get("/api/me", "Cookie", ana).statusCode()).isEqualTo(401);
        }
    }

    /** Documento guardado por la versión 0.1.0. No lo regeneres: si falla, publicar cerraría las sesiones abiertas. */
    @Test
    void H1_E23_readsASessionSavedByAnEarlierVersion() throws Exception {
        Document saved = Document.parse(
                new ClassPathResource("web-session-0.1.0.json").getContentAsString(StandardCharsets.UTF_8));
        saved.put("accessed", new Date());
        saved.put("expireAt", Date.from(Instant.now().plus(Duration.ofMinutes(30))));
        mongo.save(saved, "web_session");

        assertThat(probe.get("/api/me", "Cookie", cookie(saved.getString("_id")))
                        .body())
                .contains("Ana Torres");
    }

    /** La segunda copia arranca como en staging, sin las clases de prueba. */
    private static final class WithoutTestClasses extends TypeExcludeFilter {

        @Override
        public boolean match(MetadataReader reader, MetadataReaderFactory factory) throws IOException {
            return reader.getResource().getURI().toString().contains("/classes/java/test/");
        }

        @Override
        public boolean equals(Object other) {
            return other instanceof WithoutTestClasses;
        }

        @Override
        public int hashCode() {
            return 1;
        }
    }
}
