package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.port.out.AccountProvider;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;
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
 * Dos cambios de accesos que llegan juntos: ninguno se pierde ni deja la tienda sin Administradora (T064, CU19_E31,
 * FR-027, FR-030, research R6).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class ConcurrentAccessChangesIT {

    private static final UUID ELENA = H1Data.id("010");
    private static final UUID BEATRIZ = H1Data.id("011");
    private static final UUID STORE_MANAGER = H1Data.id("303");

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
    private String beatriz;

    @BeforeEach
    void load() {
        web = new AdminWeb(port, sessions);
        AuditData.clear(dataSource);
        CatalogData.load(dataSource);
        elena = web.session(H1Data.id("210"));
        beatriz = web.session(H1Data.id("211"));
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        CatalogData.clear(dataSource);
    }

    @Test
    void CU19_E28_twoAdministratorsWhoLeaveTheProfileAtOnceBothKeepIt() throws Exception {
        List<HttpResponse<String>> responses =
                together(() -> removeAdministrator(elena, ELENA), () -> removeAdministrator(beatriz, BEATRIZ));

        assertThat(responses).allSatisfy(response -> {
            assertThat(response.statusCode()).isEqualTo(403);
            assertThat(response.body()).contains("\"code\":\"OWN_ACCOUNT\"");
        });
        assertThat(administrators()).containsExactly("Beatriz Luna", "Elena Paredes");
    }

    @Test
    void CU19_E27_twoAdministratorsWhoRemoveEachOtherAtOnceLeaveOne() throws Exception {
        List<HttpResponse<String>> responses =
                together(() -> removeAdministrator(elena, BEATRIZ), () -> removeAdministrator(beatriz, ELENA));

        assertThat(responses).extracting(HttpResponse::statusCode).containsExactlyInAnyOrder(200, 403);
        assertThat(responses)
                .filteredOn(response -> response.statusCode() == 403)
                .singleElement()
                .satisfies(late -> assertThat(late.body()).contains("\"code\":\"ADMINISTRATOR_ONLY\""));
        assertThat(administrators()).hasSize(1);
    }

    @Test
    void CU19_E27_twoAdministratorsWhoDeactivateEachOtherAtOnceLeaveOne() throws Exception {
        List<HttpResponse<String>> responses =
                together(() -> deactivate(elena, BEATRIZ), () -> deactivate(beatriz, ELENA));

        assertThat(responses).extracting(HttpResponse::statusCode).containsExactlyInAnyOrder(200, 403);
        assertThat(administrators()).hasSize(1);
    }

    @Test
    void CU19_E31_theSecondOfTwoSavesOfTheSameProfileChangesNothingAndSaysWhoWasFirst() throws Exception {
        List<HttpResponse<String>> responses =
                together(() -> rename(elena, "Jefe de Elena"), () -> rename(beatriz, "Jefe de Beatriz"));

        assertThat(responses).extracting(HttpResponse::statusCode).containsExactlyInAnyOrder(200, 409);
        boolean elenaFirst = responses.getFirst().statusCode() == 200;
        JsonNode late =
                JsonMapper.shared().readTree(responses.get(elenaFirst ? 1 : 0).body());
        assertThat(late.at("/code").asString()).isEqualTo("PROFILE_VERSION_CONFLICT");
        assertThat(late.at("/changedBy").asString()).isEqualTo(elenaFirst ? "Elena Paredes" : "Beatriz Luna");
        assertThat(late.at("/changedAt").asString()).isNotBlank();
        assertThat(db.sql("select name || '|' || version from identity.profile where id = ?")
                        .param(STORE_MANAGER)
                        .query(String.class)
                        .single())
                .isEqualTo(elenaFirst ? "Jefe de Elena|1" : "Jefe de Beatriz|1");
    }

    /** Las dos pasan la revisión de entrada y esperan el mismo turno antes de que cualquiera guarde. */
    private List<HttpResponse<String>> together(
            Callable<HttpResponse<String>> first, Callable<HttpResponse<String>> second) throws Exception {
        List<CompletableFuture<HttpResponse<String>>> sent = new TransactionTemplate(
                        new DataSourceTransactionManager(dataSource))
                .execute(status -> {
                    JdbcClient.create(dataSource)
                            .sql("select pg_advisory_xact_lock(190001)")
                            .query()
                            .singleRow();
                    List<CompletableFuture<HttpResponse<String>>> both =
                            Stream.of(first, second).map(this::send).toList();
                    await().atMost(Duration.ofSeconds(10)).until(() -> waitingForTheTurn() == 2);
                    return both;
                });
        return List.of(sent.get(0).get(10, TimeUnit.SECONDS), sent.get(1).get(10, TimeUnit.SECONDS));
    }

    private CompletableFuture<HttpResponse<String>> send(Callable<HttpResponse<String>> request) {
        CompletableFuture<HttpResponse<String>> response = new CompletableFuture<>();
        Thread.startVirtualThread(() -> {
            try {
                response.complete(request.call());
            } catch (Exception failed) {
                response.completeExceptionally(failed);
            }
        });
        return response;
    }

    private long waitingForTheTurn() {
        return CompletableFuture.supplyAsync(() ->
                        JdbcClient.create(dataSource).sql("""
                        select count(*) from pg_locks
                        where locktype = 'advisory' and classid = 0 and objid = 190001 and not granted
                        """).query(Long.class).single())
                .join();
    }

    private HttpResponse<String> removeAdministrator(String cookie, UUID person) throws Exception {
        return web.send(
                "PUT",
                cookie,
                "/api/users/" + person + "/profiles",
                "{\"assignments\":[],\"reason\":\"Cambio de puesto\"}",
                "If-Match",
                "\"0\"");
    }

    private HttpResponse<String> deactivate(String cookie, UUID person) throws Exception {
        return web.send(
                "POST",
                cookie,
                "/api/users/" + person + "/deactivate",
                "{\"reason\":\"Dejó la empresa\"}",
                "If-Match",
                "\"0\"");
    }

    private HttpResponse<String> rename(String cookie, String name) throws Exception {
        return web.send(
                "PUT",
                cookie,
                "/api/profiles/" + STORE_MANAGER,
                "{\"name\":\"" + name + "\",\"permissions\":[],\"limits\":{},\"reason\":\"Orden\"}",
                "If-Match",
                "\"0\"");
    }

    private List<String> administrators() {
        return db.sql("""
                        select u.display_name from identity.user_profile up
                        join identity.profile p on p.id = up.profile_id and p.code = 'ADMIN'
                        join identity.app_user u on u.id = up.user_id and u.status = 'ACTIVO'
                        order by 1
                        """).query(String.class).list();
    }
}
