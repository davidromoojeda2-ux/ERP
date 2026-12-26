package com.techstore.identity.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.identity.H1Data;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.application.AdminWeb;
import com.techstore.identity.application.CatalogData;
import com.techstore.identity.application.port.out.AccountProvider;
import java.net.http.HttpResponse;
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
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Las operaciones de perfiles y el catálogo responden lo que dice {@code admin-api.yaml}, también los errores, y no
 * nombran lo no contratado (T056, specs/008 RF-LIC-01-E14).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class ProfilesContractTest {

    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final UUID MARCO_SUB = H1Data.id("218");
    private static final String STORE_MANAGER = "/api/profiles/" + H1Data.id("303");
    private static final String PURCHASES = "(?s).*(Compras|purchas).*";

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

    private static OpenApiContract contract;
    private AdminWeb web;
    private String elena;

    @BeforeEach
    void load() throws Exception {
        if (contract == null) {
            contract = OpenApiContract.load("admin-api.yaml");
        }
        web = new AdminWeb(port, sessions);
        AuditData.clear(dataSource);
        CatalogData.load(dataSource);
        elena = web.session(ELENA_SUB);
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        CatalogData.clear(dataSource);
    }

    @Test
    void readingsFollowTheContract() throws Exception {
        String unknown = "/api/profiles/" + UUID.randomUUID();
        String marco = web.session(MARCO_SUB);

        follows("getPermissionCatalog", web.get(elena, "/api/permission-catalog"), 200);
        follows("getPermissionCatalog", web.get(marco, "/api/permission-catalog"), 403);
        follows("listProfiles", web.get(elena, "/api/profiles"), 200);
        follows("getProfile", web.get(elena, STORE_MANAGER), 200);
        follows("getProfile", web.get(elena, "/api/profiles/" + profile("ADMIN")), 200);
        follows("getProfile", web.get(elena, "/api/profiles/" + profile("CAJERO")), 200);
        follows("getProfile", web.get(elena, unknown), 404);
        follows("getProfile", web.get(marco, STORE_MANAGER), 403);
    }

    @Test
    void creatingFollowsTheContract() throws Exception {
        String copy = "{\"name\":\"Cajero de campaña\",\"copyFromId\":\"" + profile("CAJERO") + "\"}";

        follows("createProfile", web.send("POST", elena, "/api/profiles", copy), 201);
        follows("createProfile", web.send("POST", elena, "/api/profiles", copy), 409);
        follows(
                "createProfile",
                web.send("POST", elena, "/api/profiles", "{\"name\":\"Vacío\",\"copyFromId\":null}"),
                201);
        follows("createProfile", web.send("POST", elena, "/api/profiles", "{\"name\":\"   \"}"), 422);
        follows("createProfile", web.send("POST", elena, "/api/profiles", "{\"name\":"), 400);
    }

    @Test
    void changingFollowsTheContract() throws Exception {
        String content = "\"permissions\":[\"sale:view\"],\"limits\":{\"discountPct\":20}";
        String body = "{\"name\":\"Jefe de tienda\",%s,\"reason\":\"Campaña\"}".formatted(content);
        String other = body.replace("sale:view", "stock:view");

        follows("previewProfileChange", web.send("POST", elena, STORE_MANAGER + "/preview", "{" + content + "}"), 200);
        follows("updateProfile", web.send("PUT", elena, STORE_MANAGER, body), 428);
        follows("updateProfile", put(STORE_MANAGER, body, 0), 200);
        follows("updateProfile", put(STORE_MANAGER, body, 0), 200);
        follows("updateProfile", put(STORE_MANAGER, other, 0), 409);
        follows("updateProfile", put("/api/profiles/" + UUID.randomUUID(), body, 0), 404);
        follows("updateProfile", put(STORE_MANAGER, "{\"name\":", 0), 400);
    }

    @Test
    void CU19_E16_wrongLimitsAreAnErrorOfTheirField() throws Exception {
        for (String wrong : List.of("101", "-1", "\"quince\"", "15.5", "null")) {
            String content = "{\"permissions\":[\"sale:view\"],\"limits\":{\"discountPct\":" + wrong + "}}";

            HttpResponse<String> response = web.send("POST", elena, STORE_MANAGER + "/preview", content);

            follows("previewProfileChange", response, 422);
            assertThat(response.body()).contains("\"field\":\"limits.discountPct\"");
        }
    }

    /** Revisar su forma agotaba la pila del servidor antes de mirar el permiso de quien la envía. */
    @Test
    void RNF29_aVeryLongActionCodeIsAnErrorOfItsField() throws Exception {
        String endless = "a" + ":a".repeat(10_000);

        HttpResponse<String> response = web.send(
                "POST", elena, STORE_MANAGER + "/preview", "{\"permissions\":[\"" + endless + "\"],\"limits\":{}}");

        follows("previewProfileChange", response, 422);
        assertThat(response.body()).contains("\"field\":\"permissions").doesNotContain(":a:a");
    }

    @Test
    void RNF29_anActionWithoutCodeIsAnErrorOfItsField() throws Exception {
        HttpResponse<String> response =
                web.send("POST", elena, STORE_MANAGER + "/preview", "{\"permissions\":[null],\"limits\":{}}");

        follows("previewProfileChange", response, 422);
        assertThat(response.body()).contains("\"field\":\"permissions\"");
    }

    @Test
    void turningOffAndOnFollowsTheContract() throws Exception {
        String reason = "{\"reason\":\"Cierre de campaña\"}";

        follows("deactivateProfile", web.send("POST", elena, STORE_MANAGER + "/deactivate", reason), 428);
        follows("deactivateProfile", post(STORE_MANAGER + "/deactivate", "{\"reason\":\" \"}", 0), 422);
        follows("deactivateProfile", post(STORE_MANAGER + "/deactivate", reason, 0), 200);
        follows("activateProfile", post(STORE_MANAGER + "/activate", "", 0), 409);
        follows("activateProfile", post(STORE_MANAGER + "/activate", "", 1), 200);
        follows("activateProfile", web.send("POST", elena, STORE_MANAGER + "/activate", ""), 428);
        follows("deactivateProfile", post("/api/profiles/" + profile("ADMIN") + "/deactivate", reason, 0), 409);
        follows("activateProfile", post("/api/profiles/" + UUID.randomUUID() + "/activate", "", 0), 404);
    }

    @Test
    void RFLIC01_E14_neitherTheCatalogNorTheProfileNamesWhatIsNotContracted() throws Exception {
        String buyer = "/api/profiles/" + profile("COMPRADOR");
        JsonNode with = JsonMapper.shared().readTree(body("/api/permission-catalog"));
        assertThat(with.at("/modules").findValuesAsString("name")).contains("Compras");
        assertThat(with.toString()).contains("poApprovalAmount", "discountPct");
        assertThat(body(buyer)).matches(PURCHASES).contains("\"poApprovalAmount\":5000");

        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);

        String without = body("/api/permission-catalog");
        assertThat(without).contains("Inventario", "discountPct").doesNotContain("poApprovalAmount");
        assertThat(without).doesNotMatch(PURCHASES);
        String profile = body(buyer);
        assertThat(profile).contains("product:view", "\"poApprovalAmount\":0").doesNotMatch(PURCHASES);
        assertThat(JsonMapper.shared()
                        .readTree(profile)
                        .at("/grantableLimits/poApprovalAmount")
                        .asInt())
                .isZero();
    }

    private String body(String path) throws Exception {
        HttpResponse<String> response = web.get(elena, path);
        assertThat(response.statusCode()).isEqualTo(200);
        return response.body();
    }

    private HttpResponse<String> put(String path, String body, long version) throws Exception {
        return web.send("PUT", elena, path, body, "If-Match", "\"" + version + "\"");
    }

    private HttpResponse<String> post(String path, String body, long version) throws Exception {
        return web.send("POST", elena, path, body, "If-Match", "\"" + version + "\"");
    }

    private void follows(String operationId, HttpResponse<String> response, int status) {
        ContractAssert.follows(contract, operationId, response, status);
    }

    private UUID profile(String code) {
        return db.sql("select id from identity.profile where code = ?")
                .param(code)
                .query(UUID.class)
                .single();
    }
}
