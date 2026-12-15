package com.techstore.channels.webbff;

import java.nio.file.Path;
import java.time.Duration;
import java.util.UUID;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.DynamicPropertyRegistrar;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.images.builder.Transferable;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/** Keycloak real con el realm del repositorio. La cuenta y el secreto se crean solo para la prueba. */
@TestConfiguration(proxyBeanMethods = false)
public class KeycloakTestConfig {

    public static final String PASSWORD = UUID.randomUUID().toString();
    private static final String SECRET = UUID.randomUUID().toString();

    @Bean
    GenericContainer<?> keycloakContainer() {
        return new GenericContainer<>("quay.io/keycloak/keycloak:26.8.2")
                .withCommand("start-dev", "--import-realm")
                .withCopyToContainer(Transferable.of(realm()), "/opt/keycloak/data/import/techstore-realm.json")
                .withExposedPorts(8080)
                .waitingFor(Wait.forHttp("/realms/techstore").forPort(8080))
                .withStartupTimeout(Duration.ofMinutes(4));
    }

    @Bean
    DynamicPropertyRegistrar keycloakProperties(GenericContainer<?> keycloakContainer) {
        return properties -> {
            properties.add(
                    "techstore.web.issuer",
                    () -> "http://localhost:" + keycloakContainer.getMappedPort(8080) + "/realms/techstore");
            properties.add("techstore.web.client-secret", () -> SECRET);
        };
    }

    private static String realm() {
        ObjectNode realm = (ObjectNode) JsonMapper.shared()
                .readTree(Path.of("../infra/keycloak/realm-techstore.json").toFile());
        realm.get("clients").forEach(client -> {
            if (client.get("clientId").asString().equals("techstore-web")) {
                ((ObjectNode) client).put("secret", SECRET);
            }
        });
        ObjectNode ana = realm.putArray("users").addObject();
        ana.put("id", "01940000-0000-7000-8000-000000000201")
                .put("username", "ana")
                .put("enabled", true);
        ana.putArray("credentials").addObject().put("type", "password").put("value", PASSWORD);
        return realm.toString();
    }
}
