package com.techstore.channels.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import java.io.IOException;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.web.servlet.mvc.method.RequestMappingInfoHandlerMapping;

/** ADR-004, control 2: lo que no tiene cadena propia se niega. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class DefaultDenyIT {

    /** Prefijos con cadena propia según ADR-004. */
    private static final List<String> PREFIXES = List.of("/api/", "/mobile/", "/sync/", "/webhooks/");

    /** {@code /error} solo atiende el despacho interno; {@code /health/**} lo agrega Actuator y queda negado. */
    private static final Set<String> INTERNAL = Set.of("/health", "/health/**", "/error");

    @LocalServerPort
    int port;

    @Autowired
    ApplicationContext context;

    @Test
    void healthAnswersWithoutDetails() throws IOException, InterruptedException {
        HttpResponse<String> response = new HttpProbe(port).get("/health");

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).isEqualTo("{\"status\":\"UP\"}");
    }

    @ParameterizedTest
    @CsvSource({
        "GET, /",
        "GET, /no-prevista",
        "POST, /no-prevista",
        "GET, /error",
        "GET, /sync/no-prevista",
        "POST, /webhooks/no-prevista",
        "GET, /health/db",
        "GET, /actuator",
        "GET, /login"
    })
    void everythingElseIsDenied(String method, String path) throws IOException, InterruptedException {
        HttpProbe probe = new HttpProbe(port);
        for (String credential : List.of("Bearer x.y.z", "Basic dXNlcjp1c2Vy")) {
            HttpResponse<String> response =
                    probe.send(method, path, "", "Authorization", credential, "Cookie", "SESSION=x");

            assertThat(response.statusCode()).isEqualTo(403);
            assertThat(response.headers().firstValue("content-type")).hasValue("application/problem+json");
            assertThat(response.headers().firstValue("set-cookie")).isEmpty();
            assertThat(response.body()).contains("\"code\":\"FORBIDDEN\"", "\"traceId\":\"");
        }
    }

    @Test
    void everyRouteHasAnAdr004Prefix() {
        List<String> routes = context.getBeansOfType(RequestMappingInfoHandlerMapping.class).values().stream()
                .flatMap(mapping -> mapping.getHandlerMethods().keySet().stream())
                .flatMap(info -> info.getPatternValues().stream())
                .toList();

        assertThat(routes).contains("/health", "/error");
        assertThat(routes)
                .allMatch(route -> INTERNAL.contains(route) || PREFIXES.stream().anyMatch(route::startsWith));
    }

    @Test
    void thereIsNoDefaultUser() {
        assertThat(context.getBeansOfType(UserDetailsService.class)).isEmpty();
    }
}
