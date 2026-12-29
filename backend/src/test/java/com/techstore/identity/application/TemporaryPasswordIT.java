package com.techstore.identity.application;

import static com.techstore.identity.KeycloakLogin.UPDATE_FORM;
import static com.techstore.identity.KeycloakLogin.WRONG_PASSWORD;
import static com.techstore.identity.KeycloakLogin.backInTheWeb;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import com.techstore.identity.KeycloakLogin;
import com.techstore.identity.application.port.in.system.ExpireTemporaryPasswordsUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import tools.jackson.databind.json.JsonMapper;

/**
 * La contraseña temporal con un Keycloak real: obliga a crear una propia, rechaza las reglas de FR-022, sirve una sola
 * vez, vence a las 24 horas y no queda en registros, eventos ni historial (T040, CU19_E19, CU19_E20, research R13).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
@ExtendWith(OutputCaptureExtension.class)
class TemporaryPasswordIT {

    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final UUID SAN_ISIDRO = H1Data.id("102");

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

    @Autowired
    ExpireTemporaryPasswordsUseCase expire;

    @MockitoSpyBean
    AccountProvider accounts;

    private AdminWeb web;

    @BeforeEach
    void load() {
        web = new AdminWeb(port, sessions);
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
    }

    @Test
    void CU19_E19_E20_firstLoginMustCreateOwnPasswordFollowingTheRulesAndTheTemporaryStopsWorking(CapturedOutput output)
            throws Exception {
        String username = unique("rsalinas");
        String temporary = create(username);
        KeycloakLogin keycloak = browser();

        HttpResponse<String> update = keycloak.login(username, temporary);
        assertThat(update.statusCode()).isEqualTo(200);
        assertThat(update.body()).contains(UPDATE_FORM, "Crea tu contraseña", "8 caracteres o más");

        update = keycloak.newPassword(update, "corta1", "corta1");
        assertThat(update.body()).contains("Usa 8 caracteres o más.");
        update = keycloak.newPassword(update, username + "-2027", username + "-2027");
        assertThat(update.body()).contains("No incluyas tu usuario.");
        update = keycloak.newPassword(update, "luna-de-mayo-71", "luna-de-mayo-72");
        assertThat(update.body()).contains("Las dos no coinciden.");

        assertThat(backInTheWeb(keycloak.newPassword(update, "luna-de-mayo-71", "luna-de-mayo-71")))
                .isTrue();
        assertThat(browser().login(username, temporary).body()).contains(WRONG_PASSWORD);

        assertThat(output.getAll()).doesNotContain(temporary);
        // El evento ya llegó a audit cuando está su fila: recién entonces vale buscar la contraseña
        await().atMost(Duration.ofSeconds(10))
                .until(() -> db.sql("select count(*) from audit.audit_entry where action = 'user.created'")
                                .query(Integer.class)
                                .single()
                        == 1);
        assertThat(db.sql("select coalesce(string_agg(serialized_event, ' '), '') from platform.event_publication")
                        .query(String.class)
                        .single())
                .doesNotContain(temporary);
        assertThat(db.sql("select coalesce(string_agg(detail, ' '), '') from audit.audit_entry")
                        .query(String.class)
                        .single())
                .doesNotContain(temporary);
    }

    @Test
    void R13_after24HoursTheTemporaryPasswordNoLongerWorks() throws Exception {
        String username = unique("lquispe");
        String temporary = create(username);
        expireAll();

        await().atMost(Duration.ofSeconds(10)).until(() -> expire.expireDue() == 1);

        HttpResponse<String> late = browser().login(username, temporary);
        assertThat(late.body()).contains(WRONG_PASSWORD).doesNotContain(UPDATE_FORM);
        assertThat(db.sql("select count(*) from identity.temporary_password")
                        .query(Integer.class)
                        .single())
                .isZero();
    }

    /** Le dieron otra justo cuando vencía la anterior: la nueva sirve y conserva su propio vencimiento. */
    @Test
    void R13_aPasswordGivenWhileTheOldOneExpiresStillWorks() throws Exception {
        String username = unique("jquinto");
        create(username);
        UUID user = db.sql("select id from identity.app_user where username = ?")
                .param(username)
                .query(UUID.class)
                .single();
        db.sql("update identity.temporary_password set issued_at = now() - interval '25 hours', "
                        + "expires_at = now() - interval '1 hour'")
                .update();
        String[] second = new String[1];
        doAnswer(call -> {
                    second[0] = JsonMapper.shared()
                            .readTree(web.send(
                                            "POST",
                                            web.session(ELENA_SUB),
                                            "/api/users/" + user + "/temporary-password",
                                            "")
                                    .body())
                            .at("/temporaryPassword")
                            .asString();
                    return call.callRealMethod();
                })
                .when(accounts)
                .expireTemporaryPassword(any(), any());

        expire.expireDue();

        assertThat(browser().login(username, second[0]).body()).contains(UPDATE_FORM);
        assertThat(db.sql("select expires_at > now() from identity.temporary_password where user_id = ?")
                        .param(user)
                        .query(Boolean.class)
                        .single())
                .isTrue();
    }

    @Test
    void R13_whoAlreadyCreatedTheirPasswordKeepsIt() throws Exception {
        String username = unique("mtorres");
        String temporary = create(username);
        KeycloakLogin keycloak = browser();
        keycloak.newPassword(keycloak.login(username, temporary), "sol-de-enero-55", "sol-de-enero-55");
        expireAll();

        await().atMost(Duration.ofSeconds(10)).until(() -> expire.expireDue() == 1);

        assertThat(backInTheWeb(browser().login(username, "sol-de-enero-55"))).isTrue();
    }

    private KeycloakLogin browser() {
        return new KeycloakLogin(new TestBrowser(port), issuer);
    }

    /** Vence poco después de darse: Keycloak recuerda cuándo se creó, y una dada tras el vencimiento es otra. */
    private void expireAll() {
        db.sql("update identity.temporary_password set issued_at = now() - interval '1 day', "
                        + "expires_at = now() + interval '2 seconds'")
                .update();
    }

    /** Keycloak guarda las cuentas de una prueba a otra: cada una crea la suya. */
    private static String unique(String base) {
        return base + Long.toString(System.nanoTime() % 1_000_000, 36);
    }

    private String create(String username) throws Exception {
        UUID cashier = db.sql("select id from identity.profile where code = 'CAJERO'")
                .query(UUID.class)
                .single();
        HttpResponse<String> created = web.send(
                "POST",
                web.session(ELENA_SUB),
                "/api/users",
                """
                {"displayName":"Rocío Salinas","username":"%s",
                 "assignment":{"profileId":"%s","allBranches":false,"branchIds":["%s"]}}
                """.formatted(username, cashier, SAN_ISIDRO),
                "Idempotency-Key",
                UUID.randomUUID().toString());
        assertThat(created.statusCode()).as(created.body()).isEqualTo(201);
        return JsonMapper.shared()
                .readTree(created.body())
                .at("/temporaryPassword")
                .asString();
    }
}
