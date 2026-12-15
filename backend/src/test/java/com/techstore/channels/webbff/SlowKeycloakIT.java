package com.techstore.channels.webbff;

import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import com.techstore.ContainersTestConfig;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** Un Keycloak que acepta la conexión y no contesta no debe ocupar los hilos del servidor. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class SlowKeycloakIT {

    private static final AtomicInteger CHECKS = new AtomicInteger();
    private static final CountDownLatch END = new CountDownLatch(1);
    private static HttpServer keycloak;

    @LocalServerPort
    int port;

    @DynamicPropertySource
    static void start(DynamicPropertyRegistry properties) throws IOException {
        keycloak = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        keycloak.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        keycloak.createContext("/realms/techstore", exchange -> {
            if (exchange.getRequestURI().getPath().endsWith("/token")) {
                try {
                    END.await();
                } catch (InterruptedException stop) {
                    Thread.currentThread().interrupt();
                }
            } else {
                CHECKS.incrementAndGet();
                exchange.sendResponseHeaders(200, -1);
            }
            exchange.close();
        });
        keycloak.start();
        String issuer = "http://localhost:" + keycloak.getAddress().getPort() + "/realms/techstore";
        properties.add("techstore.web.issuer", () -> issuer);
    }

    @AfterAll
    static void stop() {
        END.countDown();
        keycloak.stop(0);
    }

    @Test
    void R16_aLoginThatKeycloakDoesNotFinishGoesBackToTheWeb() throws Exception {
        TestBrowser browser = new TestBrowser(port);
        String login = browser.get("/oauth2/authorization/keycloak")
                .headers()
                .firstValue("location")
                .orElseThrow();
        Matcher state = Pattern.compile("[?&]state=([^&]+)").matcher(login);
        assertThat(state.find()).isTrue();

        Instant start = Instant.now();
        HttpResponse<String> response =
                browser.get("/login/oauth2/code/keycloak?code=inventado&state=" + state.group(1));

        assertThat(response.headers().firstValue("location"))
                .hasValue("http://localhost:4200/ingreso?error=LOGIN_FAILED");
        assertThat(Duration.between(start, Instant.now())).isLessThan(Duration.ofSeconds(10));
    }

    @Test
    void R16_manyVisitsAskKeycloakOnce() throws Exception {
        int before = CHECKS.get();
        for (int visit = 0; visit < 10; visit++) {
            new TestBrowser(port).get("/oauth2/start");
        }
        assertThat(CHECKS.get() - before).isLessThanOrEqualTo(1);
    }
}
