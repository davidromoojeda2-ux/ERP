package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.port.out.AccountProvider;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Set;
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
 * Lista de usuarios: búsqueda sin tildes ni mayúsculas, filtro por sucursal, orden por atención, quién ve a quién y
 * Keycloak sin responder (T042, CU19_E26, FR-019, FR-034).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class ListUsersIT {

    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final UUID ANA_SUB = H1Data.id("214");
    private static final UUID HUGO_SUB = H1Data.id("215");
    private static final UUID JORGE = H1Data.id("012");
    private static final UUID HUGO = H1Data.id("015");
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

    @BeforeEach
    void load() {
        web = new AdminWeb(port, sessions);
        CatalogData.load(dataSource);
        elena = web.session(ELENA_SUB);
    }

    @AfterEach
    void clear() {
        CatalogData.clear(dataSource);
    }

    @Test
    void CU19_E26_searchIgnoresAccentsAndCaseAndFindsByUsernameOrProfile() throws Exception {
        assertThat(names(list(elena, "?q=RAMOS"))).containsExactly("Jorge Ramos");
        assertThat(names(list(elena, "?q=raúl"))).containsExactly("Raúl Benavides");
        assertThat(names(list(elena, "?q=hsal"))).containsExactly("Hugo Salas");
        assertThat(names(list(elena, "?q=jefe%20de%20TIENDA")))
                .containsExactlyInAnyOrder("Hugo Salas", "Patricia León");
        assertThat(names(list(elena, "?q=100%25"))).isEmpty();
    }

    @Test
    void CU19_E26_filterByBranchShowsWhoWorksThereIncludingAdministrators() throws Exception {
        assertThat(names(list(elena, "?branchId=" + CENTRO + "&size=100")))
                .containsExactlyInAnyOrder(
                        "Elena Paredes",
                        "Beatriz Luna",
                        "Raúl Benavides",
                        "Patricia León",
                        "Silvia Campos",
                        "Marco Huamán");
    }

    @Test
    void CU19_E26_lockedFirstThenPhonePendingThenTheRestAndInactiveLast() throws Exception {
        when(accounts.lockedAccounts()).thenReturn(Set.of(HUGO_SUB));
        db.sql("update identity.app_user set status = 'INACTIVO' where id = ?")
                .param(JORGE)
                .update();

        JsonNode page = list(elena, "?size=100");

        List<String> order = names(page);
        assertThat(order.getFirst()).isEqualTo("Hugo Salas");
        assertThat(order.getLast()).isEqualTo("Jorge Ramos");
        assertThat(statusOf(page, "Hugo Salas")).isEqualTo("LOCKED");
        assertThat(statusOf(page, "Silvia Campos")).isEqualTo("PHONE_PENDING");
        assertThat(statusOf(page, "Jorge Ramos")).isEqualTo("INACTIVE");
        assertThat(statusOf(page, "Elena Paredes")).isEqualTo("ACTIVE");
        int pending = order.indexOf("Silvia Campos");
        assertThat(order.subList(1, pending))
                .allSatisfy(name -> assertThat(statusOf(page, name)).isEqualTo("PHONE_PENDING"));
        assertThat(page.at("/total").asInt()).isEqualTo(order.size());
    }

    @Test
    void FR_019_pagesKeepTheOrderAndTheTotal() throws Exception {
        List<String> all = names(list(elena, "?size=100"));

        JsonNode second = list(elena, "?size=3&page=1");

        assertThat(names(second)).containsExactlyElementsOf(all.subList(3, 6));
        assertThat(second.at("/total").asInt()).isEqualTo(all.size());
        assertThat(list(elena, "?size=3&page=50").at("/total").asInt()).isEqualTo(all.size());
    }

    @Test
    void CU19_E5_withUserViewInABranchOnlyPeopleOfThatBranch() throws Exception {
        AccessData.connectPhone(dataSource, ANA_SUB);
        grant("SUPERVISOR", "user:view");

        assertThat(names(list(web.session(ANA_SUB), "?size=100")))
                .containsExactlyInAnyOrder("Raúl Benavides", "Ana Torres", "Jorge Ramos", "Silvia Campos");
        assertThat(web.get(web.session(ANA_SUB), "/api/users/" + HUGO).statusCode())
                .isEqualTo(404);
    }

    @Test
    void FR_034_whoOnlyAssignsSeesNameAndProfilesButNotTheAccount() throws Exception {
        AccessData.connectPhone(dataSource, ANA_SUB);
        grant("SUPERVISOR", "profile:assign");

        JsonNode page = list(web.session(ANA_SUB), "?q=ramos");

        assertThat(names(page)).containsExactly("Jorge Ramos");
        JsonNode jorge = page.at("/items/0");
        assertThat(jorge.has("username")).isFalse();
        assertThat(jorge.has("status")).isFalse();
        assertThat(jorge.at("/profiles/0/name").asString()).isEqualTo("Comprador");
        assertThat(names(list(web.session(ANA_SUB), "?q=jramos"))).isEmpty();

        HttpResponse<String> detail = web.get(web.session(ANA_SUB), "/api/users/" + JORGE);
        assertThat(detail.statusCode()).isEqualTo(200);
        assertThat(detail.body()).doesNotContain("jramos", "\"status\"", "\"allowedActions\":[\"");
    }

    @Test
    void R15_keycloakWithoutAnswerStillListsEveryone() throws Exception {
        when(accounts.lockedAccounts()).thenReturn(Set.of());

        JsonNode page = list(elena, "?size=100");

        assertThat(page.at("/total").asInt()).isEqualTo(10);
    }

    @Test
    void FR_039_wrongParametersAreReportedInTheirField() throws Exception {
        HttpResponse<String> response = web.get(elena, "/api/users?size=500");

        assertThat(response.statusCode()).isEqualTo(422);
        assertThat(response.body()).contains("\"field\":\"size\"");
    }

    @Test
    void CU19_E18_profilesToChooseFromWithActiveFirst() throws Exception {
        db.sql("update identity.profile set status = 'INACTIVO' where code = 'AUDITOR'")
                .update();

        HttpResponse<String> response = web.get(elena, "/api/profiles");

        assertThat(response.statusCode()).isEqualTo(200);
        JsonNode profiles = JsonMapper.shared().readTree(response.body());
        assertThat(profiles.get(profiles.size() - 1).at("/name").asString()).isEqualTo("Auditor");
        JsonNode chief = null;
        for (JsonNode profile : profiles) {
            if ("Jefe de tienda".equals(profile.at("/name").asString())) {
                chief = profile;
            }
        }
        assertThat(chief).isNotNull();
        assertThat(chief.at("/initial").asBoolean()).isFalse();
        assertThat(chief.at("/userCount").asInt()).isEqualTo(2);
    }

    private void grant(String profileCode, String permission) {
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, unnest(array['user:view', ?]) from identity.profile where code = ?
                on conflict do nothing
                """).param(permission).param(profileCode).update();
        if (!"user:view".equals(permission)) {
            db.sql("""
                    delete from identity.profile_permission using identity.profile
                    where profile.id = profile_id and code = ? and permission_code = 'user:view'
                    """).param(profileCode).update();
        }
    }

    private JsonNode list(String cookie, String query) throws Exception {
        HttpResponse<String> response = web.get(cookie, "/api/users" + query);
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return JsonMapper.shared().readTree(response.body());
    }

    private static List<String> names(JsonNode page) {
        return page.at("/items").findValuesAsString("displayName");
    }

    private static String statusOf(JsonNode page, String name) {
        for (JsonNode item : page.at("/items")) {
            if (name.equals(item.at("/displayName").asString())) {
                return item.at("/status").asString();
            }
        }
        throw new AssertionError("No está " + name);
    }
}
