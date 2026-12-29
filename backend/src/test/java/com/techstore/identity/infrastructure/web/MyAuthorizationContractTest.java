package com.techstore.identity.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.H1Data;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.application.CatalogData;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** {@code getMyAuthorization}: módulos, acciones y límites por sucursal (FR-001, FR-002, FR-005). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class MyAuthorizationContractTest {

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    JsonMapper json;

    private MockMvc mvc;

    @BeforeEach
    void load(@Autowired WebApplicationContext context) {
        mvc = MockMvcBuilders.webAppContextSetup(context).build();
        CatalogData.load(dataSource);
    }

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
        CatalogData.clear(dataSource);
    }

    private MockHttpServletResponse request(String sub) throws Exception {
        UUID person = H1Data.id(sub);
        SecurityContextHolder.getContext()
                .setAuthentication(
                        new TestingAuthenticationToken(person.toString(), null, AuthorityUtils.NO_AUTHORITIES));
        MockHttpServletResponse response = mvc.perform(MockMvcRequestBuilders.get("/api/me/authorization"))
                .andReturn()
                .getResponse();
        response.setCharacterEncoding("UTF-8");
        return response;
    }

    private JsonNode authorization(String sub) throws Exception {
        MockHttpServletResponse response = request(sub);
        assertThat(response.getStatus()).isEqualTo(200);
        assertThat(response.getHeader("Cache-Control")).isEqualTo("no-store");
        return json.readTree(response.getContentAsString());
    }

    @Test
    void CU19_E1_jorgeOpensOnlyTheModulesOfHisProfileInTheOrderOfTheMenu() throws Exception {
        JsonNode jorge = authorization("212");

        String purchases = """
                "permissions":["product:create","product:edit","product:export","product:view","purchase:approve",
                    "purchase:create","purchase:edit","purchase:view","stock:view"],
                "limits":{"discountPct":0,"voidAmount":0,"returnAmount":0,"poApprovalAmount":5000}}
                """;
        assertThat(jorge).isEqualTo(json.readTree("""
                        {"administrator":false,
                         "modules":[{"code":"catalog","name":"Catálogo","group":null},
                                    {"code":"inventory","name":"Inventario","group":null},
                                    {"code":"purchasing","name":"Compras","group":null}],
                         "availableModules":["catalog","inventory","purchasing","sales","customers","finance","staff","users","profiles","devices"],
                         "branches":[{"id":"01940000-0000-7000-8000-000000000101","name":"Miraflores",%1$s,
                                     {"id":"01940000-0000-7000-8000-000000000102","name":"San Isidro",%1$s],
                         "delegatedBranches":[]}
                        """.formatted(purchases)));
    }

    @Test
    void CU19_E4_withoutProfilesEverythingIsEmpty() throws Exception {
        assertThat(authorization("219")).isEqualTo(json.readTree("""
                        {"administrator":false,"modules":[],
                         "availableModules":["catalog","inventory","purchasing","sales","customers","finance","staff","users","profiles","devices"],
                         "branches":[],"delegatedBranches":[]}
                        """));
    }

    @Test
    void CU19_E7_twoProfilesInABranchAreAdded() throws Exception {
        db.sql("""
                insert into identity.user_profile (id, user_id, profile_id, branch_id)
                select uuidv7(), app_user.id, profile.id, branch.id
                from identity.app_user, identity.profile, identity.branch
                where username = 'rsalinas' and name_key in ('cajero', 'supervisor') and branch.name = 'Miraflores'
                """).update();
        String supervisorReturnLimit = """
                update identity.profile_limit set value = :value from identity.profile
                where profile.id = profile_id and name_key = 'supervisor' and limit_type = 'RETURN_AMOUNT'
                """;
        int initialReturnLimit = db.sql("""
                        select value from identity.profile_limit join identity.profile on profile.id = profile_id
                        where name_key = 'supervisor' and limit_type = 'RETURN_AMOUNT'
                        """).query(Integer.class).single();
        db.sql(supervisorReturnLimit).param("value", 2500).update();
        try {
            JsonNode miraflores = authorization("219").get("branches").get(0);

            assertThat(miraflores.get("permissions"))
                    .extracting(JsonNode::asString)
                    .contains("sale:create", "sale:void", "customer:create", "stock:view")
                    .doesNotHaveDuplicates()
                    .isSorted();
            assertThat(miraflores.get("limits"))
                    .isEqualTo(json.readTree(
                            "{\"discountPct\":15,\"voidAmount\":3000,\"returnAmount\":2500,\"poApprovalAmount\":0}"));
        } finally {
            // Es un dato inicial de la migración y otras clases lo leen en la misma base (AccessSchemaIT FR-006).
            db.sql(supervisorReturnLimit).param("value", initialReturnLimit).update();
        }
    }

    @Test
    void FR_018_FR_025_theAdministratorSeesEveryBranchAndNoSensitiveModuleWithoutTheCode() throws Exception {
        JsonNode elena = authorization("210");

        assertThat(elena.get("administrator").asBoolean()).isTrue();
        assertThat(elena.get("branches"))
                .extracting(branch -> branch.get("name").asString())
                .containsExactly("Centro", "Miraflores", "San Isidro");
        assertThat(elena.get("modules"))
                .extracting(module -> module.get("code").asString())
                .containsExactly("catalog");
        assertThat(elena.toString()).doesNotContain("user:", "profile:");
    }

    @Test
    void aRetiredModuleLeavesTheMenu() throws Exception {
        db.sql("update identity.app_module set retired_at = now() where code = 'inventory'")
                .update();

        assertThat(authorization("212").get("modules"))
                .extracting(module -> module.get("code").asString())
                .containsExactly("catalog", "purchasing");
    }

    @Test
    void H1_E20_anInactiveUserGetsNothing() throws Exception {
        db.sql("update identity.app_user set status = 'INACTIVO' where username = 'jramos'")
                .update();

        MockHttpServletResponse response = request("212");

        assertThat(response.getStatus()).isEqualTo(403);
        assertThat(response.getContentAsString())
                .contains("\"code\":\"NO_ACCESS\"")
                .doesNotContain("Catálogo");
    }

    @Test
    void RFLIC01_E1_withoutPurchasingJorgeDoesNotSeeItAndNothingNamesIt() throws Exception {
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);

        JsonNode jorge = authorization("212");

        assertThat(jorge.get("modules"))
                .extracting(module -> module.get("code").asString())
                .containsExactly("catalog", "inventory");
        assertThat(jorge.get("availableModules"))
                .extracting(JsonNode::asString)
                .containsExactly("catalog", "inventory", "sales", "customers", "users", "profiles", "devices");
        assertThat(jorge.get("branches"))
                .isNotEmpty()
                .allSatisfy(branch -> assertThat(
                                branch.get("limits").get("poApprovalAmount").asInt())
                        .isZero());
        assertThat(jorge.toString()).doesNotContain("purchas", "Compras", "finance", "staff");
    }

    @Test
    void RFLIC01_E3_theAdministratorIsNotAnException() throws Exception {
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, 'purchase:view' from identity.profile where code = 'ADMIN'
                """).update();
        try {
            assertThat(authorization("210").toString()).contains("purchase:view", "Compras");

            CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);

            assertThat(authorization("210").toString()).doesNotContain("purchas", "Compras");
        } finally {
            db.sql("delete from identity.profile_permission where permission_code = 'purchase:view'")
                    .update();
        }
    }

    @Test
    void RFLIC01_E5_withPurchasingAndPermissionItIsInTheMenu() throws Exception {
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC, PackageCode.PURCHASING);

        assertThat(authorization("212").get("modules"))
                .extracting(module -> module.get("code").asString())
                .containsExactly("catalog", "inventory", "purchasing");
    }
}
