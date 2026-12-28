package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestWebSessions;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

/**
 * Quitar el celular de una persona: identidad y motivo obligatorios, primero Keycloak y luego PostgreSQL, sesiones
 * cerradas y registro de auditoría (T030, CU19_E36, FR-026, research R11).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class RemoveUserPhoneIT {

    private static final UUID ELENA = H1Data.id("010");
    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final UUID ANA = H1Data.id("014");
    private static final UUID ANA_SUB = H1Data.id("214");
    private static final UUID RAUL = H1Data.id("013");
    private static final UUID RAUL_SUB = H1Data.id("213");
    private static final UUID MARCO = H1Data.id("018");
    private static final String CSRF = "csrf-us5";

    @LocalServerPort
    int port;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    SessionRepository<?> sessions;

    @MockitoBean
    AccountProvider accounts;

    @MockitoSpyBean
    PhoneRemovalWriter writer;

    private HttpProbe probe;

    @BeforeEach
    void load() {
        probe = new HttpProbe(port);
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
        db.sql("update identity.app_user set phone_connected_at = now() where id = ?")
                .param(ANA)
                .update();
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
    }

    @Test
    void CU19_E36_requiresIdentityAndReasonClosesSessionsAndAuditsChange() throws Exception {
        String elena = webSession(ELENA_SUB);
        String anaSession = webSession(ANA_SUB);
        doNothing().when(accounts).removePhone(ANA_SUB);
        doNothing().when(accounts).closeSessions(ANA_SUB);

        HttpResponse<String> response =
                postRemovePhone(elena, ANA, "{\"identityChecked\":true,\"reason\":\"Perdió su celular en un taxi\"}");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.headers().firstValue("etag")).isPresent();
        assertThat(response.body()).contains("\"phoneConnected\":false", "\"status\":\"ACTIVE\"");

        verify(accounts).removePhone(ANA_SUB);
        verify(accounts).closeSessions(ANA_SUB);

        assertThat(db.sql("select phone_connected_at is null from identity.app_user where id = ?")
                        .param(ANA)
                        .query(Boolean.class)
                        .single())
                .isTrue();
        assertThat(probe.get("/api/me/authorization", "Cookie", anaSession).statusCode())
                .isEqualTo(401);

        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(db.sql("""
                                        select action || '|' || entity_id || '|' || reason || '|' || client
                                        from audit.audit_entry
                                        where action = 'user.phone_removed'
                                        """).query(String.class).list())
                        .containsExactly(
                                "user.phone_removed|" + ANA + "|Perdió su celular en un taxi|Chrome en Windows"));
    }

    @Test
    void CU19_E36_someoneWithSensitiveAccessIsLeftWaitingForANewPhone() throws Exception {
        db.sql(
                        "insert into identity.user_profile (id, user_id, profile_id) select uuidv7(), ?, id from identity.profile where code = 'ADMIN'")
                .param(ANA)
                .update();

        HttpResponse<String> response = postRemovePhone(
                webSession(ELENA_SUB), ANA, "{\"identityChecked\":true,\"reason\":\"Cambió de celular\"}");

        assertThat(response.body()).contains("\"status\":\"PHONE_PENDING\"");
    }

    @Test
    void CU19_E36_rejectsMissingIdentityCheckAndMissingReason() throws Exception {
        String elena = webSession(ELENA_SUB);

        HttpResponse<String> unchecked =
                postRemovePhone(elena, ANA, "{\"identityChecked\":false,\"reason\":\"Perdió su celular\"}");
        assertThat(unchecked.statusCode()).isEqualTo(422);
        assertThat(unchecked.body()).contains("\"field\":\"identityChecked\"");

        HttpResponse<String> noReason = postRemovePhone(elena, ANA, "{\"identityChecked\":true,\"reason\":\"   \"}");
        assertThat(noReason.statusCode()).isEqualTo(422);
        assertThat(noReason.body()).contains("\"field\":\"reason\"");

        verify(accounts, never()).removePhone(ANA_SUB);
    }

    @Test
    void FR_028_FR_029_notTheirOwnNorOfSomeoneWithSensitiveAccessIfNotAdministrator() throws Exception {
        String elena = webSession(ELENA_SUB);
        HttpResponse<String> own =
                postRemovePhone(elena, ELENA, "{\"identityChecked\":true,\"reason\":\"Cambio de equipo\"}");
        assertThat(own.statusCode()).isEqualTo(403);
        assertThat(own.body()).contains("\"code\":\"OWN_ACCOUNT\"");

        // Raúl tiene user:edit pero no es Administrador, y Marco sí
        db.sql(
                        "insert into identity.user_profile (id, user_id, profile_id) select uuidv7(), ?, id from identity.profile where code = 'ADMIN'")
                .param(MARCO)
                .update();
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, unnest(array['user:view', 'user:edit'])
                from identity.profile where code = 'GERENTE'
                """).update();
        String raul = webSession(RAUL_SUB);
        HttpResponse<String> nonAdmin =
                postRemovePhone(raul, MARCO, "{\"identityChecked\":true,\"reason\":\"Cambio\"}");
        assertThat(nonAdmin.statusCode()).isEqualTo(403);
        assertThat(nonAdmin.body()).contains("\"code\":\"SENSITIVE_ACCOUNT\"");
    }

    @Test
    void R11_keycloakFailureLeavesDatabaseUntouchedAndPhoneNotConnectedReturns409() throws Exception {
        String elena = webSession(ELENA_SUB);

        when(accounts.phonesConnectedAt(MARCO)).thenReturn(List.of());
        HttpResponse<String> noPhone =
                postRemovePhone(elena, MARCO, "{\"identityChecked\":true,\"reason\":\"No tiene\"}");
        assertThat(noPhone.statusCode()).isEqualTo(409);
        assertThat(noPhone.body()).contains("\"code\":\"PHONE_NOT_CONNECTED\"");

        doThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"))
                .when(accounts)
                .removePhone(ANA_SUB);
        HttpResponse<String> unavailable =
                postRemovePhone(elena, ANA, "{\"identityChecked\":true,\"reason\":\"Se cayó Keycloak\"}");
        assertThat(unavailable.statusCode()).isEqualTo(503);
        assertThat(unavailable.body()).contains("\"code\":\"IDENTITY_PROVIDER_UNAVAILABLE\"");

        assertThat(db.sql("select phone_connected_at is not null from identity.app_user where id = ?")
                        .param(ANA)
                        .query(Boolean.class)
                        .single())
                .isTrue();
    }

    @Test
    void R11_databaseFailureAfterKeycloakStillClosesSessionsInTheErp() throws Exception {
        String anaSession = webSession(ANA_SUB);
        doThrow(new DataAccessResourceFailureException("sin base")).when(writer).record(ANA, "Perdió su celular");

        HttpResponse<String> failed = postRemovePhone(
                webSession(ELENA_SUB), ANA, "{\"identityChecked\":true,\"reason\":\"Perdió su celular\"}");

        assertThat(failed.statusCode()).isEqualTo(500);
        verify(accounts).removePhone(ANA_SUB);
        // Repetir diría «no tiene celular» (409): el corte en el ERP ya tuvo que quedar hecho
        assertThat(probe.get("/api/me/authorization", "Cookie", anaSession).statusCode())
                .isEqualTo(401);
    }

    private HttpResponse<String> postRemovePhone(String cookie, UUID targetUserId, String json) throws Exception {
        return probe.send(
                "POST",
                "/api/users/" + targetUserId + "/remove-phone",
                json,
                "Content-Type",
                "application/json",
                "Cookie",
                cookie + "; XSRF-TOKEN=" + CSRF,
                "X-XSRF-TOKEN",
                CSRF);
    }

    private String webSession(UUID sub) {
        return openStrongSession(sessions, sub);
    }

    @SuppressWarnings("unchecked")
    private static <S extends Session> String openStrongSession(SessionRepository<S> repository, UUID sub) {
        S session = repository.createSession();
        session.setAttribute("sub", sub.toString());
        session.setAttribute("id_token", "token-de-" + sub);
        session.setAttribute("login_at", Instant.now().minusSeconds(5));
        session.setAttribute("strong", true);
        session.setAttribute("client", "Chrome en Windows");
        repository.save(session);
        return TestWebSessions.cookie(session.getId());
    }
}
