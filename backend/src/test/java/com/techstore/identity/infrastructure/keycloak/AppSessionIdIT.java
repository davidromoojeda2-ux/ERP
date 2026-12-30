package com.techstore.identity.infrastructure.keycloak;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.KeycloakServer;
import com.techstore.channels.mobileapi.AppLogin;
import com.techstore.channels.webbff.TestBrowser;
import java.net.http.HttpResponse;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * Lo que la historia 2 da por hecho del {@code sid}, con Keycloak 26.8.4 real y el realm del repositorio: así una sesión
 * se une al equipo donde nació y sale con su nombre en la lista (specs/009, T045, research R12 y R16).
 */
class AppSessionIdIT {

    private static final String REALM = "techstore-sid";
    private static final String USERNAME = "lquispe";
    private static final String PASSWORD = UUID.randomUUID().toString();
    private static final String IDENTITY_SECRET = UUID.randomUUID().toString();

    private static String issuer;

    @BeforeAll
    static void start() {
        issuer = KeycloakServer.createRealm(REALM, realm());
    }

    @Test
    void R16_theAccessTokenOfTheAppCarriesTheSidAndKeepsItWhenRenewed() throws Exception {
        TestBrowser app = new TestBrowser(0);
        JsonNode first = login(app);
        JsonNode second = renew(app, first);
        JsonNode third = renew(app, second);

        assertThat(sidOf(first)).isNotBlank().hasSizeLessThanOrEqualTo(64); // identity.device_session.session_id
        assertThat(sidOf(second)).isEqualTo(sidOf(first));
        assertThat(sidOf(third)).isEqualTo(sidOf(first));
        // Si no cambiara el token, no se habría probado la renovación
        assertThat(Stream.of(first, second, third).map(AppSessionIdIT::accessToken))
                .doesNotHaveDuplicates();
    }

    @Test
    void R16_eachLoginIsAnotherSessionAlsoForTheSamePerson() throws Exception {
        assertThat(sidOf(login(new TestBrowser(0)))).isNotEqualTo(sidOf(login(new TestBrowser(0))));
    }

    @Test
    void R12_theSidIsTheIdThatTheServerReadsInTheAdministration() throws Exception {
        String tablet = sidOf(login(new TestBrowser(0)));
        String phone = sidOf(login(new TestBrowser(0)));

        assertThat(sessionsInTheAdministration()).contains(tablet, phone);
    }

    private static JsonNode login(TestBrowser browser) throws Exception {
        return new AppLogin(issuer).tokens(browser, USERNAME, PASSWORD);
    }

    private static JsonNode renew(TestBrowser browser, JsonNode tokens) throws Exception {
        HttpResponse<String> response = browser.post(
                issuer + "/protocol/openid-connect/token",
                Map.of(
                        "grant_type",
                        "refresh_token",
                        "client_id",
                        "techstore-app",
                        "refresh_token",
                        tokens.get("refresh_token").asString()));
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return JsonMapper.shared().readTree(response.body());
    }

    private static String accessToken(JsonNode tokens) {
        return tokens.get("access_token").asString();
    }

    /** El que recibe el servidor en cada solicitud, no el de identidad. */
    private static String sidOf(JsonNode tokens) {
        byte[] claims = Base64.getUrlDecoder().decode(accessToken(tokens).split("\\.")[1]);
        return JsonMapper.shared().readTree(claims).path("sid").asString("");
    }

    /** Con la cuenta y los permisos que usa el servidor. */
    private static List<String> sessionsInTheAdministration() {
        LinkedMultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", "techstore-identity");
        form.add("client_secret", IDENTITY_SECRET);
        String token = accessToken(RestClient.create()
                .post()
                .uri(issuer + "/protocol/openid-connect/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(JsonNode.class));
        RestClient admin = RestClient.builder()
                .baseUrl(KeycloakServer.url() + "/admin/realms/" + REALM)
                .defaultHeader("Authorization", "Bearer " + token)
                .build();
        String user = admin.get()
                .uri("/users?exact=true&username=" + USERNAME)
                .retrieve()
                .body(JsonNode.class)
                .at("/0/id")
                .asString();
        return admin.get()
                .uri("/users/" + user + "/sessions")
                .retrieve()
                .body(JsonNode.class)
                .valueStream()
                .map(session -> session.get("id").asString())
                .toList();
    }

    private static ObjectNode realm() {
        ObjectNode realm = KeycloakServer.repositoryRealm();
        realm.get("clients").forEach(client -> {
            if ("techstore-identity".equals(client.get("clientId").asString())) {
                ((ObjectNode) client).put("secret", IDENTITY_SECRET);
            }
        });
        ArrayNode users = realm.withArrayProperty("users");
        ObjectNode user = users.addObject().put("username", USERNAME).put("enabled", true);
        user.putArray("credentials")
                .addObject()
                .put("type", "password")
                .put("value", PASSWORD)
                .put("temporary", false);
        return realm;
    }
}
