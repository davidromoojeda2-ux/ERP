package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.application.port.out.AccountProvider;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;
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
 * Perfiles de punta a punta: los iniciales, copiar, resumen, motivo, efecto en la solicitud siguiente, apagar y
 * encender (T055, specs/007 US2), y lo que se conserva sin contratar (specs/008, RF-LIC-01-E12 y E15).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class ProfilesIT {

    private static final UUID STORE_MANAGER = H1Data.id("303");
    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final UUID BEATRIZ_SUB = H1Data.id("211");
    private static final UUID ANA_SUB = H1Data.id("214");
    private static final UUID HUGO_SUB = H1Data.id("215");
    private static final UUID MARCO_SUB = H1Data.id("218");
    private static final String NO_LIMITS = "{}";
    private static final List<String> HELD = List.of("stock:view", "sale:view", "customer:view", "customer:delete");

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

    @BeforeEach
    void load() {
        web = new AdminWeb(port, sessions);
        AuditData.clear(dataSource);
        CatalogData.load(dataSource);
        HELD.forEach(permission -> grant(STORE_MANAGER, permission));
        elena = web.session(ELENA_SUB);
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        CatalogData.clear(dataSource);
    }

    @Test
    void CU19_E8_theTwelveInitialProfilesSayTheirModulesPeopleAndState() throws Exception {
        List<JsonNode> initial = json(web.get(elena, "/api/profiles"))
                .valueStream()
                .filter(row -> row.at("/initial").asBoolean())
                .toList();

        assertThat(initial).hasSize(12).allMatch(row -> row.at("/active").asBoolean());
        assertThat(initial)
                .filteredOn(row -> row.at("/name").asString().equals("Supervisor"))
                .singleElement()
                .satisfies(row -> {
                    assertThat(row.at("/modules").findValuesAsString("name"))
                            .containsExactly("Inventario", "Ventas", "Clientes");
                    assertThat(row.at("/userCount").asInt()).isEqualTo(1);
                });
    }

    @Test
    void CU19_E9_aCopyHasTheSameActionsAndLimitsAndChangesOnItsOwn() throws Exception {
        UUID cashier = initial("CAJERO");
        JsonNode original = detail(cashier);

        HttpResponse<String> created = create("Cajero de campaña", cashier);

        assertThat(created.statusCode()).isEqualTo(201);
        assertThat(created.headers().firstValue("etag")).hasValue("\"0\"");
        JsonNode copy = json(created);
        assertThat(copy.at("/permissions")).isNotEmpty().isEqualTo(original.at("/permissions"));
        assertThat(copy.at("/limits")).isEqualTo(original.at("/limits"));
        assertThat(copy.at("/users")).isEmpty();
        assertThat(copy.at("/initial").asBoolean()).isFalse();

        UUID copyId = UUID.fromString(copy.at("/id").asString());
        assertThat(update(copyId, 0, "Cajero de campaña", List.of("sale:view"), NO_LIMITS, "Solo mira")
                        .statusCode())
                .isEqualTo(200);
        assertThat(detail(cashier).at("/permissions")).isEqualTo(original.at("/permissions"));
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(audited("profile.created"))
                        .singleElement()
                        .satisfies(entry -> assertThat(entry)
                                .contains("Elena Paredes", "Copiado de", "Cajero", "Ventas: Ver", "Descuento", "5 %")));
    }

    @Test
    void CU19_E10_theSameNameWithOtherCaseIsNotCreatedNorSaved() throws Exception {
        HttpResponse<String> repeated = create("jefe de TIENDA", null);
        assertThat(repeated.statusCode()).isEqualTo(409);
        assertThat(repeated.body()).contains("\"code\":\"PROFILE_NAME_EXISTS\"");

        HttpResponse<String> renamed = update(STORE_MANAGER, 0, "SUPERVISÓR", HELD, NO_LIMITS, "Otro nombre");
        assertThat(renamed.statusCode()).isEqualTo(409);
        assertThat(renamed.body()).contains("\"code\":\"PROFILE_NAME_EXISTS\"");

        HttpResponse<String> unknownSource = create("Otro", UUID.randomUUID());
        assertThat(unknownSource.statusCode()).isEqualTo(422);
        assertThat(unknownSource.body()).contains("\"field\":\"copyFromId\"");
        assertThat(db.sql("select count(*) from identity.profile")
                        .query(Integer.class)
                        .single())
                .isEqualTo(13);
    }

    @Test
    void FR_007_aProfileMayStartEmpty() throws Exception {
        JsonNode created = json(create("  Practicante ", null));

        assertThat(created.at("/name").asString()).isEqualTo("Practicante");
        assertThat(created.at("/permissions")).isEmpty();
        assertThat(created.at("/limits/discountPct").asInt()).isZero();
        assertThat(created.at("/lastChange/byName").asString()).isEqualTo("Elena Paredes");
    }

    @Test
    void CU19_E13_theSummarySaysWhatChangesAndWhoUsesTheProfileWithoutSaving() throws Exception {
        List<String> before = stored(STORE_MANAGER);

        JsonNode preview = json(preview(
                STORE_MANAGER,
                List.of("stock:view", "sale:view", "customer:view", "purchase:view"),
                limits(20, 3000, 3000)));

        assertThat(texts(preview.at("/gained"))).containsExactly("purchase:view");
        assertThat(texts(preview.at("/lost"))).containsExactly("customer:delete");
        assertThat(preview.at("/limits")).singleElement().satisfies(limit -> {
            assertThat(limit.at("/limit").asString()).isEqualTo("discountPct");
            assertThat(limit.at("/before").asInt()).isEqualTo(15);
            assertThat(limit.at("/after").asInt()).isEqualTo(20);
        });
        assertThat(preview.at("/modules").findValuesAsString("name"))
                .containsExactly("Inventario", "Compras", "Ventas", "Clientes");
        assertThat(preview.at("/affectedUsers").findValuesAsString("name"))
                .containsExactly("Hugo Salas", "Patricia León");
        assertThat(preview.at("/usersNeedingCode")).isEmpty();
        assertThat(stored(STORE_MANAGER)).isEqualTo(before);
    }

    @Test
    void CU19_E14_withoutAReasonNothingIsSavedAndWithItTheNextRequestAlreadyChanges() throws Exception {
        String hugo = web.session(HUGO_SUB);
        assertThat(web.get(hugo, "/api/me/authorization").body()).doesNotContain("\"code\":\"purchasing\"");
        List<String> more = plus("purchase:view");
        List<String> before = stored(STORE_MANAGER);

        HttpResponse<String> noReason = update(STORE_MANAGER, 0, "Jefe de tienda", more, limits(20, 3000, 3000), "  ");
        assertThat(noReason.statusCode()).isEqualTo(422);
        assertThat(noReason.body()).contains("\"field\":\"reason\"");
        assertThat(stored(STORE_MANAGER)).isEqualTo(before);

        HttpResponse<String> saved =
                update(STORE_MANAGER, 0, "Jefe de tienda", more, limits(20, 3000, 3000), "Campaña escolar");

        assertThat(saved.statusCode()).isEqualTo(200);
        assertThat(saved.headers().firstValue("etag")).hasValue("\"1\"");
        assertThat(web.get(hugo, "/api/me/authorization").body())
                .contains("\"code\":\"purchasing\"", "\"discountPct\":20");
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(audited("profile.updated"))
                        .singleElement()
                        .satisfies(entry -> assertThat(entry)
                                .contains("Elena Paredes", "Campaña escolar", "Compras: Ver", "15 %", "20 %")
                                .doesNotContain("Anulación")));
    }

    @Test
    void CU19_E17_turningOffTakesTheAccessAwayAndTurningOnGivesItBack() throws Exception {
        String hugo = web.session(HUGO_SUB);
        assertThat(detail(STORE_MANAGER).at("/users").findValuesAsString("name"))
                .containsExactly("Hugo Salas", "Patricia León");

        assertThat(deactivate(STORE_MANAGER, 0, " ").statusCode()).isEqualTo(422);
        assertThat(web.get(hugo, "/api/me/authorization").body()).contains("\"code\":\"sales\"");

        HttpResponse<String> off = deactivate(STORE_MANAGER, 0, "Cierre de campaña");
        assertThat(off.statusCode()).isEqualTo(200);
        assertThat(json(off).at("/active").asBoolean()).isFalse();
        assertThat(web.get(hugo, "/api/me/authorization").body()).doesNotContain("\"code\":\"sales\"");
        assertThat(json(off).at("/users")).hasSize(2);

        HttpResponse<String> on = activate(STORE_MANAGER, 1);
        assertThat(on.statusCode()).isEqualTo(200);
        assertThat(web.get(hugo, "/api/me/authorization").body()).contains("\"code\":\"sales\"");
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() -> {
            assertThat(audited("profile.deactivated"))
                    .singleElement()
                    .asString()
                    .contains("Cierre de campaña");
            assertThat(audited("profile.activated")).hasSize(1);
        });
    }

    @Test
    void CU19_E37_aSensitiveActionSaysWhoWillNeedACode() throws Exception {
        JsonNode preview = json(preview(STORE_MANAGER, plus("finance:view"), limits(15, 3000, 3000)));

        assertThat(preview.at("/usersNeedingCode").findValuesAsString("name"))
                .containsExactly("Hugo Salas", "Patricia León");

        db.sql("update identity.app_user set phone_connected_at = now() where username = 'hsalas'")
                .update();
        db.sql("update identity.app_user set status = 'INACTIVO' where username = 'pleon'")
                .update();
        JsonNode later = json(preview(STORE_MANAGER, plus("finance:view"), limits(15, 3000, 3000)));
        assertThat(later.at("/usersNeedingCode")).isEmpty();
        assertThat(later.at("/affectedUsers").findValuesAsString("name")).containsExactly("Hugo Salas");
    }

    @Test
    void CU19_E29_theAdministratorProfileIsProtected() throws Exception {
        UUID administrator = initial("ADMIN");
        JsonNode detail = detail(administrator);
        List<String> withoutEditing = texts(detail.at("/permissions")).stream()
                .filter(permission -> !permission.equals("profile:edit"))
                .toList();
        long version = version(administrator);

        HttpResponse<String> edited =
                update(administrator, version, "Administrador", withoutEditing, NO_LIMITS, "Menos acciones");
        HttpResponse<String> off = deactivate(administrator, version, "Ya no se usa");

        assertThat(List.of(edited, off)).allSatisfy(response -> {
            assertThat(response.statusCode()).isEqualTo(409);
            assertThat(response.body()).contains("\"code\":\"ADMINISTRATOR_PROFILE_PROTECTED\"");
        });
        assertThat(detail(administrator)).isEqualTo(detail);
        HttpResponse<String> preview = preview(administrator, withoutEditing, NO_LIMITS);
        assertThat(preview.statusCode()).isEqualTo(422);
        assertThat(preview.body())
                .contains("\"field\":\"permissions\"", "\"code\":\"ADMINISTRATOR_PROFILE_PROTECTED\"");
    }

    @Test
    void FR_030_whoSavesLateSeesWhoChangedItAndWhen() throws Exception {
        String beatriz = web.session(BEATRIZ_SUB);
        assertThat(update(beatriz, STORE_MANAGER, 0, "Jefe de tienda", plus("purchase:view"), NO_LIMITS, "Ayuda")
                        .statusCode())
                .isEqualTo(200);

        List<HttpResponse<String>> late = List.of(
                update(STORE_MANAGER, 0, "Jefe de tienda", HELD, NO_LIMITS, "Orden"),
                deactivate(STORE_MANAGER, 0, "Orden"));

        assertThat(late).allSatisfy(response -> {
            assertThat(response.statusCode()).isEqualTo(409);
            assertThat(response.body())
                    .contains("\"code\":\"PROFILE_VERSION_CONFLICT\"", "\"changedBy\":\"Beatriz Luna\"", "changedAt");
        });
    }

    @Test
    void R6_sendingAgainWhatIsAlreadySavedChangesNothing() throws Exception {
        List<String> more = plus("purchase:view");
        update(STORE_MANAGER, 0, "Jefe de tienda", more, limits(15, 3000, 3000), "Ayuda");
        List<String> saved = stored(STORE_MANAGER);

        HttpResponse<String> retry = update(STORE_MANAGER, 0, "Jefe de tienda", more, limits(15, 3000, 3000), "Ayuda");
        assertThat(retry.statusCode()).isEqualTo(200);
        assertThat(retry.headers().firstValue("etag")).hasValue("\"1\"");
        assertThat(stored(STORE_MANAGER)).isEqualTo(saved);

        deactivate(STORE_MANAGER, 1, "Cierre");
        assertThat(deactivate(STORE_MANAGER, 1, "Cierre").headers().firstValue("etag"))
                .hasValue("\"2\"");
        activate(STORE_MANAGER, 2);
        assertThat(activate(STORE_MANAGER, 2).headers().firstValue("etag")).hasValue("\"3\"");
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(audited("profile.activated")).hasSize(1));
        assertThat(audited("profile.updated")).as("un reintento no se registra").hasSize(1);
        assertThat(audited("profile.deactivated")).hasSize(1);
        assertThat(db.sql("select count(*) from audit.audit_entry where outcome = 'DENIED'")
                        .query(Integer.class)
                        .single())
                .isZero();
    }

    @Test
    void CU19_E32_onlyTheAdministratorChangesProfilesForNow() throws Exception {
        AccessData.connectPhone(dataSource, ANA_SUB);
        UUID supervisor = initial("SUPERVISOR");
        List.of("profile:view", "profile:create", "profile:edit", "profile:deactivate")
                .forEach(permission -> grant(supervisor, permission));
        List<String> before = stored(STORE_MANAGER);
        String ana = web.session(ANA_SUB);
        String marco = web.session(MARCO_SUB);

        HttpResponse<String> gate = update(ana, STORE_MANAGER, 0, "Jefe de tienda", HELD, NO_LIMITS, "Orden");
        assertThat(gate.statusCode()).isEqualTo(403);
        assertThat(gate.body()).contains("\"code\":\"ADMINISTRATOR_ONLY\"");
        String body = "{\"permissions\":[],\"limits\":{}}";
        assertThat(List.of(
                        web.send("POST", ana, "/api/profiles", "{\"name\":\"Otro\"}"),
                        web.send("POST", ana, path(STORE_MANAGER) + "/preview", body),
                        web.send("POST", ana, path(STORE_MANAGER) + "/deactivate", reason("x"), "If-Match", "\"0\""),
                        web.send("POST", ana, path(STORE_MANAGER) + "/activate", "", "If-Match", "\"0\""),
                        update(marco, STORE_MANAGER, 0, "Jefe de tienda", HELD, NO_LIMITS, "Orden"),
                        web.get(marco, path(STORE_MANAGER)),
                        web.get(marco, "/api/permission-catalog")))
                .allSatisfy(response -> assertThat(response.statusCode()).isEqualTo(403));
        assertThat(stored(STORE_MANAGER)).isEqualTo(before);
    }

    @Test
    void CU19_FR_037_withoutPermissionAnInvalidRequestIsForbiddenAndRecorded() throws Exception {
        String marco = web.session(MARCO_SUB);
        AuditData.clear(dataSource);

        List<HttpResponse<String>> responses = List.of(
                web.send("POST", marco, "/api/profiles", "{}"),
                web.send("PUT", marco, path(STORE_MANAGER), "{}"),
                web.send("POST", marco, "/api/profiles/no-es-un-id/deactivate", "{"),
                web.send("POST", marco, "/api/users", "{}"),
                web.send("PUT", marco, "/api/users/no-es-un-id", "{}"));

        assertThat(responses).allSatisfy(response -> {
            assertThat(response.statusCode()).isEqualTo(403);
            assertThat(response.body()).contains("\"code\":\"FORBIDDEN\"").doesNotContain("errors");
        });
        assertThat(db.sql("select action from audit.audit_entry where outcome = 'DENIED' order by seq")
                        .query(String.class)
                        .list())
                .containsExactly("profile:create", "profile:edit", "profile:deactivate", "user:create", "user:edit");
        assertThat(web.send("POST", elena, "/api/profiles", "{}").statusCode()).isEqualTo(422);
    }

    @Test
    void CU19_E5_whoIsNotAdministratorSeesOnlyThePeopleOfTheirBranches() throws Exception {
        AccessData.connectPhone(dataSource, ANA_SUB);
        grant(initial("SUPERVISOR"), "profile:view");
        String ana = web.session(ANA_SUB);

        JsonNode storeManager = json(web.get(ana, path(STORE_MANAGER)));
        assertThat(storeManager.at("/users")).isEmpty();
        assertThat(storeManager.at("/grantablePermissions")).isEmpty();
        assertThat(storeManager.at("/blockedActions").findValuesAsString("action"))
                .containsExactly("EDIT", "DEACTIVATE", "DUPLICATE", "ASSIGN");
        assertThat(json(web.get(ana, path(initial("COMPRADOR")))).at("/users").findValuesAsString("name"))
                .containsExactly("Jorge Ramos");
    }

    @Test
    void R7_theAdministratorMayGiveEverythingExceptWhatIsOnlyTheirs() throws Exception {
        JsonNode storeManager = detail(STORE_MANAGER);
        assertThat(texts(storeManager.at("/grantablePermissions")))
                .contains("purchase:approve", "profile:edit")
                .doesNotContain("profile:delegate");
        assertThat(storeManager.at("/grantableLimits/poApprovalAmount").asInt()).isEqualTo(999_999);
        assertThat(storeManager.at("/grantableLimits/discountPct").asInt()).isEqualTo(100);
        assertThat(storeManager.at("/blockedActions")).isEmpty();

        assertThat(texts(detail(initial("ADMIN")).at("/grantablePermissions")))
                .as("no puede perder lo de Usuarios y Perfiles")
                .contains("purchase:approve")
                .doesNotContain("profile:edit", "user:view", "profile:delegate");
    }

    /** Research R4: sin Usuarios en el menú no tendría cómo llegar a las personas a quienes les da el perfil. */
    @Test
    void CU19_E8_whoGivesProfilesAlsoSeesUsersInTheMenuEverywhere() throws Exception {
        AccessData.connectPhone(dataSource, HUGO_SUB);
        List<String> assigns = List.of("profile:view", "profile:assign");
        List<String> menu = List.of("Usuarios", "Perfiles y permisos");

        assertThat(json(preview(STORE_MANAGER, assigns, NO_LIMITS))
                        .at("/modules")
                        .findValuesAsString("name"))
                .containsExactlyElementsOf(menu);
        assertThat(update(STORE_MANAGER, 0, "Jefe de tienda", assigns, NO_LIMITS, "Da perfiles")
                        .statusCode())
                .isEqualTo(200);

        assertThat(json(web.get(elena, "/api/profiles"))
                        .valueStream()
                        .filter(row -> row.at("/id").asString().equals(STORE_MANAGER.toString()))
                        .findFirst()
                        .orElseThrow()
                        .at("/modules")
                        .findValuesAsString("name"))
                .containsExactlyElementsOf(menu);
        assertThat(json(web.get(web.session(HUGO_SUB), "/api/me/authorization"))
                        .at("/modules")
                        .findValuesAsString("name"))
                .containsExactlyElementsOf(menu);
    }

    /** Elena pasa la revisión de entrada y, mientras espera su turno, deja de ser Administradora. */
    @Test
    void R6_whoLosesTheAccessWhileWaitingForTheTurnSavesNothing() throws Exception {
        List<String> before = stored(STORE_MANAGER);
        CompletableFuture<HttpResponse<String>> saving = new CompletableFuture<>();

        new TransactionTemplate(new DataSourceTransactionManager(dataSource)).executeWithoutResult(status -> {
            JdbcClient turn = JdbcClient.create(dataSource);
            turn.sql("select pg_advisory_xact_lock(190001)").query().singleRow();
            Thread.startVirtualThread(() -> {
                try {
                    saving.complete(
                            update(STORE_MANAGER, 0, "Jefe de tienda", plus("purchase:view"), NO_LIMITS, "Ayuda"));
                } catch (Exception failed) {
                    saving.completeExceptionally(failed);
                }
            });
            await().atMost(Duration.ofSeconds(10)).until(this::someoneWaitsForTheTurn);
            turn.sql("""
                            delete from identity.user_profile using identity.profile, identity.app_user
                            where profile.id = profile_id and profile.code = 'ADMIN'
                              and app_user.id = user_id and app_user.display_name = 'Elena Paredes'
                            """).update();
        });

        HttpResponse<String> response = saving.get(10, TimeUnit.SECONDS);
        assertThat(response.statusCode()).isEqualTo(403);
        assertThat(response.body()).contains("\"code\":\"ADMINISTRATOR_ONLY\"");
        assertThat(stored(STORE_MANAGER)).isEqualTo(before);
    }

    private boolean someoneWaitsForTheTurn() {
        return CompletableFuture.supplyAsync(() -> JdbcClient.create(dataSource)
                                .sql("""
                                select count(*) from pg_locks
                                where locktype = 'advisory' and classid = 0 and objid = 190001 and not granted
                                """)
                                .query(Long.class)
                                .single())
                        .join()
                > 0;
    }

    /** Cada una usa una sola conexión a la base: ninguna espera a otra. */
    @Test
    void CU19_E13_manyPreviewsAtOnceDoNotBlockEachOther() {
        List<CompletableFuture<Integer>> previews = Stream.generate(() -> CompletableFuture.supplyAsync(
                        () -> {
                            try {
                                return preview(STORE_MANAGER, HELD, NO_LIMITS).statusCode();
                            } catch (Exception failed) {
                                throw new IllegalStateException(failed);
                            }
                        },
                        Thread::startVirtualThread))
                .limit(60)
                .toList();

        assertThat(previews)
                .allSatisfy(
                        preview -> assertThat(preview.get(20, TimeUnit.SECONDS)).isEqualTo(200));
    }

    /** Un límite que no se ve en el perfil tampoco rige. */
    @Test
    void RFLIC01_E14_theLimitsInForceAreTheOnesTheProfileShows() throws Exception {
        db.sql("update identity.app_module set limits = array_remove(limits, 'DISCOUNT_PCT')")
                .update();

        assertThat(detail(STORE_MANAGER).at("/limits/discountPct").asInt()).isZero();
        assertThat(db.sql("select limit_type from identity.v_profile_limit where profile_id = ?")
                        .param(STORE_MANAGER)
                        .query(String.class)
                        .list())
                .contains("VOID_AMOUNT")
                .doesNotContain("DISCOUNT_PCT");
    }

    @Test
    void RFLIC01_E12_changingAnotherModuleKeepsWhatWasNotContracted() throws Exception {
        UUID buyer = initial("COMPRADOR");
        List<String> purchases = stored(buyer).stream()
                .filter(row -> row.contains("purchase:") || row.contains("PO_APPROVAL_AMOUNT"))
                .toList();
        assertThat(purchases).hasSize(5);
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);
        JsonNode visible = detail(buyer);
        List<String> kept = texts(visible.at("/permissions")).stream()
                .filter(permission -> !permission.equals("product:export"))
                .toList();

        HttpResponse<String> saved = update(
                buyer, version(buyer), "Comprador", kept, visible.at("/limits").toString(), "Sin exportar");
        assertThat(saved.statusCode()).isEqualTo(200);
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC, PackageCode.PURCHASING);

        assertThat(stored(buyer)).containsAll(purchases).noneMatch(row -> row.contains("product:export"));
        assertThat(texts(detail(buyer).at("/permissions"))).contains("purchase:approve");
        assertThat(detail(buyer).at("/limits/poApprovalAmount").asInt()).isEqualTo(5000);
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(audited("profile.updated"))
                        .singleElement()
                        .asString()
                        .contains("Catálogo: Exportar")
                        .doesNotContain("Compras"));
    }

    @Test
    void RFLIC01_E15_addingWhatIsNotContractedIsRejectedLikeWhatDoesNotExist() throws Exception {
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);
        List<String> before = stored(STORE_MANAGER);

        HttpResponse<String> hidden =
                update(STORE_MANAGER, 0, "Jefe de tienda", plus("purchase:view"), NO_LIMITS, "Compras");
        HttpResponse<String> invented =
                update(STORE_MANAGER, 0, "Jefe de tienda", plus("invented:view"), NO_LIMITS, "Compras");
        HttpResponse<String> limit =
                update(STORE_MANAGER, 0, "Jefe de tienda", HELD, "{\"poApprovalAmount\":500}", "Compras");
        HttpResponse<String> preview = preview(STORE_MANAGER, plus("purchase:view"), NO_LIMITS);

        assertThat(hidden.statusCode()).isEqualTo(422);
        assertThat(json(hidden).at("/errors")).isEqualTo(json(invented).at("/errors"));
        assertThat(hidden.body()).contains("\"field\":\"permissions\"").doesNotContain("Compras", "purchase");
        assertThat(limit.statusCode()).isEqualTo(422);
        assertThat(limit.body()).contains("\"field\":\"limits.poApprovalAmount\"");
        assertThat(preview.statusCode()).isEqualTo(422);
        assertThat(stored(STORE_MANAGER)).isEqualTo(before);
    }

    @Test
    void RFLIC01_E12_aCopyDoesNotBringWhatIsNotContracted() throws Exception {
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);

        UUID copy = UUID.fromString(json(create("Comprador de campaña", initial("COMPRADOR")))
                .at("/id")
                .asString());

        assertThat(stored(copy))
                .isNotEmpty()
                .noneMatch(row -> row.contains("purchase:") || row.contains("PO_APPROVAL_AMOUNT"));
    }

    private void grant(UUID profile, String permission) {
        db.sql("insert into identity.profile_permission values (?, ?) on conflict do nothing")
                .param(profile)
                .param(permission)
                .update();
    }

    private JsonNode detail(UUID profile) throws Exception {
        HttpResponse<String> response = web.get(elena, path(profile));
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return json(response);
    }

    private HttpResponse<String> create(String name, UUID copyFrom) throws Exception {
        String source = copyFrom == null ? "" : ",\"copyFromId\":\"" + copyFrom + "\"";
        return web.send("POST", elena, "/api/profiles", "{\"name\":\"" + name + "\"" + source + "}");
    }

    private HttpResponse<String> update(
            UUID profile, long version, String name, List<String> permissions, String limits, String reason)
            throws Exception {
        return update(elena, profile, version, name, permissions, limits, reason);
    }

    private HttpResponse<String> update(
            String cookie,
            UUID profile,
            long version,
            String name,
            List<String> permissions,
            String limits,
            String reason)
            throws Exception {
        String body = "{\"name\":\"%s\",\"permissions\":%s,\"limits\":%s,\"reason\":\"%s\"}"
                .formatted(name, array(permissions), limits, reason);
        return web.send("PUT", cookie, path(profile), body, "If-Match", "\"" + version + "\"");
    }

    private HttpResponse<String> preview(UUID profile, List<String> permissions, String limits) throws Exception {
        return web.send(
                "POST",
                elena,
                path(profile) + "/preview",
                "{\"permissions\":%s,\"limits\":%s}".formatted(array(permissions), limits));
    }

    private HttpResponse<String> deactivate(UUID profile, long version, String reason) throws Exception {
        return web.send(
                "POST", elena, path(profile) + "/deactivate", reason(reason), "If-Match", "\"" + version + "\"");
    }

    private HttpResponse<String> activate(UUID profile, long version) throws Exception {
        return web.send("POST", elena, path(profile) + "/activate", "", "If-Match", "\"" + version + "\"");
    }

    private static String path(UUID profile) {
        return "/api/profiles/" + profile;
    }

    private static String reason(String reason) {
        return "{\"reason\":\"" + reason + "\"}";
    }

    private static String limits(int discount, int voids, int returns) {
        return "{\"discountPct\":%d,\"voidAmount\":%d,\"returnAmount\":%d}".formatted(discount, voids, returns);
    }

    private static List<String> plus(String permission) {
        return Stream.concat(HELD.stream(), Stream.of(permission)).toList();
    }

    private static String array(List<String> values) {
        return values.stream().map(value -> "\"" + value + "\"").collect(Collectors.joining(",", "[", "]"));
    }

    private static List<String> texts(JsonNode array) {
        return array.valueStream().map(JsonNode::asString).toList();
    }

    private static JsonNode json(HttpResponse<String> response) {
        return JsonMapper.shared().readTree(response.body());
    }

    private UUID initial(String code) {
        return db.sql("select id from identity.profile where code = ?")
                .param(code)
                .query(UUID.class)
                .single();
    }

    private long version(UUID profile) {
        return db.sql("select version from identity.profile where id = ?")
                .param(profile)
                .query(Long.class)
                .single();
    }

    /** Todo lo guardado, también lo que no está contratado. */
    private List<String> stored(UUID profile) {
        return db.sql("""
                        select name || ' ' || status || ' ' || version from identity.profile where id = :id
                        union all
                        select permission_code from identity.profile_permission where profile_id = :id
                        union all
                        select limit_type || ' ' || value from identity.profile_limit where profile_id = :id
                        order by 1
                        """).param("id", profile).query(String.class).list();
    }

    private List<String> audited(String action) {
        return db.sql("""
                        select actor_name || '|' || coalesce(reason, '') || '|' || detail from audit.audit_entry
                        where action = ?
                        """).param(action).query(String.class).list();
    }
}
