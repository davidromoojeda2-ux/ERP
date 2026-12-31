package com.techstore.identity.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.mobileapi.TestTokens;
import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.AdminWeb;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.AccountProvider.AccountState;
import com.techstore.identity.application.port.out.AccountProvider.CredentialChange;
import com.techstore.identity.application.port.out.AccountProvider.CredentialKind;
import com.techstore.identity.application.port.out.AccountProvider.Lock;
import com.techstore.identity.application.port.out.PhoneCodes;
import com.techstore.identity.domain.account.ConnectedPhone;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Mi cuenta responde lo que dicen los contratos de la web y de la app, también sus errores (T097, CU-08). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class MyAccountContractTest {

    private static final UUID ELENA = H1Data.id("210");
    private static final UUID BEATRIZ = H1Data.id("211");
    private static final UUID RAUL = H1Data.id("213");
    private static final String CODE = "{\"code\":\"123456\"}";
    private static final BusinessException DOWN =
            new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE");

    @LocalServerPort
    int port;

    @Value("${techstore.web.issuer}")
    String issuer;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    SessionRepository<?> sessions;

    @MockitoBean
    AccountProvider accounts;

    @MockitoBean
    PhoneCodes codes;

    private final ConnectedPhone phone =
            new ConnectedPhone(UUID.randomUUID(), Instant.now().minusSeconds(3_600));
    private OpenApiContract contract;
    private AdminWeb web;
    private String raul;

    @BeforeEach
    void load() throws Exception {
        contract = OpenApiContract.load("admin-api.yaml");
        web = new AdminWeb(port, sessions);
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
        raul = web.session(RAUL, Instant.now().minusSeconds(5), "sid-raul");
        when(accounts.phones(any())).thenReturn(List.of(phone));
        when(accounts.stateOf(any())).thenReturn(Optional.of(new AccountState(null, List.of())));
        when(codes.isValid(anyString(), eq("123456"))).thenReturn(true);
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
    }

    @Test
    void CU08_E34_readingFollowsTheContract() throws Exception {
        for (UUID sub : List.of(ELENA, BEATRIZ, RAUL)) {
            HttpResponse<String> response = web.get(web.session(sub), "/api/me/account");
            follows("getMyAccount", response, 200);
            assertThat(response.headers().firstValue("cache-control")).contains("no-store");
        }
        JsonNode elena = body(web.get(web.session(ELENA), "/api/me/account"));
        assertThat(elena).isEqualTo(example("account-elena.json"));
        follows("getMyAccount", web.get("", "/api/me/account"), 401);
    }

    /** E34: solo lo que hoy le sirve. */
    @Test
    void CU08_E34_aClosedBranchOrAnInactiveProfileIsNotShown() throws Exception {
        String session = web.session(RAUL);
        db.sql("update identity.branch set status = 'INACTIVO' where name = 'Centro'")
                .update();
        JsonNode profile = body(web.get(session, "/api/me/account")).at("/profiles/0");
        assertThat(profile.path("branches").valueStream().map(JsonNode::asString))
                .containsExactly("Miraflores", "San Isidro");

        db.sql("update identity.profile set status = 'INACTIVO' where name_key = 'gerente'")
                .update();
        assertThat(body(web.get(session, "/api/me/account")).path("profiles")).isEmpty();
    }

    @Test
    void startingAPasswordChangeFollowsTheContract() throws Exception {
        HttpResponse<String> response = post("/password/start", "");

        follows("startMyPasswordChange", response, 200);
        assertThat(body(response).path("continueUrl").asString())
                .startsWith(issuer + "/protocol/openid-connect/auth?client_id=techstore-web-account&")
                .contains(
                        "kc_action=UPDATE_PASSWORD",
                        "code_challenge_method=S256",
                        "redirect_uri=http%3A%2F%2Flocalhost%3A4200%2Flogin%2Foauth2%2Faccount");
        assertThat(response.headers().firstValue("cache-control")).contains("no-store");
    }

    @Test
    void connectingAPhoneFollowsTheContract() throws Exception {
        follows("startMyPhoneConnection", post("/phone/start", CODE), 200);
        follows("startMyPhoneConnection", post("/phone/start", "{}"), 422);
        follows("startMyPhoneConnection", post("/phone/start", "{\"code\":\"12345a\"}"), 422);
        follows("startMyPhoneConnection", post("/phone/start", "{\"code\":\"999999\"}"), 422);
        follows("startMyPhoneConnection", post("/phone/start", "{\"codigo\":\"123456\"}"), 422);
        follows("startMyPhoneConnection", post("/phone/start", "["), 400);
        lock();
        follows("startMyPhoneConnection", post("/phone/start", CODE), 429);
        when(accounts.phones(any())).thenThrow(DOWN);
        follows("startMyPhoneConnection", post("/phone/start", CODE), 503);
    }

    @Test
    void whoOpenedHisSessionBeforeThisVersionSignsInAgain() throws Exception {
        String old = web.session(RAUL);

        follows("startMyPhoneConnection", web.send("POST", old, "/api/me/phone/start", CODE), 401);
    }

    @Test
    void turningTheCodeOffFollowsTheContract() throws Exception {
        follows("disconnectMyPhone", post("/phone/disconnect", "{}"), 422);
        follows("disconnectMyPhone", post("/phone/disconnect", "{\"code\":\"999999\"}"), 422);
        follows("disconnectMyPhone", web.send("POST", web.session(ELENA), "/api/me/phone/disconnect", CODE), 409);
        doThrow(DOWN).when(accounts).removePhone(any(), any());
        follows("disconnectMyPhone", post("/phone/disconnect", CODE), 503);
        assertThat(body(web.get(raul, "/api/me/account")).at("/phone/connected").asBoolean())
                .as("si Keycloak no responde, nada queda guardado")
                .isTrue();
        lock();
        follows("disconnectMyPhone", post("/phone/disconnect", CODE), 429);
        when(accounts.stateOf(any())).thenReturn(Optional.of(new AccountState(null, List.of())));
        doNothing().when(accounts).removePhone(any(), any());
        follows("disconnectMyPhone", post("/phone/disconnect", CODE), 204);
        when(accounts.phones(any())).thenReturn(List.of());
        follows("disconnectMyPhone", post("/phone/disconnect", CODE), 409);
    }

    @Test
    void CU08_E35_comingBackFollowsTheContract() throws Exception {
        follows("settleMyAccountChanges", post("/account-changes/settle", ""), 200);
        follows("startMyPasswordChange", post("/password/start", ""), 200);
        changedHisPassword();

        HttpResponse<String> settled = post("/account-changes/settle", "");

        follows("settleMyAccountChanges", settled, 200);
        assertThat(body(settled)).isEqualTo(example("password-changed.json"));
        when(accounts.credentialChanges(eq(RAUL), any())).thenThrow(DOWN);
        follows("settleMyAccountChanges", post("/account-changes/settle", ""), 503);
    }

    @Test
    void CU08_E42_theAppFollowsItsContract() throws Exception {
        contract = OpenApiContract.load("mobile-api.yaml");
        HttpProbe app = new HttpProbe(port);
        String token = "Bearer " + new TestTokens(issuer).changed(RAUL, claims -> claims.claim("sid", "sid-raul"));

        follows("getMyMobileAccount", app.get("/mobile/me/account", "Authorization", token), 200);
        follows("getMyMobileAccount", app.get("/mobile/me/account"), 401);
        changedHisPassword();
        HttpResponse<String> settled =
                app.send("POST", "/mobile/me/account-changes/settle", "", "Authorization", token);
        follows("settleMyMobileAccountChanges", settled, 200);
        assertThat(body(settled)).isEqualTo(example("password-changed.json"));
        when(accounts.credentialChanges(eq(RAUL), any())).thenThrow(DOWN);
        follows(
                "settleMyMobileAccountChanges",
                app.send("POST", "/mobile/me/account-changes/settle", "", "Authorization", token),
                503);
    }

    private void changedHisPassword() {
        when(accounts.credentialChanges(eq(RAUL), any()))
                .thenReturn(List.of(new CredentialChange(
                        UUID.randomUUID(), RAUL, CredentialKind.PASSWORD, Instant.now(), "sid-raul", false)));
    }

    private void lock() {
        Instant now = Instant.now();
        when(accounts.stateOf(any()))
                .thenReturn(Optional.of(new AccountState(new Lock(now, now.plusSeconds(600)), List.of())));
    }

    private HttpResponse<String> post(String path, String json) throws Exception {
        return web.send("POST", raul, "/api/me" + path, json);
    }

    private void follows(String operationId, HttpResponse<String> response, int status) {
        ContractAssert.follows(contract, operationId, response, status);
    }

    private static JsonNode body(HttpResponse<String> response) {
        return JsonMapper.shared().readTree(response.body());
    }

    private static JsonNode example(String name) {
        return JsonMapper.shared()
                .readTree(Path.of("../contracts/examples/account", name).toFile());
    }
}
