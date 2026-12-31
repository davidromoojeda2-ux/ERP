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
import org.junit.jupiter.params.provider.ValueSource;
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

    /** Ninguna operación de Mi cuenta recibe a quién: lo que se agregue a mano no cambia de quién se trata (SC-007). */
    @ParameterizedTest
    @EnumSource
    void CU08_E43_hisOwnAccountIsAlwaysHisEvenIfHeAsksForOthers(Channel channel) throws Exception {
        String[] luis = login(channel, H1Data.LUIS);
        UUID ana = H1Data.id("001");
        String others = "?userId=" + ana + "&sub=" + H1Data.ANA;

        HttpResponse<String> account = probe.get(
                channel.prefix + "/me/account" + others,
                luis[0],
                luis[1],
                "X-User-Id",
                ana.toString(),
                "X-Session-Id",
                "de-ana");
        assertThat(account.statusCode()).isEqualTo(200);
        assertThat(json.readTree(account.body()).path("displayName").asString()).startsWith("Luis");
        assertThat(account.body()).doesNotContain("Ana", ana.toString(), H1Data.ANA.toString());
        for (String path : List.of("/me/account/" + ana, "/users/" + ana + "/account")) {
            assertThat(probe.get(channel.prefix + path, luis).statusCode())
                    .as(path)
                    .isEqualTo(404);
        }
    }

    @Test
    void CU08_E43_aBodyThatNamesAnotherPersonIsRejected() throws Exception {
        String[] luis = login(Channel.WEB, H1Data.LUIS);
        String another = "{\"code\":\"123456\",\"userId\":\"" + H1Data.id("001") + "\"}";
        for (String path : List.of("/phone/start", "/phone/disconnect")) {
            HttpResponse<String> response = probe.send(
                    "POST",
                    "/api/me" + path,
                    another,
                    "Content-Type",
                    "application/json",
                    "Cookie",
                    luis[1] + "; XSRF-TOKEN=de-luis",
                    "X-XSRF-TOKEN",
                    "de-luis");
            assertThat(response.statusCode()).as(path + " " + response.body()).isEqualTo(422);
            assertThat(json.readTree(response.body()).at("/errors/0/field").asString())
                    .isEqualTo("userId");
        }
    }

    /** Lo que diga la dirección o una cabecera no cambia de quién se trata: nada se mueve en la cuenta de Ana. */
    @Test
    void CU08_E43_everyOperationIsAboutWhoeverSignedIn() throws Exception {
        String others = "?userId=" + H1Data.id("001") + "&sub=" + H1Data.ANA;
        String[] web = login(Channel.WEB, H1Data.LUIS);
        String[] app = login(Channel.APP, H1Data.LUIS);
        String before = accountOfAna();

        for (String path : List.of(
                "/api/me/password/start",
                "/api/me/phone/start",
                "/api/me/phone/disconnect",
                "/api/me/account-changes/settle",
                "/mobile/me/account-changes/settle")) {
            boolean mobile = path.startsWith("/mobile");
            String cookie = web[1] + "; XSRF-TOKEN=de-luis";
            HttpResponse<String> response = probe.send(
                    "POST",
                    path + others,
                    path.contains("/phone/") ? "{\"code\":\"123456\"}" : "",
                    "Content-Type",
                    "application/json",
                    mobile ? app[0] : "Cookie",
                    mobile ? app[1] : cookie,
                    "X-XSRF-TOKEN",
                    "de-luis",
                    "X-User-Id",
                    H1Data.id("001").toString(),
                    "X-Session-Id",
                    "de-ana");
            assertThat(response.statusCode()).as(path + " " + response.body()).isNotEqualTo(403);
            assertThat(response.body()).as(path).doesNotContain("Ana", H1Data.ANA.toString());
            assertThat(accountOfAna()).as(path).isEqualTo(before);
        }
    }

    private String accountOfAna() {
        return JdbcClient.create(dataSource)
                .sql("""
                        select to_jsonb(u) || jsonb_build_object(
                            'permits', (select count(*) from identity.phone_change p where p.user_id = u.id),
                            'checks', (select count(*) from identity.code_check c where c.user_id = u.id),
                            'changes', (select count(*) from identity.account_change a where a.user_id = u.id))
                        from identity.app_user u where u.keycloak_sub = ?
                        """)
                .param(H1Data.ANA)
                .query(String.class)
                .single();
    }

    /** Los clientes de Mi cuenta solo sirven para la página de ingreso: sus tokens no abren la app. */
    @ParameterizedTest
    @ValueSource(strings = {"techstore-code-check", "techstore-web-account"})
    void CU08_E43_tokensOfTheAccountClientsOpenNothing(String client) throws Exception {
        TestTokens tokens = new TestTokens(issuer);
        for (List<String> audience : List.of(List.<String>of(), List.of(client))) {
            String token = tokens.changed(
                    H1Data.LUIS, claims -> claims.claim("azp", client).claims(all -> all.put("aud", audience)));
            assertThat(probe.get("/mobile/me/account", "Authorization", "Bearer " + token)
                            .statusCode())
                    .isEqualTo(401);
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
