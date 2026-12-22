package com.techstore.channels;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.mobileapi.AppLogin;
import com.techstore.channels.mobileapi.TestTokens;
import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.channels.webbff.TestWebSessions;
import com.techstore.identity.H1Data;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.session.SessionRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/** Cada persona recibe solo lo suyo, en la web y en la app, mientras su cuenta esté activa (FR-004, FR-009). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class OwnDataIT {

    enum Channel {
        WEB("/api"),
        APP("/mobile");

        final String prefix;

        Channel(String prefix) {
            this.prefix = prefix;
        }
    }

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

    /** Cabecera con la credencial de ese canal. */
    private String[] login(Channel channel, UUID sub) {
        return channel == Channel.WEB
                ? new String[] {"Cookie", TestWebSessions.open(sessions, sub, Duration.ZERO)}
                : new String[] {"Authorization", "Bearer " + new TestTokens(issuer).valid(sub)};
    }

    private void assertExample(HttpResponse<String> response, int status, String example) {
        assertThat(response.statusCode()).isEqualTo(status);
        JsonNode body = json.readTree(response.body());
        JsonNode expected =
                json.readTree(Path.of("../contracts/examples/me", example).toFile());
        if (status != 200) {
            ((ObjectNode) body).remove("traceId");
            ((ObjectNode) expected).remove("traceId");
        }
        assertThat(body).isEqualTo(expected);
    }

    @ParameterizedTest
    @EnumSource
    void H1_E19_luisOnlyGetsHisDataEvenIfHeAsksForOthers(Channel channel) throws Exception {
        String[] luis = login(channel, H1Data.LUIS);
        UUID ana = H1Data.id("001");
        UUID surco = H1Data.id("103");
        String tampered = channel.prefix + "/me?userId=" + ana + "&sub=" + H1Data.ANA + "&branchId=" + surco;

        assertExample(
                probe.get(tampered, luis[0], luis[1], "X-User-Id", ana.toString(), "X-Branch-Id", surco.toString()),
                200,
                "luis.json");
        for (String path : List.of("/me/" + ana, "/users/" + ana, "/branches/" + surco)) {
            HttpResponse<String> response = probe.get(channel.prefix + path, luis);
            // La web ya tiene la ficha de usuarios (CU-19 historia 3): sin user:view responde 403
            boolean usersOfTheWeb = channel == Channel.WEB && path.startsWith("/users/");
            assertThat(response.statusCode()).as(path).isEqualTo(usersOfTheWeb ? 403 : 404);
            assertThat(response.body()).doesNotContain("Ana", "Surco", "San Isidro");
        }
    }

    @ParameterizedTest
    @EnumSource
    void H1_E20_deactivatingAnAccountCutsItsOpenSession(Channel channel) throws Exception {
        String[] ana = login(channel, H1Data.ANA);
        assertExample(probe.get(channel.prefix + "/me", ana), 200, "ana.json");

        JdbcClient.create(dataSource)
                .sql("update identity.app_user set status = 'INACTIVO' where keycloak_sub = ?")
                .param(H1Data.ANA)
                .update();

        assertExample(probe.get(channel.prefix + "/me", ana), 403, "no-access.json");
    }

    @Test
    void H1_E20_pedroCannotLogInWithHisPassword() throws Exception {
        AppLogin app = new AppLogin(issuer);

        assertThat(app.typePassword(new TestBrowser(port), "ana").statusCode()).isEqualTo(302);
        HttpResponse<String> pedro = app.typePassword(new TestBrowser(port), "pedro");
        assertThat(pedro.statusCode()).isEqualTo(200);
        assertThat(pedro.headers().firstValue("location")).isEmpty();
    }

    @ParameterizedTest
    @EnumSource
    void H1_E20_whoIsNotActiveInTheErpGetsNoData(Channel channel) throws Exception {
        for (UUID sub : List.of(H1Data.PEDRO, H1Data.ONLY_IN_KEYCLOAK)) {
            assertExample(probe.get(channel.prefix + "/me", login(channel, sub)), 403, "no-access.json");
        }
    }
}
