package com.techstore.identity.application;

import static com.techstore.identity.KeycloakLogin.UPDATE_FORM;
import static com.techstore.identity.KeycloakLogin.WRONG_PASSWORD;
import static com.techstore.identity.KeycloakLogin.backInTheWeb;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.mobileapi.AppLogin;
import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.identity.H1Data;
import com.techstore.identity.KeycloakLogin;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.application.port.in.system.SyncAccountUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.modulith.events.FailedEventPublications;
import org.springframework.modulith.events.ResubmissionOptions;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Cuidar las cuentas con un Keycloak real: desbloquear, dar contraseña, cerrar sesiones, dar de baja y reactivar, también
 * con Keycloak caído (T070, CU19_E27, CU19_E39 a CU19_E44, research R11, R14 y R15).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
@ExtendWith(OutputCaptureExtension.class)
class AccountCareIT {

    private static final UUID ELENA = H1Data.id("010");
    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final UUID BEATRIZ = H1Data.id("011");
    private static final UUID RAUL = H1Data.id("013");
    private static final UUID RAUL_SUB = H1Data.id("213");
    private static final UUID JORGE = H1Data.id("012");
    private static final UUID SILVIA = H1Data.id("017");
    private static final UUID PATRICIA = H1Data.id("016");
    private static final UUID CENTRO = H1Data.id("104");
    private static final UUID MIRAFLORES = H1Data.id("101");
    private static final String OWN = "luna-de-mayo-71";
    private static final String REASON = "{\"reason\":\"Dejó la empresa\"}";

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
    FailedEventPublications failedEvents;

    @Autowired
    SyncAccountUseCase syncAccount;

    @MockitoSpyBean
    AccountProvider accounts;

    private AdminWeb web;
    private HttpProbe probe;
    private String elena;

    /** Una persona con su cuenta en Keycloak y su contraseña ya creada. */
    private record Account(UUID id, UUID sub, String username) {}

    @BeforeEach
    void load() {
        web = new AdminWeb(port, sessions);
        probe = new HttpProbe(port);
        AuditData.clear(dataSource);
        CatalogData.load(dataSource);
        elena = web.session(ELENA_SUB);
    }

    @AfterEach
    void clear() {
        reset(accounts);
        // Lo que quede pendiente es de esta prueba: la siguiente vacía las mismas tablas
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(db.sql(
                                        "select count(*) from platform.event_publication where status in ('PUBLISHED','PROCESSING')")
                                .query(Integer.class)
                                .single())
                        .isZero());
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        CatalogData.clear(dataSource);
    }

    @Test
    void CU19_E39_theFileSaysSinceAndUntilWhenAndUnlockingWorksAtOnce() throws Exception {
        Account marco = person("mhuaman");
        lock(marco);

        JsonNode file = file(marco.id());
        assertThat(file.at("/status").asString()).isEqualTo("LOCKED");
        Instant since = Instant.parse(file.at("/lock/since").asString());
        Instant until = Instant.parse(file.at("/lock/until").asString());
        assertThat(Duration.between(since, until)).isBetween(Duration.ofSeconds(898), Duration.ofSeconds(901));
        assertThat(actions(file)).contains("UNLOCK");

        HttpResponse<String> unlocked = post(elena, marco.id(), "unlock", "");

        assertThat(unlocked.statusCode()).as(unlocked.body()).isEqualTo(200);
        JsonNode after = JsonMapper.shared().readTree(unlocked.body());
        assertThat(after.at("/status").asString()).isEqualTo("ACTIVE");
        assertThat(after.at("/lock/since").isMissingNode()).isTrue();
        assertThat(actions(after)).doesNotContain("UNLOCK");
        assertThat(backInTheWeb(browser().login(marco.username(), OWN))).isTrue();

        // Repetirla no cambia nada, tampoco el historial
        assertThat(post(elena, marco.id(), "unlock", "").statusCode()).isEqualTo(200);
        awaitHistory("user.unlocked", 1);
    }

    @Test
    void CU19_E40_aTemporaryPasswordIsShownOnceVoidsThePreviousAndClosesTheirSessions(CapturedOutput output)
            throws Exception {
        Account jorge = person("jramos");
        String session = web.session(jorge.sub());

        HttpResponse<String> given = post(elena, jorge.id(), "temporary-password", "");

        assertThat(given.statusCode()).as(given.body()).isEqualTo(200);
        assertThat(given.headers().firstValue("cache-control").orElseThrow()).contains("no-store");
        JsonNode body = JsonMapper.shared().readTree(given.body());
        String temporary = body.at("/temporaryPassword").asString();
        assertThat(Duration.between(
                        Instant.now(), Instant.parse(body.at("/expiresAt").asString())))
                .isBetween(Duration.ofHours(23), Duration.ofHours(24));

        assertExpired(session);
        assertThat(browser().login(jorge.username(), OWN).body()).contains(WRONG_PASSWORD);
        assertThat(browser().login(jorge.username(), temporary).body()).contains(UPDATE_FORM);

        awaitHistory("user.temporary_password", 1);
        assertThat(web.get(elena, "/api/users/" + jorge.id()).body()).doesNotContain(temporary);
        assertThat(output.getAll()).doesNotContain(temporary);
        assertThat(db.sql("select coalesce(string_agg(detail, ' '), '') from audit.audit_entry")
                        .query(String.class)
                        .single())
                .doesNotContain(temporary);
        // Vence como la de una cuenta nueva (R13)
        assertThat(db.sql("select count(*) from identity.temporary_password where user_id = ?")
                        .param(jorge.id())
                        .query(Integer.class)
                        .single())
                .isOne();
    }

    @Test
    void CU19_E41_closingAllClosesBothBrowsersAndTheApp() throws Exception {
        Account jorge = person("jramos");
        String office = web.session(jorge.sub());
        String home = web.session(jorge.sub());
        String token = appToken(jorge);
        assertThat(app(token).statusCode()).isEqualTo(200);

        JsonNode file = file(jorge.id());
        assertThat(file.at("/sessions").valueStream().map(s -> s.at("/channel").asString()))
                .containsExactlyInAnyOrder("WEB", "WEB", "APP");
        assertThat(file.at("/sessions")
                        .valueStream()
                        .filter(s -> "WEB".equals(s.at("/channel").asString()))
                        .map(s -> s.at("/client").asString()))
                .containsOnly("Chrome en Windows");
        assertThat(actions(file)).contains("CLOSE_SESSIONS");

        HttpResponse<String> closed = post(elena, jorge.id(), "close-sessions", "");

        assertThat(closed.statusCode()).as(closed.body()).isEqualTo(200);
        assertThat(JsonMapper.shared().readTree(closed.body()).at("/sessions").size())
                .isZero();
        assertExpired(office);
        assertExpired(home);
        assertThat(app(token).statusCode()).isEqualTo(401);
        // En Keycloak también: la app no puede renovar su token
        await().atMost(Duration.ofSeconds(10))
                .until(() -> accounts.stateOf(jorge.sub())
                        .orElseThrow()
                        .appSessions()
                        .isEmpty());
        awaitHistory("user.sessions_closed", 1);
        assertThat(post(elena, jorge.id(), "close-sessions", "").statusCode()).isEqualTo(200);
        assertThat(backInTheWeb(browser().login(jorge.username(), OWN))).isTrue();
    }

    @Test
    void CU19_E42_whoLeavesLosesTheAccessEverywhereAndKeepsTheHistory() throws Exception {
        Account jorge = person("jramos");
        String session = web.session(jorge.sub());
        String token = appToken(jorge);
        delegate(jorge.id());
        int history = history();

        HttpResponse<String> left = post(elena, jorge.id(), "deactivate", REASON, "If-Match", version(jorge.id()));

        assertThat(left.statusCode()).as(left.body()).isEqualTo(200);
        JsonNode file = JsonMapper.shared().readTree(left.body());
        assertThat(file.at("/status").asString()).isEqualTo("INACTIVE");
        assertThat(file.at("/profiles").size()).isOne();
        assertThat(actions(file)).contains("REACTIVATE").doesNotContain("DEACTIVATE", "GIVE_PASSWORD", "UNLOCK");
        assertExpired(session);
        assertThat(app(token).statusCode()).isEqualTo(401);
        awaitDisabled(jorge);

        awaitHistory("user.deactivated", 1);
        assertThat(db.sql("select reason from audit.audit_entry where action = 'user.deactivated'")
                        .query(String.class)
                        .single())
                .isEqualTo("Dejó la empresa");
        assertThat(history()).isEqualTo(history + 1);
        assertThat(delegations(jorge.id())).isZero();
    }

    @Test
    void CU19_E42_withKeycloakDownTheErpAlreadyBlocksAndTheRestIsRetried() throws Exception {
        Account jorge = person("jramos");
        String session = web.session(jorge.sub());
        doThrow(unavailable()).when(accounts).setEnabled(any(), anyBoolean());

        assertThat(post(elena, jorge.id(), "deactivate", REASON, "If-Match", version(jorge.id()))
                        .statusCode())
                .isEqualTo(200);

        assertExpired(session);
        // Quien todavía logre entrar en Keycloak no ve nada
        assertThat(web.get(web.session(jorge.sub(), Instant.now().plusSeconds(1)), "/api/me")
                        .statusCode())
                .isEqualTo(403);
        await().atMost(Duration.ofSeconds(10)).until(() -> pendingForKeycloak() == 1);

        reset(accounts);
        failedEvents.resubmit(ResubmissionOptions.defaults().withMinAge(Duration.ZERO));
        awaitDisabled(jorge);
    }

    @Test
    void CU19_E42_needsAReasonAndTheVersionThatWasSeen() throws Exception {
        String current = version(JORGE);

        assertThat(post(elena, JORGE, "deactivate", "{\"reason\":\"  \"}", "If-Match", current)
                        .statusCode())
                .isEqualTo(422);
        assertThat(post(elena, JORGE, "deactivate", REASON).statusCode()).isEqualTo(428);
        assertRejected(post(elena, JORGE, "deactivate", REASON, "If-Match", "\"99\""), 409, "USER_VERSION_CONFLICT");
        assertThat(status(JORGE)).isEqualTo("ACTIVO");
    }

    @Test
    void CU19_E43_whoComesBackRecoversTheirActiveProfilesWithANewPassword() throws Exception {
        Account jorge = person("jramos");
        String session = web.session(jorge.sub());
        db.sql("""
                insert into identity.user_profile (id, user_id, profile_id, branch_id)
                select uuidv7(), ?, id, ? from identity.profile where code = 'VENDEDOR'
                """).param(jorge.id()).param(CENTRO).update();
        delegate(jorge.id());
        post(elena, jorge.id(), "deactivate", REASON, "If-Match", version(jorge.id()));
        awaitDisabled(jorge);
        db.sql("update identity.profile set status = 'INACTIVO' where code = 'VENDEDOR'")
                .update();

        HttpResponse<String> back = post(elena, jorge.id(), "reactivate", "", "If-Match", version(jorge.id()));

        assertThat(back.statusCode()).as(back.body()).isEqualTo(200);
        assertThat(back.headers().firstValue("cache-control").orElseThrow()).contains("no-store");
        JsonNode body = JsonMapper.shared().readTree(back.body());
        assertThat(body.at("/user/status").asString()).isNotEqualTo("INACTIVE");
        assertThat(body.at("/user/profiles")
                        .valueStream()
                        .filter(profile -> profile.at("/active").asBoolean())
                        .map(profile -> profile.at("/name").asString()))
                .containsExactly("Cajero");
        assertThat(delegations(jorge.id())).isZero();
        assertExpired(session);

        String temporary = body.at("/temporaryPassword").asString();
        assertThat(browser().login(jorge.username(), OWN).body()).contains(WRONG_PASSWORD);
        KeycloakLogin keycloak = browser();
        assertThat(backInTheWeb(keycloak.newPassword(
                        keycloak.login(jorge.username(), temporary), "sol-de-enero-55", "sol-de-enero-55")))
                .isTrue();
        awaitHistory("user.reactivated", 1);
    }

    /** La baja pudo quedar esperando a Keycloak: al llegar tarde no apaga la cuenta de quien ya volvió. */
    @Test
    void R11_aLateDeactivationDoesNotUndoTheReactivation() throws Exception {
        Account jorge = person("jramos");
        doThrow(unavailable()).when(accounts).setEnabled(jorge.sub(), false);
        post(elena, jorge.id(), "deactivate", REASON, "If-Match", version(jorge.id()));
        await().atMost(Duration.ofSeconds(10)).until(() -> pendingForKeycloak() == 1);
        reset(accounts);

        JsonNode back = JsonMapper.shared()
                .readTree(post(elena, jorge.id(), "reactivate", "", "If-Match", version(jorge.id()))
                        .body());
        failedEvents.resubmit(ResubmissionOptions.defaults().withMinAge(Duration.ZERO));
        await().atMost(Duration.ofSeconds(10)).until(() -> pendingForKeycloak() == 0);

        verify(accounts, never()).setEnabled(jorge.sub(), false);
        assertThat(browser()
                        .login(jorge.username(), back.at("/temporaryPassword").asString())
                        .body())
                .contains(UPDATE_FORM);
    }

    @Test
    void R11_withKeycloakDownNothingChangesAndItSaysToTryAgain() throws Exception {
        Account jorge = person("jramos");
        String session = web.session(jorge.sub());
        doThrow(unavailable()).when(accounts).setTemporaryPassword(any(), anyString());
        doThrow(unavailable()).when(accounts).unlock(any());
        int history = history();

        assertRejected(post(elena, jorge.id(), "temporary-password", ""), 503, "IDENTITY_PROVIDER_UNAVAILABLE");
        assertRejected(post(elena, jorge.id(), "unlock", ""), 503, "IDENTITY_PROVIDER_UNAVAILABLE");
        assertThat(web.get(session, "/api/me/authorization").statusCode()).isEqualTo(200);

        db.sql("update identity.app_user set status = 'INACTIVO' where id = ?")
                .param(jorge.id())
                .update();
        assertRejected(
                post(elena, jorge.id(), "reactivate", "", "If-Match", version(jorge.id())),
                503,
                "IDENTITY_PROVIDER_UNAVAILABLE");
        assertThat(status(jorge.id())).isEqualTo("INACTIVO");
        assertThat(history()).isEqualTo(history);
    }

    @Test
    void FR_021_noPasswordForWhoIsDeactivatedNorReactivatingWhoIsActive() throws Exception {
        assertRejected(post(elena, JORGE, "reactivate", "", "If-Match", version(JORGE)), 409, "USER_VERSION_CONFLICT");

        db.sql("update identity.app_user set status = 'INACTIVO' where id = ?")
                .param(JORGE)
                .update();
        assertRejected(post(elena, JORGE, "temporary-password", ""), 409, "USER_INACTIVE");
        // Ya estaba de baja: no cambia nada
        assertThat(post(elena, JORGE, "deactivate", REASON, "If-Match", version(JORGE))
                        .statusCode())
                .isEqualTo(200);
        verify(accounts, never()).setTemporaryPassword(any(), anyString());
        assertThat(version(JORGE)).isEqualTo("\"0\"");
    }

    /** Se perdió la respuesta y la pantalla reenvía con la versión que tenía (research R6). */
    @Test
    void R6_sendingTheSameDeactivationAgainChangesNothing() throws Exception {
        String seen = version(JORGE);
        assertThat(post(elena, JORGE, "deactivate", REASON, "If-Match", seen).statusCode())
                .isEqualTo(200);
        String saved = version(JORGE);

        assertThat(post(elena, JORGE, "deactivate", REASON, "If-Match", seen).statusCode())
                .isEqualTo(200);

        assertThat(version(JORGE)).isEqualTo(saved);
        awaitHistory("user.deactivated", 1);
    }

    /** Keycloak ya la había encendido cuando otra persona cambió la cuenta: vuelve a quedar apagada. */
    @Test
    void R11_aReactivationThatIsNotSavedLeavesTheAccountDisabledInKeycloak() throws Exception {
        Account jorge = person("jramos");
        post(elena, jorge.id(), "deactivate", REASON, "If-Match", version(jorge.id()));
        awaitDisabled(jorge);
        doAnswer(call -> {
                    db.sql("update identity.app_user set version = version + 1 where id = ?")
                            .param(jorge.id())
                            .update();
                    return call.callRealMethod();
                })
                .when(accounts)
                .setEnabled(jorge.sub(), true);

        assertRejected(
                post(elena, jorge.id(), "reactivate", "", "If-Match", version(jorge.id())),
                409,
                "USER_VERSION_CONFLICT");

        verify(accounts, times(2)).setEnabled(jorge.sub(), false);
        assertThat(status(jorge.id())).isEqualTo("INACTIVO");
    }

    /** La persona volvió mientras el evento de su baja estaba apagando la cuenta. */
    @Test
    void R11_aDeactivationCrossedWithTheReturnEndsWithTheAccountEnabled() {
        doAnswer(call -> {
                    db.sql("update identity.app_user set status = 'ACTIVO' where id = ?")
                            .param(JORGE)
                            .update();
                    return null;
                })
                .when(accounts)
                .setEnabled(any(), eq(false));
        doNothing().when(accounts).setEnabled(any(), eq(true));
        db.sql("update identity.app_user set status = 'INACTIVO' where id = ?")
                .param(JORGE)
                .update();

        syncAccount.syncAccess(JORGE);

        InOrder order = inOrder(accounts);
        order.verify(accounts).setEnabled(any(), eq(false));
        order.verify(accounts).setEnabled(any(), eq(true));
    }

    @Test
    void CU19_E27_theLastAdministratorStaysAndNobodyDeactivatesThemselves() throws Exception {
        assertRejected(post(elena, ELENA, "deactivate", REASON, "If-Match", "\"0\""), 403, "OWN_ACCOUNT");
        assertRejected(post(raul(), RAUL, "deactivate", REASON, "If-Match", "\"0\""), 403, "OWN_ACCOUNT");

        assertThat(post(elena, BEATRIZ, "deactivate", REASON, "If-Match", "\"0\"")
                        .statusCode())
                .isEqualTo(200);
        assertRejected(post(elena, ELENA, "deactivate", REASON, "If-Match", "\"0\""), 409, "LAST_ADMINISTRATOR");
        // A quien no puede manejar esa cuenta no se le cuenta que es la última
        assertRejected(post(raul(), ELENA, "deactivate", REASON, "If-Match", "\"0\""), 404, "USER_NOT_FOUND");
    }

    @Test
    void FR_029_ownPasswordAndPhoneGoInMyAccount() throws Exception {
        assertRejected(post(elena, ELENA, "temporary-password", ""), 403, "OWN_ACCOUNT");
        assertRejected(post(raul(), RAUL, "temporary-password", ""), 403, "OWN_ACCOUNT");
        assertThat(actions(file(ELENA))).doesNotContain("GIVE_PASSWORD", "REMOVE_PHONE", "DEACTIVATE", "REACTIVATE");
        verify(accounts, never()).setTemporaryPassword(any(), anyString());
    }

    @Test
    void CU19_E44_whoIsNotAdministratorDoesNotTouchSomeoneWithSensitiveAccess() throws Exception {
        String raul = raul();

        assertThat(actions(JsonMapper.shared()
                        .readTree(web.get(raul, "/api/users/" + SILVIA).body())))
                .isEmpty();
        for (HttpResponse<String> attempt : everything(raul, SILVIA)) {
            assertRejected(attempt, 403, "SENSITIVE_ACCOUNT");
        }
        // Elena no trabaja en una sucursal suya: ni siquiera la ve
        for (HttpResponse<String> attempt : everything(raul, ELENA)) {
            assertRejected(attempt, 404, "USER_NOT_FOUND");
        }
        verify(accounts, never()).setTemporaryPassword(any(), anyString());
        verify(accounts, never()).closeSessions(any());
        verify(accounts, never()).updateEmail(any(), anyString());
        assertThat(status(SILVIA)).isEqualTo("ACTIVO");
    }

    /** Un acceso delicado que hoy no abre nada puede volver mañana: su cuenta sigue siendo solo del Administrador. */
    @Test
    void CU19_E44_aSensitiveAccessThatIsOffForNowStillProtectsTheAccount() throws Exception {
        String raul = raul();
        db.sql("update identity.profile set status = 'INACTIVO' where code = 'CONTADOR'")
                .update();
        assertRejected(post(raul, SILVIA, "temporary-password", ""), 403, "SENSITIVE_ACCOUNT");
        db.sql("update identity.profile set status = 'ACTIVO' where code = 'CONTADOR'")
                .update();

        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);
        assertRejected(post(raul, SILVIA, "temporary-password", ""), 403, "SENSITIVE_ACCOUNT");
        CatalogData.contract(dataSource, event -> {}, PackageCode.values());

        db.sql("""
                insert into identity.user_profile (id, user_id, profile_id, branch_id)
                select uuidv7(), ?, id, ? from identity.profile where code = 'CONTADOR'
                """).param(PATRICIA).param(MIRAFLORES).update();
        db.sql("update identity.branch set status = 'INACTIVO' where id = ?")
                .param(MIRAFLORES)
                .update();
        assertRejected(post(raul, PATRICIA, "temporary-password", ""), 403, "SENSITIVE_ACCOUNT");
        verify(accounts, never()).setTemporaryPassword(any(), anyString());
    }

    @Test
    void CU19_E44_withMarcoHeCanDoEverything() throws Exception {
        String raul = raul();
        Account marco = person("mhuaman");
        db.sql("update identity.app_user set phone_connected_at = now() where id = ?")
                .param(marco.id())
                .update();

        assertThat(actions(JsonMapper.shared()
                        .readTree(web.get(raul, "/api/users/" + marco.id()).body())))
                .containsExactly("EDIT_DATA", "GIVE_PASSWORD", "REMOVE_PHONE", "CLOSE_SESSIONS", "DEACTIVATE");
        for (HttpResponse<String> done : everything(raul, marco.id())) {
            assertThat(done.statusCode()).as(done.body()).isEqualTo(200);
        }
        assertThat(post(raul, marco.id(), "reactivate", "", "If-Match", version(marco.id()))
                        .statusCode())
                .isEqualTo(200);
    }

    @Test
    void FR_028_everyBranchOfThePersonMustBeTheirs() throws Exception {
        String raul = raul();
        db.sql("delete from identity.user_profile where user_id = ? and branch_id = ?")
                .param(RAUL)
                .param(MIRAFLORES)
                .update();

        // Jorge trabaja en San Isidro, que es de Raúl, y en Miraflores, que ya no
        assertRejected(post(raul, JORGE, "close-sessions", ""), 403, "OUTSIDE_BRANCHES");
        assertThat(actions(JsonMapper.shared()
                        .readTree(web.get(raul, "/api/users/" + JORGE).body())))
                .isEmpty();
        // Patricia, solo en Centro, sí
        assertThat(post(raul, PATRICIA, "close-sessions", "").statusCode()).isEqualTo(200);
    }

    @Test
    void withoutThePermissionNothingIsPossible() throws Exception {
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, 'user:view' from identity.profile where code = 'GERENTE'
                on conflict do nothing
                """).update();
        String raul = web.session(RAUL_SUB);

        for (HttpResponse<String> attempt : everything(raul, PATRICIA)) {
            assertRejected(attempt, 403, "FORBIDDEN");
        }
    }

    /** Editar, contraseña, celular, sesiones y baja, en ese orden. */
    private List<HttpResponse<String>> everything(String cookie, UUID user) throws Exception {
        return List.of(
                web.send(
                        "PUT",
                        cookie,
                        "/api/users/" + user,
                        "{\"displayName\":\"Otro Nombre\",\"email\":\"otro@example.com\",\"reason\":\"Corrección\"}",
                        "If-Match",
                        version(user)),
                post(cookie, user, "temporary-password", ""),
                post(cookie, user, "remove-phone", "{\"identityChecked\":true,\"reason\":\"Cambió de celular\"}"),
                post(cookie, user, "unlock", ""),
                post(cookie, user, "close-sessions", ""),
                post(cookie, user, "deactivate", REASON, "If-Match", version(user)));
    }

    /** Raúl recibió todo Usuarios sin ser Administrador. */
    private String raul() {
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, unnest(array['user:view', 'user:edit', 'user:deactivate', 'user:revoke_sessions'])
                from identity.profile where code = 'GERENTE'
                on conflict do nothing
                """).update();
        return web.session(RAUL_SUB);
    }

    /** Keycloak guarda las cuentas de una prueba a otra: cada una crea la suya, como Cajero de Centro. */
    private Account person(String base) throws Exception {
        String username = base + UUID.randomUUID().toString().substring(0, 8);
        UUID cashier = db.sql("select id from identity.profile where code = 'CAJERO'")
                .query(UUID.class)
                .single();
        HttpResponse<String> created = web.send(
                "POST",
                elena,
                "/api/users",
                """
                {"displayName":"Persona de Prueba","username":"%s",
                 "assignment":{"profileId":"%s","allBranches":false,"branchIds":["%s"]}}
                """.formatted(username, cashier, CENTRO),
                "Idempotency-Key",
                UUID.randomUUID().toString());
        assertThat(created.statusCode()).as(created.body()).isEqualTo(201);
        JsonNode body = JsonMapper.shared().readTree(created.body());
        KeycloakLogin keycloak = browser();
        assertThat(backInTheWeb(keycloak.newPassword(
                        keycloak.login(username, body.at("/temporaryPassword").asString()), OWN, OWN)))
                .isTrue();
        UUID id = UUID.fromString(body.at("/user/id").asString());
        UUID sub = db.sql("select keycloak_sub from identity.app_user where id = ?")
                .param(id)
                .query(UUID.class)
                .single();
        awaitHistory("user.created", 1);
        return new Account(id, sub, username);
    }

    private void lock(Account account) throws Exception {
        for (int attempt = 1; attempt <= 5; attempt++) {
            browser().login(account.username(), "equivocada-" + attempt);
            Thread.sleep(1_050);
        }
        await().atMost(Duration.ofSeconds(10))
                .until(() -> accounts.lockedAccounts().contains(account.sub()));
    }

    private void delegate(UUID user) {
        db.sql("""
                insert into identity.profile_delegation (user_id, branch_id, permission_code, delegated_by)
                values (?, ?, 'profile:view', ?)
                """).param(user).param(CENTRO).param(ELENA).update();
    }

    private int delegations(UUID user) {
        return db.sql("select count(*) from identity.profile_delegation where user_id = ?")
                .param(user)
                .query(Integer.class)
                .single();
    }

    private String appToken(Account account) throws Exception {
        String token = new AppLogin(issuer)
                .tokens(new TestBrowser(port), account.username(), OWN)
                .get("access_token")
                .asString();
        // En una PC el reloj de Docker puede ir algo adelantado; en el servidor es el mismo
        await().atMost(Duration.ofSeconds(5))
                .until(() -> accounts.stateOf(account.sub()).orElseThrow().appSessions().stream()
                        .allMatch(session -> session.startedAt().isBefore(Instant.now())));
        return token;
    }

    private HttpResponse<String> app(String token) throws Exception {
        return probe.get("/mobile/me", "Authorization", "Bearer " + token);
    }

    private KeycloakLogin browser() {
        return new KeycloakLogin(new TestBrowser(port), issuer);
    }

    private HttpResponse<String> post(String cookie, UUID user, String operation, String body, String... headers)
            throws Exception {
        return web.send("POST", cookie, "/api/users/" + user + "/" + operation, body, headers);
    }

    private JsonNode file(UUID user) throws Exception {
        HttpResponse<String> response = web.get(elena, "/api/users/" + user);
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return JsonMapper.shared().readTree(response.body());
    }

    private static List<String> actions(JsonNode file) {
        return file.at("/allowedActions").valueStream().map(JsonNode::asString).toList();
    }

    private String version(UUID user) {
        return "\""
                + db.sql("select version from identity.app_user where id = ?")
                        .param(user)
                        .query(Long.class)
                        .single()
                + "\"";
    }

    private String status(UUID user) {
        return db.sql("select status from identity.app_user where id = ?")
                .param(user)
                .query(String.class)
                .single();
    }

    private void assertExpired(String cookie) throws Exception {
        HttpResponse<String> response = web.get(cookie, "/api/me/authorization");
        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(response.body()).contains("\"code\":\"SESSION_EXPIRED\"");
    }

    private static void assertRejected(HttpResponse<String> response, int status, String code) {
        assertThat(response.statusCode()).as(response.body()).isEqualTo(status);
        assertThat(response.body()).contains("\"code\":\"" + code + "\"");
    }

    /** Keycloak deja de aceptarla aun con su contraseña. */
    private void awaitDisabled(Account account) {
        await().atMost(Duration.ofSeconds(20))
                .untilAsserted(() -> assertThat(
                                browser().login(account.username(), OWN).body())
                        .contains("Tu cuenta no tiene acceso."));
    }

    private void awaitHistory(String action, int entries) {
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(db.sql("select count(*) from audit.audit_entry where action = ?")
                                .param(action)
                                .query(Integer.class)
                                .single())
                        .isEqualTo(entries));
    }

    private int history() {
        return db.sql("select count(*) from audit.audit_entry where action like 'user.%'")
                .query(Integer.class)
                .single();
    }

    private int pendingForKeycloak() {
        return db.sql("select count(*) from platform.event_publication where listener_id like ?")
                .param("%KeycloakSyncListener%")
                .query(Integer.class)
                .single();
    }

    private static BusinessException unavailable() {
        return new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE");
    }
}
