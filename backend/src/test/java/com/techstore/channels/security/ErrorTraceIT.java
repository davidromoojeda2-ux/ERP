package com.techstore.channels.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import com.techstore.ContainersTestConfig;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.web.Calls;
import jakarta.servlet.Filter;
import java.io.IOException;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.core.annotation.Order;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Cada error trae un código para ubicar su registro, sin datos personales ni credenciales (H1-E25, FR-015). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, ErrorTraceIT.FailingRoutes.class, ErrorTraceIT.FailingController.class})
@ExtendWith(OutputCaptureExtension.class)
class ErrorTraceIT {

    private static final String[] PRIVATE = {
        "Ana", "Torres", "45678912", "clave-secreta", "sesion-secreta", "token-secreto", "pin-secreto"
    };

    @LocalServerPort
    int port;

    @Autowired
    JsonMapper json;

    @Test
    void H1_E25_unexpectedErrorBringsACodeThatFindsItsRecord(CapturedOutput output) throws Exception {
        HttpResponse<String> response = new HttpProbe(port)
                .send(
                        "POST",
                        "/api/pruebas/Ana/falla?dni=45678912",
                        "{\"pin\":\"pin-secreto\"}",
                        "Content-Type",
                        "application/json",
                        "Authorization",
                        "Bearer token-secreto",
                        "Cookie",
                        "SESSION=sesion-secreta");

        JsonNode problem = problem(response, 500, "INTERNAL_ERROR");
        String record = output.getAll()
                .lines()
                .filter(line -> line.contains(problem.get("traceId").asString()))
                .reduce("", (a, b) -> a + "\n" + b);
        assertThat(record)
                .contains("IllegalStateException", "SecurityException", "FailingController.fail")
                .contains("POST /api/pruebas/{name}/falla 500");
        assertThat(output.getAll()).doesNotContain(PRIVATE);
        assertThat(response.body()).doesNotContain(PRIVATE).doesNotContain("Exception");
    }

    @Test
    void H1_E25_failureOutsideControllersAlsoBringsItsCode(CapturedOutput output) throws Exception {
        HttpResponse<String> response = new HttpProbe(port).get("/api/pruebas/ok", "X-Falla", "clave-secreta");

        String traceId = problem(response, 500, "INTERNAL_ERROR").get("traceId").asString();
        assertThat(output.getAll()).contains(traceId, "IllegalStateException").doesNotContain(PRIVATE);
    }

    @Test
    void FR_015_serverCreatesADifferentCodeForEachRequest() throws Exception {
        String sent = "0af7651916cd43dd8448eb211c80319c";
        String[] headers = {"traceparent", "00-" + sent + "-b7ad6b7169203331-01", "X-Trace-Id", sent};
        HttpProbe probe = new HttpProbe(port);

        String first = problem(probe.get("/api/pruebas/nada", headers), 404, "NOT_FOUND")
                .get("traceId")
                .asString();
        String second = problem(probe.get("/api/pruebas/nada", headers), 404, "NOT_FOUND")
                .get("traceId")
                .asString();

        assertThat(first).isNotEqualTo(sent).isNotEqualTo(second);
    }

    @Test
    void FR_015_successfulRequestsAreAlsoRecorded(CapturedOutput output) throws Exception {
        assertThat(new HttpProbe(port).get("/api/pruebas/ok").statusCode()).isEqualTo(200);

        // El registro se escribe justo después de responder
        await().atMost(Duration.ofSeconds(5))
                .untilAsserted(() ->
                        assertThat(output.getAll()).containsPattern("[0-9a-f]{32}.*GET /api/pruebas/ok 200 \\d+ ms"));
    }

    @ParameterizedTest
    @CsvSource({"FORBIDDEN, 403", "NOT_FOUND, 404", "CONFLICT, 409", "INVALID, 422"})
    void businessErrorsKeepTheirCode(String kind, int status) throws Exception {
        problem(new HttpProbe(port).get("/api/pruebas/negocio/" + kind), status, "PRUEBA_" + kind);
    }

    @ParameterizedTest
    @CsvSource({
        "GET, /api/pruebas/sin-permiso, 403, FORBIDDEN",
        "DELETE, /api/pruebas/ok, 405, METHOD_NOT_ALLOWED",
        "GET, /api/pruebas/negocio/Ana, 404, NOT_FOUND",
        "GET, /api//pruebas, 400, BAD_REQUEST"
    })
    void frameworkErrorsUseTheSameFormat(String method, String path, int status, String code, CapturedOutput output)
            throws Exception {
        HttpResponse<String> response = new HttpProbe(port).send(method, path, "");

        assertThat(problem(response, status, code).has("detail")).isFalse();
        assertThat(output.getAll()).doesNotContain(PRIVATE);
    }

    private JsonNode problem(HttpResponse<String> response, int status, String code) {
        assertThat(response.statusCode()).isEqualTo(status);
        assertThat(response.headers().firstValue("content-type")).hasValue("application/problem+json");
        JsonNode problem = json.readTree(response.body());
        assertThat(problem.get("type").asString()).isEqualTo("about:blank");
        assertThat(problem.get("title").asString()).isNotBlank();
        assertThat(problem.get("status").asInt()).isEqualTo(status);
        assertThat(problem.get("code").asString()).isEqualTo(code);
        assertThat(problem.get("traceId").asString()).matches("[0-9a-f]{32}");
        assertThat(problem.has("instance")).isFalse();
        return problem;
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class FailingRoutes {

        @Bean
        @Order(1)
        SecurityFilterChain testRoutes(HttpSecurity http) {
            return http.securityMatcher("/api/pruebas/**")
                    .authorizeHttpRequests(requests -> requests.anyRequest().permitAll())
                    .csrf(csrf -> csrf.disable())
                    .build();
        }

        @Bean
        Filter failingFilter() {
            return (request, response, chain) -> {
                if (((jakarta.servlet.http.HttpServletRequest) request).getHeader("X-Falla") != null
                        && request.getDispatcherType() == jakarta.servlet.DispatcherType.REQUEST) {
                    throw new IllegalStateException("Ana Torres, clave-secreta");
                }
                chain.doFilter(request, response);
            };
        }
    }

    /** Estas direcciones de ejemplo no piden ingreso; en el código real, {@code PermissionDeclaredTest} no lo permite. */
    interface OpenToAll {
        @PreAuthorize("permitAll()")
        void execute();
    }

    @RestController
    static class FailingController {

        @PostMapping("/api/pruebas/{name}/falla")
        @Calls(OpenToAll.class)
        void fail(@PathVariable String name, @RequestBody Map<String, String> body) throws IOException {
            throw new IllegalStateException(
                    name + " Torres 45678912 " + body, new SecurityException("clave-secreta de Ana"));
        }

        @GetMapping("/api/pruebas/ok")
        @Calls(OpenToAll.class)
        String ok() {
            return "ok";
        }

        @GetMapping("/api/pruebas/sin-permiso")
        @Calls(OpenToAll.class)
        void denied() {
            throw new AccessDeniedException("Ana Torres");
        }

        @GetMapping("/api/pruebas/negocio/{kind}")
        @Calls(OpenToAll.class)
        void business(@PathVariable ErrorKind kind) {
            throw new BusinessException(kind, "PRUEBA_" + kind);
        }
    }
}
