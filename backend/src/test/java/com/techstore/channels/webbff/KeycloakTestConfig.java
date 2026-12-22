package com.techstore.channels.webbff;

import com.techstore.identity.H1Data;
import java.nio.file.Path;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.Base64;
import java.util.UUID;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.DynamicPropertyRegistrar;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.images.builder.Transferable;
import org.testcontainers.utility.MountableFile;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** Keycloak real con el realm del repositorio. Las cuentas, la clave de firma y el secreto solo sirven en la prueba. */
@TestConfiguration(proxyBeanMethods = false)
public class KeycloakTestConfig {

    public static final String PASSWORD = UUID.randomUUID().toString();

    /** Clave con la que firma este Keycloak: permite armar tokens que solo fallan en un dato. */
    public static final KeyPair SIGNING_KEY = rsaKey();

    private static final String SECRET = UUID.randomUUID().toString();
    private static final String ADMIN_SECRET = UUID.randomUUID().toString();

    @Bean
    GenericContainer<?> keycloakContainer() {
        return new GenericContainer<>("quay.io/keycloak/keycloak:26.8.2")
                .withCommand("start-dev", "--import-realm")
                .withCopyToContainer(Transferable.of(realm()), "/opt/keycloak/data/import/techstore-realm.json")
                // El tema del repositorio: las pruebas ven las mismas páginas que la tienda
                .withCopyToContainer(
                        MountableFile.forHostPath("../infra/keycloak/themes/techstore"),
                        "/opt/keycloak/themes/techstore")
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
            properties.add("techstore.keycloak-admin.secret", () -> ADMIN_SECRET);
        };
    }

    private static String realm() {
        ObjectNode realm = (ObjectNode) JsonMapper.shared()
                .readTree(Path.of("../infra/keycloak/realm-techstore.json").toFile());
        realm.get("clients").forEach(client -> {
            String clientId = client.get("clientId").asString();
            if ("techstore-web".equals(clientId)) {
                ((ObjectNode) client).put("secret", SECRET);
            } else if ("techstore-identity".equals(clientId)) {
                ((ObjectNode) client).put("secret", ADMIN_SECRET);
            }
        });
        ArrayNode users = realm.withArrayProperty("users");
        addUser(users, "ana", H1Data.ANA, true);
        addUser(users, "pedro", H1Data.PEDRO, false);
        ObjectNode key = ((ObjectNode) realm.get("components"))
                .putArray("org.keycloak.keys.KeyProvider")
                .addObject();
        ObjectNode config = key.put("name", "prueba").put("providerId", "rsa").putObject("config");
        config.putArray("priority").add("200");
        config.putArray("privateKey")
                .add(Base64.getEncoder().encodeToString(SIGNING_KEY.getPrivate().getEncoded()));
        return realm.toString();
    }

    private static void addUser(ArrayNode users, String name, UUID id, boolean enabled) {
        ObjectNode user = users.addObject();
        user.put("id", id.toString()).put("username", name).put("enabled", enabled);
        user.putArray("credentials").addObject().put("type", "password").put("value", PASSWORD);
    }

    public static KeyPair rsaKey() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            return generator.generateKeyPair();
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }
}
