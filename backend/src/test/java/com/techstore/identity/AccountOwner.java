package com.techstore.identity;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.KeycloakServer;
import com.techstore.channels.mobileapi.AppLogin;
import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.TestBrowser;
import com.techstore.identity.infrastructure.keycloak.TotpCodes;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import javax.sql.DataSource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** Una persona nueva en Keycloak y en el ERP, que cuida su propia cuenta como lo haría en su navegador y en su celular. */
public final class AccountOwner {

    private static final String WEB = "http://localhost:4200";

    public final UUID id = UUID.randomUUID();
    public final UUID sub = UUID.randomUUID();
    public final String username = "p" + sub.toString().substring(0, 8);
    public String password = "Mesa-larga-2027";
    /** El de su celular conectado, o {@code null}. */
    public String phone;

    private final String issuer;
    private final Set<String> usedCodes = new HashSet<>();

    /** @param profileKey su perfil en Centro, o en todas las sucursales si es el Administrador */
    public AccountOwner(DataSource dataSource, String issuer, String profileKey, boolean withPhone, boolean temporary) {
        this.issuer = issuer;
        ObjectNode user = JsonMapper.shared().createObjectNode();
        user.put("id", sub.toString()).put("username", username).put("enabled", true);
        if (temporary) {
            // La importación no crea el aviso pendiente a partir de la contraseña temporal
            user.putArray("requiredActions").add("UPDATE_PASSWORD");
        }
        ArrayNode credentials = user.putArray("credentials");
        credentials.addObject().put("type", "password").put("value", password).put("temporary", temporary);
        if (withPhone) {
            phone = UUID.randomUUID().toString().replace("-", "").substring(0, 20);
            credentials
                    .addObject()
                    .put("type", "otp")
                    .put("userLabel", "Celular")
                    .put("createdDate", Instant.now().minusSeconds(3_600).toEpochMilli())
                    .put("secretData", "{\"value\":\"" + phone + "\"}")
                    .put(
                            "credentialData",
                            "{\"subType\":\"totp\",\"period\":30,\"digits\":6,\"counter\":0,\"algorithm\":\"HmacSHA1\"}");
        }
        ObjectNode request = JsonMapper.shared().createObjectNode().put("ifResourceExists", "FAIL");
        request.putArray("users").add(user);
        RestClient.create()
                .post()
                .uri(admin("/partialImport"))
                .header("Authorization", "Bearer " + KeycloakServer.adminToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .toBodilessEntity();
        JdbcClient db = JdbcClient.create(dataSource);
        db.sql("""
                        insert into identity.app_user (id, keycloak_sub, username, display_name, search_key, status,
                            phone_connected_at)
                        values (:id, :sub, :username, 'Persona de prueba', :username, 'ACTIVO',
                            case when :phone then now() - interval '1 hour' end)
                        """)
                .param("id", id)
                .param("sub", sub)
                .param("username", username)
                .param("phone", withPhone)
                .update();
        db.sql("""
                        insert into identity.user_profile (id, user_id, profile_id, branch_id)
                        select uuidv7(), :id, p.id, case when p.code = 'ADMIN' then null else b.id end
                        from identity.profile p, identity.branch b
                        where p.name_key = :profile and b.name = 'Centro'
                        """).param("id", id).param("profile", profileKey).update();
    }

    /** Un código de su celular que todavía no usó: Keycloak acepta también el anterior y el siguiente. */
    public String code() throws InterruptedException {
        while (true) {
            Instant now = Instant.now();
            for (int seconds : new int[] {-30, 0, 30}) {
                String code = TotpCodes.at(phone, now.plusSeconds(seconds));
                if (usedCodes.add(phone + code)) {
                    return code;
                }
            }
            Thread.sleep(1_000);
        }
    }

    /** Los identificadores de sus celulares en Keycloak, del primero al último. */
    public List<String> phones() {
        List<JsonNode> found = new ArrayList<>();
        get("/users/" + sub + "/credentials").forEach(credential -> {
            if ("otp".equals(credential.path("type").asString())) {
                found.add(credential);
            }
        });
        return found.stream()
                .sorted(Comparator.comparingLong(
                        (JsonNode p) -> p.path("createdDate").asLong()))
                .map(p -> p.path("id").asString())
                .toList();
    }

    /** Alguien los borró en Keycloak sin que el ERP se entere. */
    public void losePhones() {
        for (String id : phones()) {
            RestClient.create()
                    .delete()
                    .uri(admin("/users/" + sub + "/credentials/" + id))
                    .header("Authorization", "Bearer " + KeycloakServer.adminToken())
                    .retrieve()
                    .toBodilessEntity();
        }
    }

    private JsonNode get(String path) {
        return RestClient.create()
                .get()
                .uri(admin(path))
                .header("Authorization", "Bearer " + KeycloakServer.adminToken())
                .retrieve()
                .body(JsonNode.class);
    }

    private String admin(String path) {
        return KeycloakServer.url() + "/admin" + issuer.substring(issuer.indexOf("/realms/")) + path;
    }

    /** Un token de la app, en otro teléfono. */
    public String app(int port) throws Exception {
        AppLogin login = new AppLogin(issuer);
        TestBrowser browser = new TestBrowser(port);
        return (phone == null
                        ? login.tokens(browser, username, password)
                        : login.tokens(browser, username, password, code()))
                .path("access_token")
                .asString();
    }

    /** Entra al ERP en un navegador nuevo. */
    public Web web(int port) throws Exception {
        Web web = new Web(port);
        HttpResponse<String> after = web.typeCredentials();
        if (after.statusCode() == 200 && after.body().contains("name=\"otp\"")) {
            after = web.follow(web.pages.fill(after, Map.of("otp", code())));
        }
        assertThat(after.statusCode()).as(AccountPages.text(after)).isEqualTo(302);
        assertThat(AccountPages.location(after)).isEqualTo(WEB + "/");
        return web;
    }

    /** Su navegador, con la sesión del ERP y la de Keycloak. */
    public final class Web {

        public final TestBrowser browser;
        public final AccountPages pages;

        public Web(int port) {
            browser = new TestBrowser(port);
            pages = new AccountPages(browser, issuer);
        }

        /** Hasta la página que sigue a la contraseña, o ya dentro del ERP. */
        public HttpResponse<String> typeCredentials() throws Exception {
            HttpResponse<String> login = follow(browser.get("/oauth2/start"));
            return follow(pages.fill(login, Map.of("username", username, "password", password)));
        }

        /** Entra con una acción agregada a mano: tras la contraseña se queda en «Crea tu contraseña nueva». */
        public HttpResponse<String> loginLeftHalfway() throws Exception {
            String keycloak = AccountPages.location(browser.get("/oauth2/start"));
            while (!keycloak.contains("/protocol/openid-connect/auth")) {
                keycloak = AccountPages.location(browser.get(keycloak));
            }
            HttpResponse<String> login = browser.get(keycloak + "&kc_action=UPDATE_PASSWORD");
            return follow(pages.fill(login, Map.of("username", username, "password", password)));
        }

        /** Sigue también los regresos al ERP, hasta una página o hasta la pantalla de la web. */
        public HttpResponse<String> follow(HttpResponse<String> response) throws Exception {
            HttpResponse<String> current = response;
            while (current.statusCode() == 302 && !isScreen(AccountPages.location(current))) {
                current = browser.get(AccountPages.location(current));
            }
            return current;
        }

        private boolean isScreen(String to) {
            return to.startsWith(WEB) && !to.contains("/oauth2/");
        }

        public int me() throws Exception {
            return browser.get("/api/me").statusCode();
        }

        public HttpResponse<String> post(String path, String json) throws Exception {
            return browser.postJson(path, json);
        }

        /** Abre la página de ingreso con la dirección que dio el servidor. */
        public HttpResponse<String> open(HttpResponse<String> step) throws Exception {
            assertThat(step.statusCode()).as(step.body()).isEqualTo(200);
            return pages.open(JsonMapper.shared()
                    .readTree(step.body())
                    .path("continueUrl")
                    .asString());
        }

        /** Cambia su contraseña de principio a fin, sin volver a preguntar nada al ERP. */
        public void changePassword(String fresh) throws Exception {
            Thread.sleep(1_100);
            HttpResponse<String> page = open(post("/api/me/password/start", ""));
            page = pages.fill(page, Map.of("password", password));
            if (page.body().contains("name=\"otp\"")) {
                page = pages.fill(page, Map.of("otp", code()));
            }
            HttpResponse<String> back = follow(pages.newPassword(page, fresh));
            assertThat(AccountPages.location(back)).isEqualTo(WEB + "/mi-cuenta/listo");
            password = fresh;
        }

        /** Conecta un celular nuevo en esa página y devuelve su secreto. */
        public String connect(HttpResponse<String> page) throws Exception {
            String secret = AccountPages.hidden(page, "totpSecret");
            assertThat(secret).as(AccountPages.text(page)).isNotNull();
            String code = TotpCodes.now(secret);
            usedCodes.add(secret + code);
            HttpResponse<String> back = follow(pages.phone(page, code));
            assertThat(back.statusCode()).as(AccountPages.text(back)).isEqualTo(302);
            return secret;
        }

        public HttpResponse<String> startPhone(String code) throws Exception {
            return post("/api/me/phone/start", code == null ? "{}" : "{\"code\":\"" + code + "\"}");
        }

        public HttpResponse<String> turnOff(String code) throws Exception {
            return post("/api/me/phone/disconnect", "{\"code\":\"" + code + "\"}");
        }

        public void assertSignedOut() throws Exception {
            assertThat(me()).isEqualTo(401);
        }

        public HttpResponse<String> settle() throws Exception {
            return post("/api/me/account-changes/settle", "");
        }

        public void assertSettled(String... changes) throws Exception {
            HttpResponse<String> settled = settle();
            assertThat(settled.statusCode()).as(settled.body()).isEqualTo(200);
            assertThat(JsonMapper.shared()
                            .readTree(settled.body())
                            .path("changes")
                            .valueStream()
                            .map(JsonNode::asString))
                    .containsExactly(changes);
        }

        /** Copia una dirección de Keycloak escrita a mano, sin pasar por Mi cuenta. */
        public HttpResponse<String> connectPhoneByHand() throws Exception {
            return pages.connectPhone();
        }
    }

    public static int appMe(int port, String token) throws Exception {
        return new HttpProbe(port)
                .get("/mobile/me", "Authorization", "Bearer " + token)
                .statusCode();
    }
}
