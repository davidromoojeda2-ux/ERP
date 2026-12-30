package com.techstore;

import java.nio.file.Path;
import java.time.Duration;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.utility.MountableFile;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/**
 * Un solo Keycloak para toda la corrida: cada uno ocupa cerca de 500 MB. Quien necesite cuentas o claves propias crea su
 * realm con otro nombre y queda aislado. Se apaga solo al terminar la corrida (Testcontainers).
 */
public final class KeycloakServer {

    private static final String ADMIN_PASSWORD = UUID.randomUUID().toString();
    private static final String URL = start();

    /** Un cliente nombra su flujo por identificador, que no se repite entre los realms de un mismo servidor. */
    private static final String CODE_FLOW = "7c0e2f5e-5a0c-4a53-9a55-0c8c0de00009";

    private KeycloakServer() {}

    public static String url() {
        return URL;
    }

    public static String issuer(String realm) {
        return URL + "/realms/" + realm;
    }

    /** El realm del repositorio, para agregarle las cuentas y los secretos de la prueba. */
    public static ObjectNode repositoryRealm() {
        return (ObjectNode) JsonMapper.shared()
                .readTree(Path.of("../infra/keycloak/realm-techstore.json").toFile());
    }

    /** Lo crea con ese nombre y devuelve su emisor. */
    public static String createRealm(String name, ObjectNode realm) {
        RestClient.create()
                .post()
                .uri(URL + "/admin/realms")
                .header("Authorization", "Bearer " + adminToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(realm.put("realm", name)
                        .toString()
                        .replace(CODE_FLOW, UUID.randomUUID().toString()))
                .retrieve()
                .toBodilessEntity();
        return issuer(name);
    }

    /** Administrador de todo el servidor. */
    public static String adminToken() {
        LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "password");
        form.add("client_id", "admin-cli");
        form.add("username", "admin");
        form.add("password", ADMIN_PASSWORD);
        return RestClient.create()
                .post()
                .uri(issuer("master") + "/protocol/openid-connect/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(JsonNode.class)
                .get("access_token")
                .asString();
    }

    @SuppressWarnings("resource") // Lo cierra Testcontainers al terminar la corrida
    private static String start() {
        GenericContainer<?> keycloak = new GenericContainer<>("quay.io/keycloak/keycloak:26.8.4")
                .withEnv("KC_BOOTSTRAP_ADMIN_USERNAME", "admin")
                .withEnv("KC_BOOTSTRAP_ADMIN_PASSWORD", ADMIN_PASSWORD)
                .withCommand("start-dev")
                // El tema del repositorio: las pruebas ven las mismas páginas que la tienda
                .withCopyToContainer(
                        MountableFile.forHostPath("../infra/keycloak/themes/techstore"),
                        "/opt/keycloak/themes/techstore")
                .withExposedPorts(8080)
                .waitingFor(Wait.forHttp("/realms/master").forPort(8080))
                .withStartupTimeout(Duration.ofMinutes(4));
        keycloak.start();
        return "http://localhost:" + keycloak.getMappedPort(8080);
    }
}
