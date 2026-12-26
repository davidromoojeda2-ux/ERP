package com.techstore.identity.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.mobileapi.TestTokens;
import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestWebSessions;
import com.techstore.identity.H1Data;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.application.CatalogData;
import com.techstore.identity.application.port.out.ProfileAssignments;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.access.EffectiveAccess;
import com.techstore.identity.domain.access.Grants;
import com.techstore.shared.web.Calls;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Stream;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.session.SessionRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * El servidor decide cada solicitud por permiso y sucursal, en la web y en la app (FR-001, FR-003, FR-004). Los
 * módulos que abre son de ejemplo: todavía no existe ninguno.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class AccessDecisionIT {

    private static final UUID JORGE = H1Data.id("212");
    private static final UUID SILVIA = H1Data.id("217");
    private static final UUID ELENA = H1Data.id("210");
    private static final UUID ROCIO = H1Data.id("219");
    private static final UUID MIRAFLORES = H1Data.id("101");
    private static final UUID SAN_ISIDRO = H1Data.id("102");
    private static final UUID CENTRO = H1Data.id("104");
    private static final String PURCHASE = "01940000-0000-7000-8000-0000000000bb";
    private static final String CSRF = "token-de-prueba";

    enum Channel {
        WEB("/api"),
        APP("/mobile");

        final String prefix;

        Channel(String prefix) {
            this.prefix = prefix;
        }
    }

    /** Solicitudes que se rechazan por su forma, con lo que recibe quien sí tiene el permiso. */
    enum Malformed {
        INCOMPLETE_BODY(PURCHASE, "{}", true, 422, "reason"),
        UNREADABLE_BODY(PURCHASE, "{", true, 400, "BAD_REQUEST"),
        NO_VERSION(PURCHASE, "{\"reason\":\"Llegó tarde\"}", false, 428, "IF_MATCH_REQUIRED"),
        BAD_ID("no-es-un-id", "{\"reason\":\"Llegó tarde\"}", true, 404, "NOT_FOUND"),
        BROKEN_FILES(PURCHASE, "x", true, 415, "UNSUPPORTED_MEDIA_TYPE", "multipart/form-data"),
        BROKEN_FORM(PURCHASE, "reason=%zz", true, 415, "UNSUPPORTED_MEDIA_TYPE", "application/x-www-form-urlencoded");

        final String id;
        final String body;
        final boolean version;
        final int status;
        final String mentions;
        final String contentType;

        Malformed(String id, String body, boolean version, int status, String mentions) {
            this(id, body, version, status, mentions, "application/json");
        }

        Malformed(String id, String body, boolean version, int status, String mentions, String contentType) {
            this.id = id;
            this.body = body;
            this.version = version;
            this.status = status;
            this.mentions = mentions;
            this.contentType = contentType;
        }
    }

    record PurchaseChange(@NotBlank String reason) {}

    /** Casos de uso como los que tendrá cada módulo. */
    interface SampleUseCases {
        @PreAuthorize("hasPermission(null, 'product:delete')")
        void deleteProduct();

        @PreAuthorize("hasPermission(#branchId, 'Branch', 'sale:void')")
        void voidSale(UUID branchId);

        @PreAuthorize("hasPermission(null, 'stock:view')")
        List<UUID> stock(Set<UUID> requested);

        @PreAuthorize("hasPermission(null, 'finance:view')")
        void finance();

        @PreAuthorize("hasPermission(null, 'purchase:approve')")
        void approvePurchase();
    }

    @TestConfiguration
    static class SampleModule {

        @Bean
        AtomicInteger changes() {
            return new AtomicInteger();
        }

        @Bean
        SampleUseCases sampleUseCases(CurrentAuthorization current, AtomicInteger changes) {
            return new SampleUseCases() {
                @Override
                public void deleteProduct() {
                    changes.incrementAndGet();
                }

                @Override
                public void voidSale(UUID branchId) {
                    changes.incrementAndGet();
                }

                @Override
                public List<UUID> stock(Set<UUID> requested) {
                    return current.get().branchesWith("stock:view").stream()
                            .filter(branch -> requested == null || requested.contains(branch))
                            .sorted()
                            .toList();
                }

                @Override
                public void finance() {
                    changes.incrementAndGet();
                }

                @Override
                public void approvePurchase() {
                    changes.incrementAndGet();
                }
            };
        }

        @Bean
        SampleController sampleController(SampleUseCases useCases) {
            return new SampleController(useCases);
        }
    }

    @RestController
    record SampleController(SampleUseCases useCases) {

        @PostMapping({"/api/ejemplo/productos/eliminar", "/mobile/ejemplo/productos/eliminar"})
        @Calls(value = SampleUseCases.class, method = "deleteProduct")
        void delete() {
            useCases.deleteProduct();
        }

        @PostMapping({"/api/ejemplo/ventas/{branchId}/anular", "/mobile/ejemplo/ventas/{branchId}/anular"})
        @Calls(value = SampleUseCases.class, method = "voidSale")
        void voidSale(@PathVariable UUID branchId) {
            useCases.voidSale(branchId);
        }

        @GetMapping({"/api/ejemplo/inventario", "/mobile/ejemplo/inventario"})
        @Calls(value = SampleUseCases.class, method = "stock")
        List<UUID> stock(@RequestParam(required = false) Set<UUID> branchId) {
            return useCases.stock(branchId);
        }

        @PostMapping({"/api/ejemplo/finanzas", "/mobile/ejemplo/finanzas"})
        @Calls(value = SampleUseCases.class, method = "finance")
        void finance() {
            useCases.finance();
        }

        @PostMapping({"/api/ejemplo/compras", "/mobile/ejemplo/compras"})
        @Calls(value = SampleUseCases.class, method = "approvePurchase")
        void approvePurchase() {
            useCases.approvePurchase();
        }

        @PutMapping({"/api/ejemplo/compras/{purchaseId}", "/mobile/ejemplo/compras/{purchaseId}"})
        @Calls(value = SampleUseCases.class, method = "approvePurchase")
        void changePurchase(
                @PathVariable UUID purchaseId,
                @RequestHeader(HttpHeaders.IF_MATCH) String ifMatch,
                @Valid @RequestBody PurchaseChange body) {
            useCases.approvePurchase();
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

    @Autowired
    AtomicInteger changes;

    private HttpProbe probe;

    @BeforeEach
    void load() {
        probe = new HttpProbe(port);
        changes.set(0);
        CatalogData.load(dataSource);
    }

    @AfterEach
    void clear() {
        db.sql("update identity.branch set status = 'ACTIVO' where id = ?")
                .param(SAN_ISIDRO)
                .update();
        CatalogData.clear(dataSource);
    }

    private String[] login(Channel channel, UUID sub) {
        return channel == Channel.WEB
                ? new String[] {
                    "Cookie",
                    TestWebSessions.open(sessions, sub, Duration.ZERO) + "; XSRF-TOKEN=" + CSRF,
                    "X-XSRF-TOKEN",
                    CSRF
                }
                : new String[] {"Authorization", "Bearer " + new TestTokens(issuer).valid(sub)};
    }

    private HttpResponse<String> post(Channel channel, String path, String[] login) throws Exception {
        return probe.send("POST", channel.prefix + path, "", login);
    }

    private HttpResponse<String> put(Channel channel, Malformed request, UUID sub) throws Exception {
        List<String> headers = new ArrayList<>(List.of(login(channel, sub)));
        headers.addAll(List.of("Content-Type", request.contentType));
        if (request.version) {
            headers.addAll(List.of("If-Match", "\"1\""));
        }
        return probe.send(
                "PUT", channel.prefix + "/ejemplo/compras/" + request.id, request.body, headers.toArray(String[]::new));
    }

    private List<String> attempts() {
        return db.sql("select action || ' ' || outcome from audit.audit_entry order by seq")
                .query(String.class)
                .list();
    }

    static Stream<Arguments> malformedByChannel() {
        return Arrays.stream(Channel.values())
                .flatMap(channel -> Arrays.stream(Malformed.values()).map(request -> Arguments.of(channel, request)));
    }

    private static void assertForbidden(HttpResponse<String> response) {
        assertThat(response.statusCode()).isEqualTo(403);
        assertThat(response.body()).contains("\"code\":\"FORBIDDEN\"");
    }

    /** Da un perfil inicial en una sucursal, como lo hará la pantalla de usuarios. */
    private void assign(String username, String profileKey, UUID branch) {
        db.sql("""
                insert into identity.user_profile (id, user_id, profile_id, branch_id)
                select uuidv7(), app_user.id, profile.id, :branch from identity.app_user, identity.profile
                where username = :username and name_key = :profile
                """)
                .param("branch", branch)
                .param("username", username)
                .param("profile", profileKey)
                .update();
    }

    @ParameterizedTest
    @EnumSource
    void CU19_E2_withoutThePermissionTheRequestIsRejectedAndNothingChanges(Channel channel) throws Exception {
        assertForbidden(post(channel, "/ejemplo/productos/eliminar", login(channel, JORGE)));

        assertThat(changes).hasValue(0);
    }

    @ParameterizedTest
    @EnumSource
    void theAdministratorHasWhatTheirProfileAllows(Channel channel) throws Exception {
        assertThat(post(channel, "/ejemplo/productos/eliminar", login(channel, ELENA))
                        .statusCode())
                .isEqualTo(200);
        assertThat(changes).hasValue(1);

        assertForbidden(post(channel, "/ejemplo/ventas/" + CENTRO + "/anular", login(channel, ELENA)));
        assertThat(changes).as("no opera ventas").hasValue(1);
    }

    @ParameterizedTest
    @EnumSource
    void CU19_E5_aListNeverBringsOtherBranches(Channel channel) throws Exception {
        String[] jorge = login(channel, JORGE);
        String own = "[\"" + MIRAFLORES + "\",\"" + SAN_ISIDRO + "\"]";

        assertThat(probe.get(channel.prefix + "/ejemplo/inventario", jorge).body())
                .isEqualTo(own);
        assertThat(probe.get(channel.prefix + "/ejemplo/inventario?branchId=" + CENTRO, jorge)
                        .body())
                .isEqualTo("[]");
        assertThat(probe.get(channel.prefix + "/ejemplo/inventario?branchId=" + CENTRO + "," + MIRAFLORES, jorge)
                        .body())
                .isEqualTo("[\"" + MIRAFLORES + "\"]");
    }

    @ParameterizedTest
    @EnumSource
    void CU19_E6_aPermissionGivenInOneBranchIsNotValidInAnother(Channel channel) throws Exception {
        assign("rsalinas", "supervisor", MIRAFLORES);
        assign("rsalinas", "cajero", SAN_ISIDRO);
        String[] rocio = login(channel, ROCIO);

        assertForbidden(post(channel, "/ejemplo/ventas/" + SAN_ISIDRO + "/anular", rocio));
        assertThat(changes).hasValue(0);

        assertThat(post(channel, "/ejemplo/ventas/" + MIRAFLORES + "/anular", rocio)
                        .statusCode())
                .isEqualTo(200);
    }

    /** Antes de leer la dirección no se sabe la sucursal: basta tenerlo en alguna, y el puerto decide en cuál. */
    @ParameterizedTest
    @EnumSource
    void CU19_FR_003_aBranchPermissionIsAlsoCheckedBeforeReadingTheAddress(Channel channel) throws Exception {
        String[] rocio = login(channel, ROCIO);
        AuditData.clear(dataSource);

        assertForbidden(post(channel, "/ejemplo/ventas/no-es-un-id/anular", rocio));
        assertThat(attempts()).containsExactly("sale:void DENIED");
        AuditData.clear(dataSource);

        assign("rsalinas", "supervisor", MIRAFLORES);
        assertThat(post(channel, "/ejemplo/ventas/no-es-un-id/anular", rocio).statusCode())
                .isEqualTo(404);
        assertThat(attempts()).isEmpty();
    }

    @ParameterizedTest
    @EnumSource
    void CU19_E4_FR_004_eachChangeRulesFromTheNextRequestWithoutLoggingInAgain(Channel channel) throws Exception {
        String[] rocio = login(channel, ROCIO);
        String stock = channel.prefix + "/ejemplo/inventario";
        assertForbidden(probe.get(stock, rocio));

        assign("rsalinas", "almacenero", CENTRO);
        assertThat(probe.get(stock, rocio).body()).isEqualTo("[\"" + CENTRO + "\"]");

        db.sql("update identity.profile set status = 'INACTIVO' where name_key = 'almacenero'")
                .update();
        assertForbidden(probe.get(stock, rocio));

        db.sql("update identity.profile set status = 'ACTIVO' where name_key = 'almacenero'")
                .update();
        assertThat(probe.get(stock, rocio).statusCode()).isEqualTo(200);
        db.sql("""
                delete from identity.profile_permission using identity.profile
                where profile.id = profile_id and name_key = 'almacenero' and permission_code like 'stock:%'
                """).update();
        assertForbidden(probe.get(stock, rocio));
    }

    @Test
    void aRetiredPermissionStopsWorkingInEveryProfile() throws Exception {
        String[] jorge = login(Channel.WEB, JORGE);
        assertThat(probe.get("/api/ejemplo/inventario", jorge).statusCode()).isEqualTo(200);

        db.sql("update identity.permission set retired_at = now() where code = 'stock:view'")
                .update();

        assertForbidden(probe.get("/api/ejemplo/inventario", jorge));
    }

    @ParameterizedTest
    @EnumSource
    void FR_025_withoutTheCodeASensitiveAccessDoesNotWork(Channel channel) throws Exception {
        assertForbidden(post(channel, "/ejemplo/finanzas", login(channel, SILVIA)));
        assertThat(changes).hasValue(0);
    }

    @ParameterizedTest
    @EnumSource
    void RFLIC01_E2_E3_withoutThePackageNobodyUsesItAndTheAttemptIsRecorded(Channel channel) throws Exception {
        assign("eparedes", "comprador", MIRAFLORES);
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);
        AuditData.clear(dataSource);

        for (UUID person : List.of(JORGE, ELENA)) {
            HttpResponse<String> response = post(channel, "/ejemplo/compras", login(channel, person));
            assertForbidden(response);
            assertThat(response.body()).doesNotContainIgnoringCase("purchas").doesNotContain("Compras");
        }

        assertThat(changes).hasValue(0);
        assertThat(db.sql("select action || ' ' || outcome from audit.audit_entry order by seq")
                        .query(String.class)
                        .list())
                .containsExactly("purchase:approve DENIED", "purchase:approve DENIED");
        AuditData.clear(dataSource);
    }

    @ParameterizedTest
    @EnumSource
    void RFLIC01_E4_E5_thePackageDoesNotGivePermissionsButLetsThemWork(Channel channel) throws Exception {
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC, PackageCode.PURCHASING);

        assertForbidden(post(channel, "/ejemplo/compras", login(channel, ROCIO)));
        assertThat(changes).hasValue(0);

        assertThat(post(channel, "/ejemplo/compras", login(channel, JORGE)).statusCode())
                .isEqualTo(200);
        assertThat(changes).hasValue(1);
    }

    @ParameterizedTest
    @MethodSource("malformedByChannel")
    void CU19_FR_003_withoutThePermissionAMalformedRequestSaysOnlyThatItIsForbidden(Channel channel, Malformed request)
            throws Exception {
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC, PackageCode.PURCHASING);
        AuditData.clear(dataSource);

        HttpResponse<String> response = put(channel, request, ROCIO);

        assertForbidden(response);
        assertThat(response.body()).doesNotContain("errors").doesNotContain("reason");
        assertThat(attempts()).containsExactly("purchase:approve DENIED");
        AuditData.clear(dataSource);
    }

    @ParameterizedTest
    @MethodSource("malformedByChannel")
    void RFLIC01_E2_E3_withoutThePackageAMalformedRequestNamesNothing(Channel channel, Malformed request)
            throws Exception {
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);
        AuditData.clear(dataSource);

        HttpResponse<String> response = put(channel, request, JORGE);

        assertForbidden(response);
        assertThat(response.body()).doesNotContain("errors").doesNotContain("reason");
        assertThat(attempts()).containsExactly("purchase:approve DENIED");
        AuditData.clear(dataSource);
    }

    @ParameterizedTest
    @MethodSource("malformedByChannel")
    void RNF_29_withThePermissionAMalformedRequestSaysWhatToFix(Channel channel, Malformed request) throws Exception {
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC, PackageCode.PURCHASING);
        AuditData.clear(dataSource);

        HttpResponse<String> response = put(channel, request, JORGE);

        assertThat(response.statusCode()).isEqualTo(request.status);
        assertThat(response.body()).contains(request.mentions);
        assertThat(changes).hasValue(0);
        assertThat(attempts()).isEmpty();
    }

    /** La vista la usan las listas de personas: si dijera otra cosa, mostraría accesos que el servidor no da. */
    @Test
    void theViewSaysTheSameAsTheServer(@Autowired ProfileAssignments stored) {
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC, PackageCode.FINANCE_PAYROLL);
        db.sql("update identity.permission set retired_at = now() where code = 'stock:view'")
                .update();
        db.sql("update identity.profile set status = 'INACTIVO' where name_key = 'contador'")
                .update();
        db.sql("update identity.branch set status = 'INACTIVO' where id = ?")
                .param(SAN_ISIDRO)
                .update();

        for (UUID userId :
                db.sql("select id from identity.app_user").query(UUID.class).list()) {
            Map<Branch, Grants> grants = EffectiveAccess.of(stored.of(userId), stored.branches(), true)
                    .grants();
            assertThat(grants.entrySet().stream()
                            .flatMap(entry -> entry.getValue().permissions().stream()
                                    .map(code -> entry.getKey().id() + " " + code)))
                    .as(userId.toString())
                    .containsExactlyInAnyOrderElementsOf(
                            db.sql("""
                                    select branch_id || ' ' || permission_code from identity.v_user_access
                                    where user_id = ?
                                    """).param(userId).query(String.class).list());
        }
    }
}
