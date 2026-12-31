package com.techstore.channels;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.mobileapi.TestTokens;
import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestWebSessions;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.CatalogData;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.shared.web.Calls;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Ningún permiso delicado entra al contexto sin ingreso con código, y toda sesión anterior a {@code sessions_valid_from}
 * caduca al instante (T029, T034, CU19_E35, FR-025, SC-007, research R10 y R14).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class StrongLoginIT {

    private static final UUID JORGE = H1Data.id("212");
    private static final UUID SILVIA = H1Data.id("217");

    @TestConfiguration
    static class SampleSensitiveModule {

        interface SamplePorts {
            @PreAuthorize("hasPermission(null, 'staff:view')")
            String staff();

            @PreAuthorize("hasPermission(null, 'finance:view')")
            String finance();

            @PreAuthorize("hasPermission(null, 'stock:view')")
            String stock();
        }

        @Bean
        SamplePorts samplePorts() {
            return new SamplePorts() {
                @Override
                public String staff() {
                    return "personal";
                }

                @Override
                public String finance() {
                    return "finanzas";
                }

                @Override
                public String stock() {
                    return "inventario";
                }
            };
        }

        @Bean
        SampleSensitiveController sampleSensitiveController(SamplePorts ports) {
            return new SampleSensitiveController(ports);
        }
    }

    @RestController
    record SampleSensitiveController(SampleSensitiveModule.SamplePorts ports) {

        @GetMapping({"/api/ejemplo/personal", "/mobile/ejemplo/personal"})
        @Calls(value = SampleSensitiveModule.SamplePorts.class, method = "staff")
        String staff() {
            return ports.staff();
        }

        @GetMapping({"/api/ejemplo/finanzas-us5", "/mobile/ejemplo/finanzas-us5"})
        @Calls(value = SampleSensitiveModule.SamplePorts.class, method = "finance")
        String finance() {
            return ports.finance();
        }

        @GetMapping({"/api/ejemplo/stock-us5", "/mobile/ejemplo/stock-us5"})
        @Calls(value = SampleSensitiveModule.SamplePorts.class, method = "stock")
        String stock() {
            return ports.stock();
        }
    }

    @LocalServerPort
    int port;

    @Value("${techstore.web.issuer}")
    String issuer;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    SessionRepository<?> sessions;

    @MockitoBean
    AccountProvider accounts;

    private HttpProbe probe;

    @BeforeEach
    void load() {
        probe = new HttpProbe(port);
        CatalogData.load(dataSource);
    }

    @AfterEach
    void clear() {
        CatalogData.clear(dataSource);
    }

    @Test
    void CU19_E35_receivingHrWhileLoggedInWithoutCodeKeepsItHiddenUntilNextStrongLogin() throws Exception {
        String weakCookie = openWebSession(JORGE, false, Instant.now());
        String weakToken = new TestTokens(issuer).valid(JORGE);

        // Jorge entra como Comprador: ve inventario, no ve Personal
        assertThat(probe.get("/api/ejemplo/stock-us5", "Cookie", weakCookie).statusCode())
                .isEqualTo(200);
        assertThat(probe.get("/mobile/ejemplo/stock-us5", "Authorization", "Bearer " + weakToken)
                        .statusCode())
                .isEqualTo(200);

        // Elena le asigna Recursos humanos mientras Jorge tiene la sesión abierta
        db.sql("""
                insert into identity.user_profile (id, user_id, profile_id, branch_id)
                select uuidv7(), app_user.id, profile.id, '01940000-0000-7000-8000-000000000104'::uuid
                from identity.app_user, identity.profile
                where username = 'jramos' and name_key = 'recursos humanos'
                """).update();

        // En la sesión sin código: Personal no aparece ni responde, lo demás sigue igual
        assertThat(probe.get("/api/me/authorization", "Cookie", weakCookie).body())
                .doesNotContain("\"code\":\"staff\"");
        assertThat(probe.get("/api/ejemplo/personal", "Cookie", weakCookie).statusCode())
                .isEqualTo(403);
        assertThat(probe.get("/mobile/ejemplo/personal", "Authorization", "Bearer " + weakToken)
                        .statusCode())
                .isEqualTo(403);
        assertThat(probe.get("/api/ejemplo/stock-us5", "Cookie", weakCookie).statusCode())
                .isEqualTo(200);

        // Al volver a entrar con código del celular, Personal aparece y responde
        phoneConnectedAt(JORGE, "now()");
        String strongCookie = openWebSession(JORGE, true, Instant.now());
        when(accounts.phonesConnectedAt(JORGE)).thenReturn(List.of(Instant.now().minus(Duration.ofDays(30))));
        String strongToken = new TestTokens(issuer)
                .changed(
                        JORGE,
                        claims -> claims.claim("amr", List.of("pwd", "otp"))
                                .claim("auth_time", Instant.now().getEpochSecond()));

        assertThat(probe.get("/api/me/authorization", "Cookie", strongCookie).body())
                .contains("\"code\":\"staff\"");
        assertThat(probe.get("/api/ejemplo/personal", "Cookie", strongCookie).statusCode())
                .isEqualTo(200);
        assertThat(probe.get("/mobile/ejemplo/personal", "Authorization", "Bearer " + strongToken)
                        .statusCode())
                .isEqualTo(200);
    }

    @Test
    void R10_firstTimePhoneConnectionInAppCountsAsStrongLoginWithin30Minutes() throws Exception {
        Instant connectedAt = Instant.now().minusSeconds(10);
        Instant authTime = Instant.now();
        when(accounts.phonesConnectedAt(SILVIA)).thenReturn(List.of(connectedAt));
        db.sql("""
                        insert into identity.account_change (event_id, user_id, kind, occurred_at, session_id, result,
                            applied_at)
                        select uuidv7(), id, 'PHONE', now(), 'silvia-1', 'PHONE_CONNECTED', now()
                        from identity.app_user where keycloak_sub = ?
                        """).param(SILVIA).update();

        // Primer ingreso: amr solo trae pwd, pero la credencial del celular se creó justo antes de auth_time
        String firstLoginToken = new TestTokens(issuer)
                .changed(
                        SILVIA,
                        claims -> claims.claim("amr", List.of("pwd"))
                                .claim("auth_time", authTime.getEpochSecond())
                                .claim("sid", "silvia-1"));

        assertThat(probe.get("/mobile/ejemplo/personal", "Authorization", "Bearer " + firstLoginToken)
                        .statusCode())
                .isEqualTo(200);
        assertThat(db.sql("select phone_connected_at is not null from identity.app_user where keycloak_sub = ?")
                        .param(SILVIA)
                        .query(Boolean.class)
                        .single())
                .isTrue();

        // Otro ingreso a la misma hora solo probó la contraseña: el celular lo conectó aquel
        String anotherLogin = new TestTokens(issuer)
                .changed(
                        SILVIA,
                        claims -> claims.claim("amr", List.of("pwd"))
                                .claim("auth_time", authTime.getEpochSecond())
                                .claim("sid", "silvia-2"));
        assertThat(probe.get("/mobile/ejemplo/personal", "Authorization", "Bearer " + anotherLogin)
                        .statusCode())
                .isEqualTo(403);

        // Un token emitido antes de conectar el celular, sin otp, no abre el acceso delicado
        String olderToken = new TestTokens(issuer)
                .changed(
                        SILVIA,
                        claims -> claims.claim("amr", List.of("pwd"))
                                .claim("auth_time", connectedAt.minusSeconds(60).getEpochSecond()));
        assertThat(probe.get("/mobile/ejemplo/personal", "Authorization", "Bearer " + olderToken)
                        .statusCode())
                .isEqualTo(403);
    }

    @Test
    void R14_sessionsBeforeCutoffReceive401SessionExpiredInWebAndApp() throws Exception {
        Instant loginAt = Instant.now().minusSeconds(30);
        String webCookie = openWebSession(JORGE, false, loginAt);
        String appToken =
                new TestTokens(issuer).changed(JORGE, claims -> claims.claim("auth_time", loginAt.getEpochSecond()));

        assertThat(probe.get("/api/ejemplo/stock-us5", "Cookie", webCookie).statusCode())
                .isEqualTo(200);
        assertThat(probe.get("/mobile/ejemplo/stock-us5", "Authorization", "Bearer " + appToken)
                        .statusCode())
                .isEqualTo(200);

        // Se cortan las sesiones anteriores a ahora
        db.sql("update identity.app_user set sessions_valid_from = now() where keycloak_sub = ?")
                .param(JORGE)
                .update();

        HttpResponse<String> webExpired = probe.get("/api/ejemplo/stock-us5", "Cookie", webCookie);
        assertThat(webExpired.statusCode()).isEqualTo(401);
        assertThat(webExpired.body()).contains("\"code\":\"SESSION_EXPIRED\"");

        HttpResponse<String> appExpired = probe.get("/mobile/ejemplo/stock-us5", "Authorization", "Bearer " + appToken);
        assertThat(appExpired.statusCode()).isEqualTo(401);
        assertThat(appExpired.body()).contains("\"code\":\"SESSION_EXPIRED\"");

        // Sin la hora del ingreso tampoco vale, aunque el token sea nuevo: al renovarlo parecería un ingreso posterior
        String withoutLoginTime = new TestTokens(issuer).valid(JORGE);
        assertThat(probe.get("/mobile/ejemplo/stock-us5", "Authorization", "Bearer " + withoutLoginTime)
                        .statusCode())
                .isEqualTo(401);
    }

    @Test
    void CU08_E35_theSessionThatMadeTheChangeSurvivesTheCutoffInTheWebAndTheApp() throws Exception {
        Instant loginAt = Instant.now().minusSeconds(30);
        String kept = openSession(sessions, JORGE, false, loginAt, "jorge-1");
        String other = openSession(sessions, JORGE, false, loginAt, "jorge-2");
        String withoutSid = openWebSession(JORGE, false, loginAt);
        cut(JORGE, "jorge-1");

        assertThat(stockInTheWeb(kept)).isEqualTo(200);
        assertThat(stockInTheWeb(other)).isEqualTo(401);
        assertThat(stockInTheWeb(withoutSid)).isEqualTo(401);
        assertThat(stockInTheApp(token(loginAt, "jorge-1"))).isEqualTo(200);
        assertThat(stockInTheApp(token(loginAt, "jorge-2"))).isEqualTo(401);
    }

    @Test
    void R23_theCodeOfALoginCountsOnlyWhileAPhoneIsConnected() throws Exception {
        String cookie = openWebSession(SILVIA, true, Instant.now());
        phoneConnectedAt(SILVIA, "now()");
        assertThat(probe.get("/api/ejemplo/finanzas-us5", "Cookie", cookie).statusCode())
                .isEqualTo(200);

        phoneConnectedAt(SILVIA, "null");

        assertThat(probe.get("/api/ejemplo/finanzas-us5", "Cookie", cookie).statusCode())
                .isEqualTo(403);
    }

    private void phoneConnectedAt(UUID sub, String at) {
        db.sql("update identity.app_user set phone_connected_at = " + at + " where keycloak_sub = ?")
                .param(sub)
                .update();
    }

    private void cut(UUID sub, String keptSession) {
        db.sql("update identity.app_user set sessions_valid_from = now(), kept_session_id = ? where keycloak_sub = ?")
                .param(keptSession)
                .param(sub)
                .update();
    }

    private String token(Instant loginAt, String sid) {
        return new TestTokens(issuer)
                .changed(
                        JORGE,
                        claims -> claims.claim("auth_time", loginAt.getEpochSecond())
                                .claim("sid", sid));
    }

    private int stockInTheWeb(String cookie) throws Exception {
        return probe.get("/api/ejemplo/stock-us5", "Cookie", cookie).statusCode();
    }

    private int stockInTheApp(String token) throws Exception {
        return probe.get("/mobile/ejemplo/stock-us5", "Authorization", "Bearer " + token)
                .statusCode();
    }

    @Test
    void R10_appTokenBeforeCutoffIsRejectedWithoutAskingKeycloak() throws Exception {
        // Token con código de antes de que le quitaran el celular: sin celular en el ERP, registrarlo consultaría
        // Keycloak
        String oldStrongToken = new TestTokens(issuer)
                .changed(
                        JORGE,
                        claims -> claims.claim("amr", List.of("pwd", "otp"))
                                .claim(
                                        "auth_time",
                                        Instant.now().minusSeconds(30).getEpochSecond()));
        db.sql("update identity.app_user set phone_connected_at = null, sessions_valid_from = now()"
                        + " where keycloak_sub = ?")
                .param(JORGE)
                .update();

        HttpResponse<String> expired =
                probe.get("/mobile/ejemplo/stock-us5", "Authorization", "Bearer " + oldStrongToken);

        assertThat(expired.statusCode()).isEqualTo(401);
        assertThat(expired.body()).contains("\"code\":\"SESSION_EXPIRED\"");
        verify(accounts, never()).phonesConnectedAt(JORGE);
    }

    private String openWebSession(UUID sub, boolean strong, Instant loginAt) {
        return openSession(sessions, sub, strong, loginAt, null);
    }

    @SuppressWarnings("unchecked")
    private static <S extends Session> String openSession(
            SessionRepository<S> repository, UUID sub, boolean strong, Instant loginAt, String sid) {
        S session = repository.createSession();
        session.setAttribute("sub", sub.toString());
        session.setAttribute("id_token", "token-de-" + sub);
        session.setAttribute("login_at", loginAt);
        session.setAttribute("strong", strong);
        if (sid != null) {
            session.setAttribute("sid", sid);
        }
        repository.save(session);
        return TestWebSessions.cookie(session.getId());
    }
}
