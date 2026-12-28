package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.fixtures.SampleModules;
import com.techstore.identity.H1Data;
import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.application.port.out.AccountProvider;
import java.net.http.HttpResponse;
import java.time.Duration;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Lo que declara un módulo sobre permisos que conviene no juntar llega a la pantalla (T066, CU19_E30, FR-012, RN-26).
 * Los avisos salen del código y no de la base: por eso Compras se publica aquí como lo hará su módulo.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class, SeparationOfDutiesIT.Purchasing.class})
class SeparationOfDutiesIT {

    private static final String STORE_MANAGER = "/api/profiles/" + H1Data.id("303");
    private static final String CREATE = "\"purchase:view\",\"purchase:create\"";
    private static final String CREATE_AND_APPROVE = CREATE + ",\"purchase:approve\"";
    private static final String WARNING = "crear y aprobar órdenes de compra";

    @TestConfiguration(proxyBeanMethods = false)
    static class Purchasing {

        @Bean
        AppModuleDefinition purchasingModule() {
            return SampleModules.PURCHASING;
        }
    }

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
        elena = web.session(H1Data.id("210"));
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        CatalogData.clear(dataSource);
    }

    @Test
    void CU19_E30_theCatalogAndThePreviewWarnAboutCreatingAndApproving() throws Exception {
        assertThat(json(web.get(elena, "/api/permission-catalog")).at("/incompatiblePairs"))
                .singleElement()
                .satisfies(pair -> {
                    assertThat(pair.at("/first").asString()).isEqualTo("purchase:create");
                    assertThat(pair.at("/second").asString()).isEqualTo("purchase:approve");
                    assertThat(pair.at("/label").asString()).isEqualTo(WARNING);
                });
        assertThat(preview(CREATE_AND_APPROVE).at("/warnings"))
                .singleElement()
                .satisfies(warning -> assertThat(warning.asString()).isEqualTo(WARNING));
        assertThat(preview(CREATE).at("/warnings")).isEmpty();
    }

    @Test
    void CU19_E30_theWarningDoesNotStopSavingWithItsReason() throws Exception {
        assertThat(save("").statusCode()).isEqualTo(422);

        assertThat(save("Tienda con una sola persona").statusCode()).isEqualTo(200);

        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> assertThat(db.sql("""
                                select reason || '|' || detail from audit.audit_entry where action = 'profile.updated'
                                """).query(String.class).list())
                        .singleElement()
                        .asString()
                        .contains("Tienda con una sola persona", "Compras: Crear", "Compras: Aprobar"));
    }

    private JsonNode preview(String permissions) throws Exception {
        HttpResponse<String> response = web.send(
                "POST", elena, STORE_MANAGER + "/preview", "{\"permissions\":[" + permissions + "],\"limits\":{}}");
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return json(response);
    }

    private HttpResponse<String> save(String reason) throws Exception {
        String body = "{\"name\":\"Jefe de tienda\",\"permissions\":[%s],\"limits\":{},\"reason\":\"%s\"}"
                .formatted(CREATE_AND_APPROVE, reason);
        return web.send("PUT", elena, STORE_MANAGER, body, "If-Match", "\"0\"");
    }

    private static JsonNode json(HttpResponse<String> response) {
        return JsonMapper.shared().readTree(response.body());
    }
}
