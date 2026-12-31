package com.techstore.identity.infrastructure.web;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.AdminWeb;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.AccountProvider.AccountState;
import com.techstore.identity.application.port.out.AccountProvider.AppSession;
import com.techstore.identity.application.port.out.AccountProvider.Lock;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.session.SessionRepository;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

/**
 * Las operaciones de usuarios responden lo que dice {@code admin-api.yaml}: cada código documentado y cada cuerpo con su
 * esquema, también los errores y la ficha recortada de FR-034 (T043).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class UsersContractTest {

    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final UUID ANA_SUB = H1Data.id("214");
    private static final UUID ELENA = H1Data.id("010");
    private static final UUID JORGE = H1Data.id("012");
    private static final UUID JORGE_SUB = H1Data.id("212");
    private static final UUID MIRAFLORES = H1Data.id("101");

    @LocalServerPort
    int port;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    SessionRepository<?> sessions;

    @MockitoBean
    AccountProvider accounts;

    private static OpenApiContract contract;
    private AdminWeb web;
    private String elena;

    @BeforeEach
    void load() throws Exception {
        if (contract == null) {
            contract = OpenApiContract.load("admin-api.yaml");
        }
        web = new AdminWeb(port, sessions);
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
        elena = web.session(ELENA_SUB);
        when(accounts.createAccount(anyString(), any(), any())).thenReturn(UUID.randomUUID());
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
    }

    @Test
    void readingsFollowTheContract() throws Exception {
        follows("listProfiles", web.get(elena, "/api/profiles"), 200);
        follows("listUsers", web.get(elena, "/api/users?q=ramos&size=5"), 200);
        follows("listUsers", web.get(elena, "/api/users?size=500"), 422);
        follows("getUser", web.get(elena, "/api/users/" + JORGE), 200);
        follows("getUser", web.get(elena, "/api/users/" + UUID.randomUUID()), 404);
    }

    @Test
    void FR_034_theTrimmedViewAlsoFollowsTheContract() throws Exception {
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, unnest(array['profile:view', 'profile:assign']) from identity.profile where code = 'SUPERVISOR'
                on conflict do nothing
                """).update();
        db.sql("update identity.app_user set phone_connected_at = now() where keycloak_sub = ?")
                .param(ANA_SUB)
                .update();
        String ana = web.session(ANA_SUB);

        follows("listUsers", web.get(ana, "/api/users?q=ramos"), 200);
        follows("getUser", web.get(ana, "/api/users/" + JORGE), 200);
    }

    @Test
    void creatingFollowsTheContract() throws Exception {
        String key = UUID.randomUUID().toString();
        String body = rocio("rsalinas2");

        follows("createUser", create(key, body), 201);
        follows("createUser", create(key, body), 201);
        follows("createUser", create(key, rocio("otra")), 409);
        follows("createUser", create(UUID.randomUUID().toString(), rocio("R")), 422);
        follows("createUser", web.send("POST", elena, "/api/users", body), 400);
    }

    @Test
    void changingFollowsTheContract() throws Exception {
        String version = "\"" + version(JORGE) + "\"";
        String data = """
                {"displayName":"Jorge Ramos Díaz","email":"jramos@example.com","reason":"Su nombre completo"}
                """;
        String assignments = """
                [{"profileId":"%s","allBranches":false,"branchIds":["%s"]}]
                """.formatted(profile("VENDEDOR"), MIRAFLORES);

        follows("updateUserData", web.send("PUT", elena, "/api/users/" + JORGE, data), 428);
        follows("updateUserData", web.send("PUT", elena, "/api/users/" + JORGE, data, "If-Match", version), 200);
        follows("updateUserData", web.send("PUT", elena, "/api/users/" + JORGE, data, "If-Match", version), 409);
        follows(
                "previewUserProfiles",
                web.send(
                        "POST",
                        elena,
                        "/api/users/" + JORGE + "/profiles/preview",
                        "{\"assignments\":" + assignments + "}"),
                200);
        follows(
                "replaceUserProfiles",
                web.send(
                        "PUT",
                        elena,
                        "/api/users/" + JORGE + "/profiles",
                        "{\"assignments\":" + assignments + ",\"reason\":\"Solo compras\"}",
                        "If-Match",
                        "\"" + version(JORGE) + "\""),
                200);
        follows(
                "replaceUserProfiles",
                web.send(
                        "PUT",
                        elena,
                        "/api/users/" + JORGE + "/profiles",
                        "{\"assignments\":[{\"profileId\":\"" + UUID.randomUUID() + "\",\"allBranches\":false}]"
                                + ",\"reason\":\"Otro\"}",
                        "If-Match",
                        "\"" + version(JORGE) + "\""),
                422);
    }

    @Test
    void caringForAnAccountFollowsTheContract() throws Exception {
        String user = "/api/users/" + JORGE;
        String reason = "{\"reason\":\"Dejó la empresa\"}";
        when(accounts.stateOf(JORGE_SUB))
                .thenReturn(Optional.of(new AccountState(
                        new Lock(Instant.now(), Instant.now().plusSeconds(900)),
                        List.of(new AppSession("jorge-app", Instant.now())))));
        web.session(JORGE_SUB);

        follows("getUser", web.get(elena, user), 200);
        follows("unlockUser", web.send("POST", elena, user + "/unlock", ""), 200);
        follows("giveTemporaryPassword", web.send("POST", elena, user + "/temporary-password", ""), 200);
        follows("closeUserSessions", web.send("POST", elena, user + "/close-sessions", ""), 200);
        follows(
                "closeUserSessions",
                web.send("POST", elena, "/api/users/" + UUID.randomUUID() + "/close-sessions", ""),
                404);
        follows(
                "giveTemporaryPassword",
                web.send("POST", elena, "/api/users/" + ELENA + "/temporary-password", ""),
                403);

        follows("deactivateUser", web.send("POST", elena, user + "/deactivate", reason), 428);
        follows("deactivateUser", web.send("POST", elena, user + "/deactivate", reason, "If-Match", "\"77\""), 409);
        follows("deactivateUser", web.send("POST", elena, user + "/deactivate", "{}", "If-Match", etag()), 422);
        follows("deactivateUser", web.send("POST", elena, user + "/deactivate", reason, "If-Match", etag()), 200);
        follows("giveTemporaryPassword", web.send("POST", elena, user + "/temporary-password", ""), 409);
        follows("reactivateUser", web.send("POST", elena, user + "/reactivate", ""), 428);
        follows("reactivateUser", web.send("POST", elena, user + "/reactivate", "", "If-Match", etag()), 200);
        follows("reactivateUser", web.send("POST", elena, user + "/reactivate", "", "If-Match", etag()), 409);

        doThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"))
                .when(accounts)
                .unlock(JORGE_SUB);
        follows("unlockUser", web.send("POST", elena, user + "/unlock", ""), 503);
    }

    private String etag() {
        return "\"" + version(JORGE) + "\"";
    }

    private void follows(String operationId, HttpResponse<String> response, int status) {
        ContractAssert.follows(contract, operationId, response, status);
    }

    private HttpResponse<String> create(String key, String body) throws Exception {
        return web.send("POST", elena, "/api/users", body, "Idempotency-Key", key);
    }

    private String rocio(String username) {
        return """
                {"displayName":"Rocío Salinas","username":"%s",
                 "assignment":{"profileId":"%s","allBranches":false,"branchIds":["%s"]}}
                """.formatted(username, profile("CAJERO"), MIRAFLORES);
    }

    private UUID profile(String code) {
        return db.sql("select id from identity.profile where code = ?")
                .param(code)
                .query(UUID.class)
                .single();
    }

    private long version(UUID user) {
        return db.sql("select version from identity.app_user where id = ?")
                .param(user)
                .query(Long.class)
                .single();
    }
}
