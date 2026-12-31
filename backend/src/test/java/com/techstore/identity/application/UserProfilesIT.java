package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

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
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Perfiles de una persona: vista previa, varios perfiles y sucursales, quitar uno, perfil inactivo, datos corregidos y
 * versión (T041, CU19_E23, CU19_E24, CU19_E25), un cambio de accesos a la vez (T045, research R6) y siempre alguien que
 * administre (T065, CU19_E27, CU19_E28).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class UserProfilesIT {

    private static final UUID ELENA = H1Data.id("010");
    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final UUID BEATRIZ = H1Data.id("011");
    private static final UUID BEATRIZ_SUB = H1Data.id("211");
    private static final UUID JORGE = H1Data.id("012");
    private static final UUID JORGE_SUB = H1Data.id("212");
    private static final UUID MIRAFLORES = H1Data.id("101");
    private static final UUID SAN_ISIDRO = H1Data.id("102");
    private static final UUID CENTRO = H1Data.id("104");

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

    private AdminWeb web;
    private String elena;
    private UUID buyer;
    private UUID staff;

    @BeforeEach
    void load() {
        web = new AdminWeb(port, sessions);
        AuditData.clear(dataSource);
        CatalogData.load(dataSource);
        elena = web.session(ELENA_SUB);
        buyer = profile("COMPRADOR");
        staff = profile("RRHH");
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        CatalogData.clear(dataSource);
    }

    @Test
    void CU19_E23_previewShowsStaffModuleAndCodeThenEachProfileKeepsItsBranches() throws Exception {
        String assignments = jorgeWithStaffInCentro();

        HttpResponse<String> preview = web.send(
                "POST", elena, "/api/users/" + JORGE + "/profiles/preview", "{\"assignments\":" + assignments + "}");

        assertThat(preview.statusCode()).isEqualTo(200);
        JsonNode body = JsonMapper.shared().readTree(preview.body());
        assertThat(body.at("/newModules").findValuesAsString("code")).containsExactly("staff");
        assertThat(body.at("/needsCode").asBoolean()).isTrue();
        assertThat(rowsOfJorge()).containsExactlyInAnyOrder("COMPRADOR|Miraflores", "COMPRADOR|San Isidro");

        HttpResponse<String> saved = replace(elena, version(JORGE), assignments, "Cubre Recursos humanos en Centro");

        assertThat(saved.statusCode()).isEqualTo(200);
        assertThat(rowsOfJorge())
                .containsExactlyInAnyOrder("COMPRADOR|Miraflores", "COMPRADOR|San Isidro", "RRHH|Centro");
        assertThat(saved.body()).contains("\"name\":\"Recursos humanos\"", "\"code\":\"staff\"");
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(db.sql("""
                                select action || '|' || reason || '|' || detail from audit.audit_entry
                                where action = 'user.assignments'
                                """).query(String.class).list())
                        .singleElement()
                        .satisfies(entry -> assertThat(entry)
                                .startsWith("user.assignments|Cubre Recursos humanos en Centro|")
                                .contains("Recursos humanos", "Centro")));
    }

    @Test
    void CU19_E24_removingAProfileRemovesWhatOnlyItAllowedOnTheNextRequest() throws Exception {
        AccessData.connectPhone(dataSource, JORGE_SUB);
        replace(elena, version(JORGE), jorgeWithStaffInCentro(), "Cubre vacaciones");
        String jorge = web.session(JORGE_SUB);
        assertThat(web.get(jorge, "/api/me/authorization").body()).contains("\"code\":\"staff\"");

        String onlyBuyer = "[{\"profileId\":\"%s\",\"allBranches\":false,\"branchIds\":[\"%s\",\"%s\"]}]"
                .formatted(buyer, MIRAFLORES, SAN_ISIDRO);
        HttpResponse<String> removed = replace(elena, version(JORGE), onlyBuyer, "Terminaron las vacaciones");

        assertThat(removed.statusCode()).isEqualTo(200);
        assertThat(rowsOfJorge()).containsExactlyInAnyOrder("COMPRADOR|Miraflores", "COMPRADOR|San Isidro");
        assertThat(web.get(jorge, "/api/me/authorization").body()).doesNotContain("\"code\":\"staff\"");
    }

    @Test
    void CU19_E25_correctsEmailWithReasonAndHistoryShowsWho() throws Exception {
        long before = version(JORGE);

        HttpResponse<String> response = web.send(
                "PUT",
                elena,
                "/api/users/" + JORGE,
                "{\"displayName\":\"Jorge Ramos\",\"email\":\"jorge.ramos@example.com\",\"reason\":\"Estaba mal escrito\"}",
                "If-Match",
                "\"" + before + "\"");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).contains("\"email\":\"jorge.ramos@example.com\"");
        assertThat(response.headers().firstValue("etag")).hasValue("\"" + (before + 1) + "\"");
        verify(accounts).updateEmail(JORGE_SUB, "jorge.ramos@example.com");
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(db.sql("""
                                select actor_name || '|' || reason || '|' || detail from audit.audit_entry
                                where action = 'user.data'
                                """).query(String.class).list())
                        .singleElement()
                        .satisfies(entry -> assertThat(entry)
                                .startsWith("Elena Paredes|Estaba mal escrito|")
                                .contains("jorge.ramos@example.com")));
    }

    @Test
    void R11_keycloakDownLeavesTheEmailAsItWas() throws Exception {
        doThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"))
                .when(accounts)
                .updateEmail(any(), any());

        HttpResponse<String> response = web.send(
                "PUT",
                elena,
                "/api/users/" + JORGE,
                "{\"displayName\":\"Jorge Ramos\",\"email\":\"jorge.ramos@example.com\",\"reason\":\"Mal escrito\"}",
                "If-Match",
                "\"" + version(JORGE) + "\"");

        assertThat(response.statusCode()).isEqualTo(503);
        assertThat(db.sql("select email is null from identity.app_user where id = ?")
                        .param(JORGE)
                        .query(Boolean.class)
                        .single())
                .isTrue();
    }

    @Test
    void FR_030_staleVersionSaysWhoChangedItAndMissingIfMatchIsRejected() throws Exception {
        long seen = version(JORGE);
        replace(web.session(BEATRIZ_SUB), seen, jorgeWithStaffInCentro(), "Lo pidió la gerencia");

        HttpResponse<String> stale = replace(elena, seen, jorgeWithStaffInCentro(), "Cubre vacaciones");
        assertThat(stale.statusCode()).isEqualTo(409);
        assertThat(stale.body()).contains("\"code\":\"USER_VERSION_CONFLICT\"", "\"changedBy\":\"Beatriz Luna\"");

        HttpResponse<String> noIfMatch = web.send(
                "PUT", elena, "/api/users/" + JORGE + "/profiles", "{\"assignments\":[],\"reason\":\"Sin versión\"}");
        assertThat(noIfMatch.statusCode()).isEqualTo(428);
    }

    @Test
    void R6_sameProfilesAgainSavesNothing() throws Exception {
        long before = version(JORGE);
        String same = "[{\"profileId\":\"%s\",\"allBranches\":false,\"branchIds\":[\"%s\",\"%s\"]}]"
                .formatted(buyer, SAN_ISIDRO, MIRAFLORES);

        HttpResponse<String> response = replace(elena, before, same, "Nada cambia");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(version(JORGE)).isEqualTo(before);
    }

    @Test
    void FR_013_inactiveProfileIsNotAssignedAndPreviewSaysWhichField() throws Exception {
        db.sql("update identity.profile set status = 'INACTIVO' where code = 'RRHH'")
                .update();

        HttpResponse<String> saved = replace(elena, version(JORGE), jorgeWithStaffInCentro(), "Cubre vacaciones");
        assertThat(saved.statusCode()).isEqualTo(409);
        assertThat(saved.body()).contains("\"code\":\"PROFILE_INACTIVE\"");

        HttpResponse<String> preview = web.send(
                "POST",
                elena,
                "/api/users/" + JORGE + "/profiles/preview",
                "{\"assignments\":" + jorgeWithStaffInCentro() + "}");
        assertThat(preview.statusCode()).isEqualTo(422);
        assertThat(preview.body()).contains("PROFILE_INACTIVE");
    }

    @Test
    void FR_036_changingProfilesNeedsAReason() throws Exception {
        HttpResponse<String> blank = replace(elena, version(JORGE), jorgeWithStaffInCentro(), "   ");

        assertThat(blank.statusCode()).isEqualTo(422);
        assertThat(blank.body()).contains("\"field\":\"reason\"");
        verify(accounts, never()).updateEmail(any(), any());
    }

    @Test
    void CU19_E27_theOnlyActiveAdministratorKeepsTheProfileAndThePreviewAlreadySaysIt() throws Exception {
        db.sql("update identity.app_user set status = 'INACTIVO' where id = ?")
                .param(BEATRIZ)
                .update();

        HttpResponse<String> preview =
                web.send("POST", elena, "/api/users/" + ELENA + "/profiles/preview", "{\"assignments\":[]}");
        HttpResponse<String> saved = replace(elena, ELENA, version(ELENA), "[]", "Cambio de puesto");

        assertThat(preview.statusCode()).isEqualTo(422);
        assertThat(preview.body()).contains("\"field\":\"assignments\"", "\"code\":\"LAST_ADMINISTRATOR\"");
        assertThat(saved.statusCode()).isEqualTo(409);
        assertThat(saved.body()).contains("\"code\":\"LAST_ADMINISTRATOR\"");
        assertThat(isAdministrator(ELENA)).isTrue();
    }

    @Test
    void CU19_E28_onlyAnotherAdministratorTakesTheProfileAway() throws Exception {
        HttpResponse<String> preview =
                web.send("POST", elena, "/api/users/" + ELENA + "/profiles/preview", "{\"assignments\":[]}");
        HttpResponse<String> own = replace(elena, ELENA, version(ELENA), "[]", "Cambio de puesto");

        assertThat(preview.statusCode()).isEqualTo(422);
        assertThat(preview.body()).contains("\"field\":\"assignments\"", "\"code\":\"OWN_ACCOUNT\"");
        assertThat(own.statusCode()).isEqualTo(403);
        assertThat(own.body()).contains("\"code\":\"OWN_ACCOUNT\"");
        assertThat(db.sql("select action from audit.audit_entry where outcome = 'DENIED'")
                        .query(String.class)
                        .list())
                .as("solo queda el intento de guardar, no la vista previa")
                .containsExactly("replaceUserProfiles");
        assertThat(isAdministrator(ELENA)).isTrue();

        HttpResponse<String> byBeatriz =
                replace(web.session(BEATRIZ_SUB), ELENA, version(ELENA), "[]", "Cambio de puesto");
        assertThat(byBeatriz.statusCode()).isEqualTo(200);
        assertThat(isAdministrator(ELENA)).isFalse();
    }

    @Test
    void CU19_E28_anAdministratorMayTakeAnotherProfileWithoutLeavingTheirs() throws Exception {
        String both = """
                [{"profileId":"%s","allBranches":true,"branchIds":[]},
                 {"profileId":"%s","allBranches":false,"branchIds":["%s"]}]
                """.formatted(profile("ADMIN"), buyer, CENTRO);

        assertThat(replace(elena, ELENA, version(ELENA), both, "También compra").statusCode())
                .isEqualTo(200);
        assertThat(isAdministrator(ELENA)).isTrue();
    }

    @Test
    void R6_aChangeWaitingForItsTurnIsDecidedWithTheAccessOfThatMoment() throws Exception {
        String beatriz = web.session(BEATRIZ_SUB);
        long seen = version(JORGE);
        // Un hilo para cada una: el pool común del CI tiene un solo hilo (2 núcleos) y Elena, que lo ocupa
        // esperando, dejaba a Beatriz en cola sin enviar su solicitud
        try (ExecutorService people = Executors.newFixedThreadPool(2)) {
            raceForTheTurn(people, beatriz, seen);
        }
    }

    private void raceForTheTurn(ExecutorService people, String beatriz, long seen) throws Exception {
        CountDownLatch holding = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        TransactionTemplate tx = new TransactionTemplate(new DataSourceTransactionManager(dataSource));

        // Elena tiene el turno y, mientras Beatriz espera, le quita el perfil Administrador
        CompletableFuture<Void> elenaChange = CompletableFuture.runAsync(
                () -> tx.executeWithoutResult(status -> {
                    JdbcClient inTx = JdbcClient.create(dataSource);
                    inTx.sql("select pg_advisory_xact_lock(190001)").query().singleRow();
                    holding.countDown();
                    waitFor(release);
                    inTx.sql("""
                    delete from identity.user_profile using identity.profile
                    where profile.id = profile_id and profile.code = 'ADMIN' and user_id = ?
                    """).param(BEATRIZ).update();
                }),
                people);
        holding.await(10, TimeUnit.SECONDS);
        CompletableFuture<HttpResponse<String>> beatrizChange = CompletableFuture.supplyAsync(
                () -> {
                    try {
                        return replace(beatriz, seen, jorgeWithStaffInCentro(), "Lo pidió la gerencia");
                    } catch (Exception failure) {
                        throw new IllegalStateException(failure);
                    }
                },
                people);
        // Que ya pasó la revisión de permisos y espera el candado: con una pausa fija, en una máquina lenta
        // podía llegar tarde y la rechazaba la revisión de la entrada, sin probar la que viene después del turno
        await().atMost(Duration.ofSeconds(10)).until(this::someoneWaitsForTheAccessLock);
        assertThat(beatrizChange).isNotDone();
        release.countDown();
        elenaChange.get(10, TimeUnit.SECONDS);

        HttpResponse<String> response = beatrizChange.get(10, TimeUnit.SECONDS);
        assertThat(response.statusCode()).isEqualTo(403);
        assertThat(response.body()).contains("\"code\":\"ADMINISTRATOR_ONLY\"");
        assertThat(rowsOfJorge()).containsExactlyInAnyOrder("COMPRADOR|Miraflores", "COMPRADOR|San Isidro");
    }

    private boolean someoneWaitsForTheAccessLock() {
        return JdbcClient.create(dataSource).sql("""
                        select count(*) from pg_locks
                        where locktype = 'advisory' and classid = 0 and objid = 190001 and not granted
                        """).query(Long.class).single() > 0;
    }

    private static void waitFor(CountDownLatch latch) {
        try {
            latch.await(10, TimeUnit.SECONDS);
        } catch (InterruptedException stop) {
            Thread.currentThread().interrupt();
        }
    }

    private boolean isAdministrator(UUID user) {
        return db.sql("select exists (select 1 from identity.user_profile where user_id = ? and profile_id = ?)")
                .param(user)
                .param(profile("ADMIN"))
                .query(Boolean.class)
                .single();
    }

    private HttpResponse<String> replace(String cookie, long version, String assignments, String reason)
            throws Exception {
        return replace(cookie, JORGE, version, assignments, reason);
    }

    private HttpResponse<String> replace(String cookie, UUID user, long version, String assignments, String reason)
            throws Exception {
        return web.send(
                "PUT",
                cookie,
                "/api/users/" + user + "/profiles",
                "{\"assignments\":" + assignments + ",\"reason\":\"" + reason + "\"}",
                "If-Match",
                "\"" + version + "\"");
    }

    private String jorgeWithStaffInCentro() {
        return """
                [{"profileId":"%s","allBranches":false,"branchIds":["%s","%s"]},
                 {"profileId":"%s","allBranches":false,"branchIds":["%s"]}]
                """.formatted(buyer, MIRAFLORES, SAN_ISIDRO, staff, CENTRO);
    }

    private List<String> rowsOfJorge() {
        return db.sql("""
                        select p.code || '|' || b.name from identity.user_profile up
                        join identity.profile p on p.id = up.profile_id
                        join identity.branch b on b.id = up.branch_id
                        where up.user_id = ?
                        """).param(JORGE).query(String.class).list();
    }

    private long version(UUID user) {
        return db.sql("select version from identity.app_user where id = ?")
                .param(user)
                .query(Long.class)
                .single();
    }

    private UUID profile(String code) {
        return db.sql("select id from identity.profile where code = ?")
                .param(code)
                .query(UUID.class)
                .single();
    }
}
