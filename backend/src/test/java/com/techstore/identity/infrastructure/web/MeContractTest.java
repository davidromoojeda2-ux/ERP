package com.techstore.identity.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.PostgresTestConfig;
import com.techstore.identity.H1Data;
import jakarta.servlet.Filter;
import java.nio.file.Path;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/**
 * Las dos respuestas de mis datos, iguales a {@code contracts/examples/me}. Va sin las cadenas de seguridad, que niegan
 * estas rutas hasta H1-06 y H1-07; el permiso del caso de uso sí se aplica.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(PostgresTestConfig.class)
class MeContractTest {

    private static final Path EXAMPLES = Path.of("../contracts/examples/me");

    @Autowired
    DataSource dataSource;

    @Autowired
    JsonMapper json;

    private MockMvc mvc;

    @BeforeEach
    void load(@Autowired WebApplicationContext context, @Autowired @Qualifier("traceIdFilter") Filter traceId) {
        mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(traceId).build();
        H1Data.clear(dataSource);
        H1Data.load(dataSource);
    }

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
        H1Data.clear(dataSource);
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/me", "/mobile/me"})
    void FR_003_eachPersonGetsTheirNameAndBranches(String path) throws Exception {
        assertExample(get(path, H1Data.ANA), 200, "ana.json");
        assertExample(get(path, H1Data.LUIS), 200, "luis.json");
        assertExample(get(path, H1Data.ROCIO), 200, "rocio.json");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/me", "/mobile/me"})
    void H1_E19_identifiersSentByTheClientAreIgnored(String path) throws Exception {
        String tampered = path + "?userId=" + H1Data.id("001") + "&sub=" + H1Data.ANA + "&branchId=" + H1Data.id("103");

        assertExample(get(tampered, H1Data.LUIS), 200, "luis.json");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/me", "/mobile/me"})
    void H1_E20_inactiveAndUnknownUsersGetTheSameAnswer(String path) throws Exception {
        assertExample(get(path, H1Data.PEDRO), 403, "no-access.json");
        assertExample(get(path, H1Data.ONLY_IN_KEYCLOAK), 403, "no-access.json");
    }

    @Test
    void H1_E5_H1_E20_changesApplyToTheNextRequest() throws Exception {
        JdbcClient db = JdbcClient.create(dataSource);
        get("/api/me", H1Data.ANA);

        db.sql("update identity.branch set name = 'Larcomar' where name = 'Miraflores'")
                .update();
        assertThat(get("/api/me", H1Data.ANA).getContentAsString()).contains("Larcomar");

        db.sql("update identity.branch set status = 'INACTIVO' where name = 'Larcomar'")
                .update();
        assertThat(get("/api/me", H1Data.ANA).getContentAsString())
                .contains("San Isidro")
                .doesNotContain("Larcomar");

        db.sql("update identity.app_user set status = 'INACTIVO' where display_name = 'Ana Torres'")
                .update();
        assertExample(get("/api/me", H1Data.ANA), 403, "no-access.json");
    }

    @Test
    void FR_005_withoutAValidAccountThereIsNoData() throws Exception {
        Authentication anonymous = new AnonymousAuthenticationToken(
                "key", H1Data.ANA.toString(), AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS"));
        Authentication notVerified = new TestingAuthenticationToken(H1Data.ANA.toString(), null);
        notVerified.setAuthenticated(false);
        Authentication otherName = new TestingAuthenticationToken("ana", null, "ROLE_ADMIN");

        for (Authentication invalid : new Authentication[] {anonymous, notVerified, otherName}) {
            MockHttpServletResponse response = get("/api/me", invalid);
            assertThat(response.getStatus()).isEqualTo(403);
            assertThat(response.getContentAsString()).contains("\"code\":\"FORBIDDEN\"");
        }
    }

    private MockHttpServletResponse get(String path, UUID sub) throws Exception {
        return get(path, new TestingAuthenticationToken(sub.toString(), null, AuthorityUtils.NO_AUTHORITIES));
    }

    private MockHttpServletResponse get(String path, Authentication authentication) throws Exception {
        SecurityContextHolder.getContext().setAuthentication(authentication);
        MockHttpServletResponse response =
                mvc.perform(MockMvcRequestBuilders.get(path)).andReturn().getResponse();
        response.setCharacterEncoding("UTF-8");
        return response;
    }

    private void assertExample(MockHttpServletResponse response, int status, String example) throws Exception {
        assertThat(response.getStatus()).isEqualTo(status);
        JsonNode body = json.readTree(response.getContentAsString());
        JsonNode expected = json.readTree(EXAMPLES.resolve(example).toFile());
        if (status == 200) {
            assertThat(response.getContentType()).startsWith("application/json");
            assertThat(response.getHeader("Cache-Control")).isEqualTo("no-store");
        } else {
            assertThat(response.getContentType()).startsWith("application/problem+json");
            assertThat(((ObjectNode) body).remove("traceId").asString()).matches("[0-9a-f]{32}");
            ((ObjectNode) expected).remove("traceId");
        }
        assertThat(body).isEqualTo(expected);
    }
}
