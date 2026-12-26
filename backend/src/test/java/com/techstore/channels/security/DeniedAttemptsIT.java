package com.techstore.channels.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.mobileapi.TestTokens;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.channels.webbff.TestWebSessions;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.CatalogData;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.web.Calls;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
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
import org.springframework.session.SessionRepository;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** Todo 403 queda en el registro, sin importar el módulo que lo dio (FR-037, research R8). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class DeniedAttemptsIT {

    private static final UUID JORGE = H1Data.id("212");
    private static final UUID MIRAFLORES = H1Data.id("101");
    private static final UUID TARGET = UUID.fromString("01940000-0000-7000-8000-0000000000aa");
    private static final String CSRF = "token-de-prueba";
    private static final String CHROME =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36";

    /** Casos de uso de ejemplo: los de perfiles y personas llegan con sus historias. */
    interface SampleUseCases {
        @PreAuthorize("hasPermission(null, 'profile:edit')")
        void editProfile();

        @PreAuthorize("hasPermission(#branchId, 'Branch', 'sale:void')")
        void voidSale(UUID branchId);

        @PreAuthorize("hasPermission(null, 'stock:view')")
        void breakARule();
    }

    @TestConfiguration
    static class SampleModule {

        @Bean
        AtomicInteger changes() {
            return new AtomicInteger();
        }

        @Bean
        SampleUseCases sampleUseCases(AtomicInteger changes, JdbcClient db, TransactionTemplate transaction) {
            return new SampleUseCases() {
                @Override
                public void editProfile() {
                    changes.incrementAndGet();
                }

                @Override
                public void voidSale(UUID branchId) {
                    changes.incrementAndGet();
                }

                @Override
                public void breakARule() {
                    transaction.executeWithoutResult(status -> {
                        db.sql("update identity.app_user set display_name = 'Otro' where username = 'jramos'")
                                .update();
                        throw new BusinessException(ErrorKind.FORBIDDEN, "OWN_ACCOUNT");
                    });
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

        @PostMapping("/api/ejemplo/perfiles/{profileId}")
        @Calls(value = SampleUseCases.class, method = "editProfile")
        void updateProfile(@PathVariable String profileId) {
            useCases.editProfile();
        }

        @PostMapping("/mobile/ejemplo/ventas/{branchId}/anular")
        @Calls(value = SampleUseCases.class, method = "voidSale")
        void voidSale(@PathVariable UUID branchId) {
            useCases.voidSale(branchId);
        }

        @PostMapping("/api/ejemplo/personas/{userId}/baja")
        @Calls(value = SampleUseCases.class, method = "breakARule")
        void deactivateUser(@PathVariable UUID userId) {
            useCases.breakARule();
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
        AuditData.clear(dataSource);
    }

    @AfterEach
    void clear() {
        AuditData.clear(dataSource);
        CatalogData.clear(dataSource);
    }

    private HttpResponse<String> web(UUID sub, String method, String path) throws Exception {
        return probe.send(
                method,
                path,
                "",
                "Cookie",
                TestWebSessions.open(sessions, sub, Duration.ZERO) + "; XSRF-TOKEN=" + CSRF,
                "X-XSRF-TOKEN",
                CSRF,
                "User-Agent",
                CHROME);
    }

    private List<String> entries() {
        return db.sql("""
                        select concat_ws(' | ', coalesce(actor_id::text, '-'), actor_name, channel, client, action,
                            coalesce(entity_type, '-'), coalesce(entity_id::text, '-'), outcome, detail)
                        from audit.audit_entry order by seq
                        """).query(String.class).list();
    }

    private static void assertForbidden(HttpResponse<String> response, String code) {
        assertThat(response.statusCode()).isEqualTo(403);
        assertThat(response.body()).contains("\"code\":\"" + code + "\"");
    }

    @Test
    void CU19_E32_aChangeSentDirectlyWithoutPermissionIsRejectedAndRecorded() throws Exception {
        assertForbidden(web(JORGE, "POST", "/api/ejemplo/perfiles/" + TARGET), "FORBIDDEN");

        assertThat(changes).hasValue(0);
        assertThat(entries())
                .containsExactly(
                        H1Data.id("012") + " | Jorge Ramos | WEB | Chrome en Windows | profile:edit | PROFILE | "
                                + TARGET + " | DENIED | {\"code\":\"FORBIDDEN\"}");
    }

    @Test
    void FR_037_fromTheAppItSaysWhichPermissionWasMissingAndWhere() throws Exception {
        HttpResponse<String> response = probe.send(
                "POST",
                "/%6dobile/ejemplo/ventas/" + MIRAFLORES + "/anular",
                "",
                "Authorization",
                "Bearer " + new TestTokens(issuer).valid(JORGE),
                "User-Agent",
                CHROME);

        assertForbidden(response, "FORBIDDEN");
        assertThat(entries())
                .containsExactly(H1Data.id("012") + " | Jorge Ramos | APP | App | sale:void | BRANCH | " + MIRAFLORES
                        + " | DENIED | {\"code\":\"FORBIDDEN\"}");
    }

    @Test
    void FR_037_whatARuleForbidsIsRecordedEvenIfTheChangeWasUndone() throws Exception {
        assertForbidden(web(JORGE, "POST", "/api/ejemplo/personas/" + TARGET + "/baja"), "OWN_ACCOUNT");

        assertThat(entries())
                .containsExactly(
                        H1Data.id("012") + " | Jorge Ramos | WEB | Chrome en Windows | deactivateUser | USER | "
                                + TARGET + " | DENIED | {\"code\":\"OWN_ACCOUNT\"}");
    }

    @Test
    void FR_037_anAccountThatIsNotInTheErpIsRecordedWithoutItsCode() throws Exception {
        UUID unknown = UUID.randomUUID();

        assertForbidden(web(unknown, "GET", "/api/me/authorization"), "NO_ACCESS");

        assertThat(entries())
                .containsExactly(
                        "- | Cuenta sin usuario en el ERP | WEB | Chrome en Windows | getMyAuthorization | - | -"
                                + " | DENIED | {\"code\":\"NO_ACCESS\"}");
    }

    /** Pedir la respuesta en otro formato no cambia el rechazo ni evita el registro. */
    @Test
    void FR_037_askingForAnotherFormatIsRecordedToo() throws Exception {
        HttpResponse<String> response = probe.send(
                "GET",
                "/api/me",
                "",
                "Cookie",
                TestWebSessions.open(sessions, UUID.randomUUID(), Duration.ZERO),
                "Accept",
                "image/png");

        assertForbidden(response, "NO_ACCESS");
        assertThat(entries()).singleElement().asString().contains("getMyProfile", "DENIED");
    }

    @Test
    void whatIsAllowedOrDoesNotExistIsNotRecorded() throws Exception {
        assertThat(web(JORGE, "GET", "/api/me/authorization").statusCode()).isEqualTo(200);
        assertThat(web(JORGE, "GET", "/api/no-existe").statusCode()).isEqualTo(404);

        assertThat(entries()).isEmpty();
    }

    @Test
    void anAddressWithAnythingInsideNeverReachesTheRecord() throws Exception {
        assertForbidden(web(JORGE, "POST", "/api/ejemplo/perfiles/no-es-un-id"), "FORBIDDEN");

        assertThat(entries())
                .singleElement()
                .asString()
                .contains("profile:edit | PROFILE | - |")
                .doesNotContain("no-es-un-id");
    }
}
