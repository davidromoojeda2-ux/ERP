package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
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
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Crear una cuenta: datos válidos, usuario repetido aunque esté de baja, reintento sin duplicar y cada corte entre
 * Keycloak y PostgreSQL (T039, CU19_E18, CU19_E21, CU19_E22, research R12).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class CreateUserIT {

    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final UUID RAUL_SUB = H1Data.id("213");
    private static final UUID SAN_ISIDRO = H1Data.id("102");
    private static final UUID ROCIO = H1Data.id("019");
    private static final UUID NEW_SUB = UUID.fromString("01940000-0000-7000-8000-000000000999");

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
    UserAccountWriter writer;

    private AdminWeb web;
    private UUID cashier;

    @BeforeEach
    void load() {
        web = new AdminWeb(port, sessions);
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
        // Rocío todavía no tiene cuenta
        db.sql("delete from identity.user_profile where user_id = ?")
                .param(ROCIO)
                .update();
        db.sql("delete from identity.app_user where id = ?").param(ROCIO).update();
        cashier = db.sql("select id from identity.profile where code = 'CAJERO'")
                .query(UUID.class)
                .single();
        when(accounts.createAccount(eq("rsalinas"), any(), any())).thenReturn(NEW_SUB);
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
    }

    @Test
    void CU19_E18_createsAccountAndShowsTemporaryPasswordOnceExpiringIn24Hours() throws Exception {
        UUID key = UUID.randomUUID();
        AtomicReference<String> givenPassword = new AtomicReference<>();
        doAnswer(call -> {
                    givenPassword.set(call.getArgument(1));
                    return null;
                })
                .when(accounts)
                .setTemporaryPassword(eq(NEW_SUB), anyString());

        Instant before = Instant.now();
        HttpResponse<String> response = create(key, rocio("RSalinas"));

        assertThat(response.statusCode()).isEqualTo(201);
        assertThat(response.headers().firstValue("cache-control"))
                .hasValueSatisfying(value -> assertThat(value).contains("no-store"));
        assertThat(response.headers().firstValue("etag")).isPresent();
        JsonNode body = JsonMapper.shared().readTree(response.body());
        assertThat(body.at("/user/username").asString()).isEqualTo("rsalinas");
        assertThat(body.at("/user/displayName").asString()).isEqualTo("Rocío Salinas");
        assertThat(body.at("/user/profiles/0/name").asString()).isEqualTo("Cajero");
        assertThat(body.at("/user/profiles/0/branches/0/name").asString()).isEqualTo("San Isidro");
        assertThat(body.at("/temporaryPassword").asString())
                .isEqualTo(givenPassword.get())
                .isNotBlank();
        Instant expires = OffsetDateTime.parse(body.at("/expiresAt").asString()).toInstant();
        assertThat(expires)
                .isBetween(before.plus(Duration.ofHours(24)), Instant.now().plus(Duration.ofHours(24)));

        verify(accounts).createAccount("rsalinas", "rsalinas@example.com", key);
        assertThat(db.sql("""
                        select count(*) from identity.app_user u
                        join identity.temporary_password t on t.user_id = u.id
                        where u.username = 'rsalinas' and u.keycloak_sub = ? and u.search_key = 'rocio salinas rsalinas'
                        """).param(NEW_SUB).query(Integer.class).single()).isEqualTo(1);

        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(db.sql("""
                                select action || '|' || entity_label from audit.audit_entry
                                where action = 'user.created'
                                """).query(String.class).list())
                        .containsExactly("user.created|Rocío Salinas"));
        assertThat(db.sql("select string_agg(detail, ' ') from audit.audit_entry")
                        .query(String.class)
                        .single())
                .doesNotContain(givenPassword.get());
    }

    @Test
    void CU19_E21_usernameTakenEvenIfInactiveIsRejectedWithoutTouchingKeycloak() throws Exception {
        db.sql("update identity.app_user set status = 'INACTIVO' where username = 'jramos'")
                .update();
        when(accounts.createAccount(eq("jramos"), any(), any())).thenReturn(NEW_SUB);

        HttpResponse<String> response = create(UUID.randomUUID(), rocio("JRamos"));

        assertThat(response.statusCode()).isEqualTo(409);
        assertThat(response.body()).contains("\"code\":\"USERNAME_TAKEN\"");
        verify(accounts, never()).createAccount(eq("jramos"), any(), any());
    }

    @Test
    void CU19_E21_keycloakAlreadyHasTheUsernameFromAnotherOrigin() throws Exception {
        when(accounts.createAccount(eq("rsalinas"), any(), any()))
                .thenThrow(new BusinessException(ErrorKind.CONFLICT, "USERNAME_TAKEN"));

        HttpResponse<String> response = create(UUID.randomUUID(), rocio("rsalinas"));

        assertThat(response.statusCode()).isEqualTo(409);
        assertThat(response.body()).contains("\"code\":\"USERNAME_TAKEN\"");
        assertThat(countRocio()).isZero();
    }

    @Test
    void CU19_E22_retryWithSameKeyLeavesOneAccountAndNoSecondPassword() throws Exception {
        UUID key = UUID.randomUUID();
        create(key, rocio("rsalinas"));

        HttpResponse<String> again = create(key, rocio("rsalinas"));

        assertThat(again.statusCode()).isEqualTo(201);
        JsonNode body = JsonMapper.shared().readTree(again.body());
        assertThat(body.at("/temporaryPassword").isNull()).isTrue();
        assertThat(body.at("/user/username").asString()).isEqualTo("rsalinas");
        assertThat(countRocio()).isEqualTo(1);
        verify(accounts, times(1)).setTemporaryPassword(eq(NEW_SUB), anyString());
    }

    @Test
    void CU19_E22_sameKeyWithOtherDataIsRejected() throws Exception {
        UUID key = UUID.randomUUID();
        create(key, rocio("rsalinas"));

        HttpResponse<String> other = create(key, rocio("rsalinas").replace("Rocío Salinas", "Rocío Salinas Paz"));

        assertThat(other.statusCode()).isEqualTo(409);
        assertThat(other.body()).contains("\"code\":\"IDEMPOTENCY_KEY_REUSED\"");
    }

    @Test
    void R12_keycloakDownCreatesNothing() throws Exception {
        when(accounts.createAccount(eq("rsalinas"), any(), any()))
                .thenThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"));

        HttpResponse<String> response = create(UUID.randomUUID(), rocio("rsalinas"));

        assertThat(response.statusCode()).isEqualTo(503);
        assertThat(countRocio()).isZero();
    }

    @Test
    void R12_databaseFailsAfterKeycloakAndRetryAdoptsTheSameAccount() throws Exception {
        UUID key = UUID.randomUUID();
        doThrow(new DataAccessResourceFailureException("sin base"))
                .doCallRealMethod()
                .when(writer)
                .create(any());

        assertThat(create(key, rocio("rsalinas")).statusCode()).isEqualTo(500);
        assertThat(countRocio()).isZero();
        verify(accounts, never()).setTemporaryPassword(any(), anyString());

        HttpResponse<String> retry = create(key, rocio("rsalinas"));

        assertThat(retry.statusCode()).isEqualTo(201);
        assertThat(JsonMapper.shared()
                        .readTree(retry.body())
                        .at("/temporaryPassword")
                        .asString())
                .isNotBlank();
        verify(accounts, times(2)).createAccount("rsalinas", "rsalinas@example.com", key);
        assertThat(countRocio()).isEqualTo(1);
    }

    @Test
    void R12_passwordFailsAfterSavingAndRetryReturnsTheAccountWithoutPassword() throws Exception {
        UUID key = UUID.randomUUID();
        doThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"))
                .when(accounts)
                .setTemporaryPassword(eq(NEW_SUB), anyString());

        assertThat(create(key, rocio("rsalinas")).statusCode()).isEqualTo(503);
        reset(accounts);

        HttpResponse<String> retry = create(key, rocio("rsalinas"));

        assertThat(retry.statusCode()).isEqualTo(201);
        assertThat(JsonMapper.shared()
                        .readTree(retry.body())
                        .at("/temporaryPassword")
                        .isNull())
                .isTrue();
        assertThat(countRocio()).isEqualTo(1);
    }

    @Test
    void FR_039_wrongDataIsReportedInItsFieldAndNothingIsCreated() throws Exception {
        HttpResponse<String> badUsername = create(UUID.randomUUID(), rocio("rocío"));
        assertThat(badUsername.statusCode()).isEqualTo(422);
        assertThat(badUsername.body()).contains("\"field\":\"username\"");

        String noBranch = """
                {"displayName":"Rocío Salinas","username":"rsalinas",
                 "assignment":{"profileId":"%s","allBranches":false,"branchIds":[]}}
                """.formatted(cashier);
        HttpResponse<String> missingBranch = create(UUID.randomUUID(), noBranch);
        assertThat(missingBranch.statusCode()).isEqualTo(422);
        assertThat(missingBranch.body()).contains("\"field\":\"assignment.branchIds\"");

        verify(accounts, never()).createAccount(any(), any(), any());
    }

    @Test
    void FR_013_inactiveProfileIsNotAssigned() throws Exception {
        db.sql("update identity.profile set status = 'INACTIVO' where code = 'CAJERO'")
                .update();

        HttpResponse<String> response = create(UUID.randomUUID(), rocio("rsalinas"));

        assertThat(response.statusCode()).isEqualTo(409);
        assertThat(response.body()).contains("\"code\":\"PROFILE_INACTIVE\"");
    }

    @Test
    void FR_038_withoutIdempotencyKeyOrWithoutBeingAdministrator() throws Exception {
        HttpResponse<String> noKey = web.send("POST", web.session(ELENA_SUB), "/api/users", rocio("rsalinas"));
        assertThat(noKey.statusCode()).isEqualTo(400);

        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, unnest(array['user:view', 'user:create', 'profile:view', 'profile:assign'])
                from identity.profile where code = 'GERENTE'
                """).update();
        HttpResponse<String> manager = web.send(
                "POST",
                web.session(RAUL_SUB),
                "/api/users",
                rocio("rsalinas"),
                "Idempotency-Key",
                UUID.randomUUID().toString());
        assertThat(manager.statusCode()).isEqualTo(403);
        assertThat(manager.body()).contains("\"code\":\"ADMINISTRATOR_ONLY\"");
        assertThat(countRocio()).isZero();
    }

    private HttpResponse<String> create(UUID key, String json) throws Exception {
        return web.send("POST", web.session(ELENA_SUB), "/api/users", json, "Idempotency-Key", key.toString());
    }

    private String rocio(String username) {
        return """
                {"displayName":"Rocío Salinas","username":"%s","email":"rsalinas@example.com",
                 "assignment":{"profileId":"%s","allBranches":false,"branchIds":["%s"]}}
                """.formatted(username, cashier, SAN_ISIDRO);
    }

    private int countRocio() {
        return db.sql("select count(*) from identity.app_user where username = 'rsalinas'")
                .query(Integer.class)
                .single();
    }
}
