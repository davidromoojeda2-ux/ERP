package com.techstore.channels.webbff;

import com.techstore.KeycloakServer;
import com.techstore.identity.H1Data;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.UUID;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.test.context.DynamicPropertyRegistrar;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** El Keycloak de la corrida con el realm del repositorio. Las cuentas, la clave de firma y el secreto solo sirven en la prueba. */
@TestConfiguration(proxyBeanMethods = false)
public class KeycloakTestConfig {

    public static final String PASSWORD = UUID.randomUUID().toString();

    /** Clave con la que firma este Keycloak: permite armar tokens que solo fallan en un dato. */
    public static final KeyPair SIGNING_KEY = rsaKey();

    private static final String SECRET = UUID.randomUUID().toString();
    private static final String ADMIN_SECRET = UUID.randomUUID().toString();
    private static final String CODE_CHECK_SECRET = UUID.randomUUID().toString();

    @Bean
    DynamicPropertyRegistrar keycloakProperties() {
        return properties -> {
            properties.add("techstore.web.issuer", () -> Realm.ISSUER);
            properties.add("techstore.web.client-secret", () -> SECRET);
            properties.add("techstore.keycloak-admin.secret", () -> ADMIN_SECRET);
            properties.add("techstore.keycloak-admin.code-check-secret", () -> CODE_CHECK_SECRET);
        };
    }

    /** Se crea una vez, la primera vez que una prueba lo pide. */
    private static final class Realm {
        static final String ISSUER = KeycloakServer.createRealm("techstore", realm());
    }

    private static ObjectNode realm() {
        ObjectNode realm = KeycloakServer.repositoryRealm();
        realm.get("clients").forEach(client -> {
            String clientId = client.get("clientId").asString();
            if ("techstore-web".equals(clientId)) {
                ((ObjectNode) client).put("secret", SECRET);
            } else if ("techstore-identity".equals(clientId)) {
                ((ObjectNode) client).put("secret", ADMIN_SECRET);
            } else if ("techstore-code-check".equals(clientId)) {
                ((ObjectNode) client).put("secret", CODE_CHECK_SECRET);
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
        return realm;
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
