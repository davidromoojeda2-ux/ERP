package com.techstore.channels.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/** Errores comunes de escritura: por campo, por choque, por límite y sin versión (FR-030, FR-039, RNF-29). */
class ProblemDetailHandlerTest {

    private static final Path EXAMPLES = Path.of("../contracts/examples/access");

    private final JsonMapper json = JsonMapper.shared();
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new Controller())
            .setMessageConverters(StrictRequestJson.converter(JsonMapper.shared()))
            .setControllerAdvice(new ProblemDetailHandler(new DeniedAttempts(null, null)))
            .addFilters(new TraceIdFilter())
            .build();

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            {"name":"Cajero","limits":{"discountPct":101}} | limits.discountPct | OUT_OF_RANGE | Como máximo 100.
            {"name":"Cajero","limits":{"discountPct":-1}}  | limits.discountPct | OUT_OF_RANGE | Como mínimo 0.
            {"limits":{"discountPct":1}}                   | name | REQUIRED | Completa este dato.
            {"name":"","limits":{"discountPct":1}}         | name | REQUIRED | Completa este dato.
            {"name":"   ","limits":{"discountPct":1}}      | name | REQUIRED | Completa este dato.
            {"name":"Cajero de campaña","limits":{}}       | name | TOO_LONG | Como máximo 12 caracteres.
            {"name":"Cajero","user":"José","limits":{}}    | user | INVALID_FORMAT | Revisa cómo está escrito.
            """)
    void FR_039_eachFieldBringsItsError(String body, String field, String code, String message) throws Exception {
        JsonNode problem = problem(post("/api/perfiles", body, "\"3\""), 422, "VALIDATION_FAILED");

        assertThat(problem.get("title").asString()).isEqualTo("Revisa los datos");
        assertThat(problem.get("errors")).hasSize(1);
        JsonNode error = problem.get("errors").get(0);
        assertThat(error.get("field").asString()).isEqualTo(field);
        assertThat(error.get("code").asString()).isEqualTo(code);
        assertThat(error.get("message").asString()).isEqualTo(message);
    }

    @Test
    void FR_039_allTheFieldsAreReportedAtOnceInOrder() throws Exception {
        JsonNode problem = problem(
                post("/api/perfiles", "{\"user\":\"X\",\"limits\":{\"discountPct\":200}}", "\"3\""),
                422,
                "VALIDATION_FAILED");

        assertThat(problem.get("errors"))
                .extracting(error -> error.get("field").asString())
                .containsExactly("limits.discountPct", "name", "user");
    }

    @Test
    void FR_039_parametersOfTheAddressAreCheckedToo() throws Exception {
        JsonNode problem = problem(get("/api/personas?size=101"), 422, "VALIDATION_FAILED");

        assertThat(problem.get("errors").get(0).get("field").asString()).isEqualTo("size");
    }

    @Test
    void FR_039_rulesThatNeedTheDatabaseUseTheSameFormat() throws Exception {
        JsonNode problem = problem(get("/api/regla/campo"), 422, "VALIDATION_FAILED");

        assertThat(problem.get("errors").get(0))
                .isEqualTo(example("validation-failed").get("errors").get(0));
    }

    @Test
    void FR_030_conflictSaysWhoChangedItAndWhen() throws Exception {
        assertExample(get("/api/regla/version"), "profile-version-conflict");
    }

    @Test
    void CU19_E47_deniedByLimitSaysTheOwnLimit() throws Exception {
        assertExample(get("/api/regla/limite"), "beyond-own-limit");
    }

    @Test
    void FR_030_withoutTheVersionNothingIsChanged() throws Exception {
        problem(post("/api/perfiles", "{\"name\":\"Cajero\",\"limits\":{}}", null), 428, "IF_MATCH_REQUIRED");
    }

    @Test
    void RNF_29_aMissingParameterIsAnErrorOfItsField() throws Exception {
        JsonNode problem = problem(get("/api/personas"), 422, "VALIDATION_FAILED");

        assertThat(problem.get("errors")).hasSize(1);
        assertThat(problem.get("errors").get(0).get("field").asString()).isEqualTo("size");
        assertThat(problem.get("errors").get(0).get("code").asString()).isEqualTo("REQUIRED");
    }

    @Test
    void aBodyThatCannotBeReadIsABadRequest() throws Exception {
        assertExample(post("/api/perfiles", "{\"name\":", "\"3\""), "bad-request");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            {"name":"Cajero","limits":{"discountPct":"abc"}}       | limits.discountPct
            {"name":"Cajero","limits":{"discountPct":99999999999}} | limits.discountPct
            {"name":"Cajero","limits":{"discountPct":15.5}}        | limits.discountPct
            {"name":"Cajero","limits":{"discountPct":"20"}}        | limits.discountPct
            {"name":"Cajero","limits":{"discountPc":20}}           | limits.discountPc
            {"name":"Cajero","limits":7}                           | limits
            {"name":"Cajero","limits":{},"branchIds":["miraflores"]} | branchIds
            {"name":"Cajero","limits":{},"assignments":[{"discountPct":1},{"discountPct":"x"}]} | assignments[1].discountPct
            """)
    void FR_039_aValueOfAnotherKindIsAnErrorOfItsField(String body, String field) throws Exception {
        JsonNode problem = problem(post("/api/perfiles", body, "\"3\""), 422, "VALIDATION_FAILED");

        assertThat(problem.get("errors")).hasSize(1);
        assertThat(problem.get("errors").get(0).get("field").asString()).isEqualTo(field);
        assertThat(problem.get("errors").get(0).get("code").asString()).isEqualTo("INVALID_FORMAT");
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "[]", "7", "{\"limits\":{\"discountPct\":1,}}"})
    void aBodyThatIsNotAnObjectIsABadRequest(String body) throws Exception {
        assertThat(problem(post("/api/perfiles", body, "\"3\""), 400, "BAD_REQUEST")
                        .has("errors"))
                .isFalse();
    }

    @Test
    void FR_039_parametersOfAnotherKindAreErrorsOfTheirField() throws Exception {
        JsonNode problem = problem(get("/api/personas?size=muchas"), 422, "VALIDATION_FAILED");

        assertThat(problem.get("errors").get(0).get("field").asString()).isEqualTo("size");
    }

    @Test
    void anAddressThatNamesNothingIsNotFound() throws Exception {
        problem(get("/api/persona/no-es-un-codigo"), 404, "NOT_FOUND");
    }

    @Test
    void theAnswerNeverRepeatsWhatThePersonWrote() throws Exception {
        MockHttpServletResponse response =
                post("/api/perfiles", "{\"name\":\"clave-secreta-de-ana\",\"limits\":{}}", "\"3\"");

        assertThat(response.getContentAsString(StandardCharsets.UTF_8)).doesNotContain("clave-secreta");
        MockHttpServletResponse otherKind =
                post("/api/perfiles", "{\"name\":\"Cajero\",\"limits\":{\"discountPct\":\"clave-secreta\"}}", "\"3\"");
        assertThat(otherKind.getContentAsString(StandardCharsets.UTF_8)).doesNotContain("clave-secreta");
    }

    private void assertExample(MockHttpServletResponse response, String name) throws Exception {
        ObjectNode expected = (ObjectNode) example(name);
        JsonNode body = problem(
                response, expected.get("status").asInt(), expected.get("code").asString());
        ((ObjectNode) body).remove("traceId");
        expected.remove("traceId");
        assertThat(body).isEqualTo(expected);
    }

    private JsonNode example(String name) {
        return json.readTree(EXAMPLES.resolve(name + ".json").toFile());
    }

    private JsonNode problem(MockHttpServletResponse response, int status, String code) throws Exception {
        assertThat(response.getStatus()).isEqualTo(status);
        assertThat(response.getContentType()).startsWith("application/problem+json");
        JsonNode problem = json.readTree(response.getContentAsString(StandardCharsets.UTF_8));
        assertThat(problem.get("code").asString()).isEqualTo(code);
        assertThat(problem.get("traceId").asString()).matches("[0-9a-f]{32}");
        return problem;
    }

    private MockHttpServletResponse get(String path) throws Exception {
        return mvc.perform(MockMvcRequestBuilders.get(path)).andReturn().getResponse();
    }

    private MockHttpServletResponse post(String path, String body, String version) throws Exception {
        var request = MockMvcRequestBuilders.post(path)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        if (version != null) {
            request.header("If-Match", version);
        }
        return mvc.perform(request).andReturn().getResponse();
    }

    record Limits(@Min(0) @Max(100) Integer discountPct) {}

    /** Las mismas reglas que genera el contrato. */
    record Content(
            @NotNull @Pattern(regexp = "^\\s*\\S.*$") @Size(min = 1, max = 12)
            String name,

            @Pattern(regexp = "^[a-z0-9.-]{3,30}$") String user,
            @NotNull @Valid Limits limits,
            Set<UUID> branchIds,
            List<Limits> assignments) {}

    @RestController
    static class Controller {

        @PostMapping("/api/perfiles")
        void save(@RequestHeader("If-Match") @NotNull String version, @Valid @RequestBody Content content) {}

        @GetMapping("/api/personas")
        void list(@RequestParam @Min(1) @Max(100) int size) {}

        @GetMapping("/api/persona/{id}")
        void one(@PathVariable UUID id) {}

        @GetMapping("/api/regla/{rule}")
        void rule(@PathVariable String rule) {
            throw switch (rule) {
                case "campo" ->
                    BusinessException.invalid(
                            List.of(new FieldError("limits.discountPct", "OUT_OF_RANGE", "Entre 0 y 100.")));
                case "version" ->
                    BusinessException.changedByOther(
                            "PROFILE_VERSION_CONFLICT", "Beatriz Luna", Instant.parse("2027-02-03T15:20:00Z"));
                case "limite" -> BusinessException.beyondLimit("BEYOND_OWN_LIMIT", 3000);
                default -> new BusinessException(ErrorKind.NOT_FOUND, "NOT_FOUND");
            };
        }
    }
}
