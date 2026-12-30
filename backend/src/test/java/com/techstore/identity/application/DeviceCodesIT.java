package com.techstore.identity.application;

import static com.techstore.identity.application.DeviceWeb.failed;
import static com.techstore.identity.application.DeviceWeb.ok;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.mobileapi.TestDevice;
import com.techstore.channels.security.HttpProbe;
import com.techstore.identity.H1Data;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.session.SessionRepository;
import tools.jackson.databind.JsonNode;

/** Generar y anular códigos para registrar equipos (T019, CU-08-E1, E2, E6, E9 y E10, FR-001, FR-002). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
@ExtendWith(OutputCaptureExtension.class)
class DeviceCodesIT {

    private static final UUID CENTRO = H1Data.id("104");
    private static final UUID SAN_ISIDRO = H1Data.id("102");
    private static final UUID MIRAFLORES = H1Data.id("101");
    private static final UUID JORGE = H1Data.id("012");
    private static final UUID MARCO = H1Data.id("018");

    @LocalServerPort
    int port;

    @Autowired
    DataSource dataSource;

    @Autowired
    SessionRepository<?> sessions;

    private DeviceData data;
    private DeviceWeb devices;
    private String elena;

    @BeforeEach
    void load() {
        data = new DeviceData(dataSource);
        data.load();
        devices = new DeviceWeb(new AdminWeb(port, sessions), new HttpProbe(port));
        elena = devices.web().session(H1Data.id("210"));
    }

    @AfterEach
    void clear() {
        data.clear();
    }

    @Test
    void CU08_E1_theCodeHasEightLettersAndNumbersAndLastsFifteenMinutes() throws Exception {
        HttpResponse<String> response = devices.generate(elena, CENTRO, "CAJA", " Caja  3 ", null);

        JsonNode code = ok(response, 201);
        assertThat(code.at("/code").asString()).matches("[23456789ACDEFGHJKMNPQRTUVWXY]{8}");
        assertThat(Instant.parse(code.at("/expiresAt").asString()))
                .isCloseTo(Instant.now().plus(Duration.ofMinutes(15)), within(1, ChronoUnit.MINUTES));
        assertThat(response.headers().firstValue("cache-control")).contains("no-store");
        assertThat(data.history(1))
                .containsExactly("Elena Paredes|WEB|Chrome en Windows|device.code_created|DEVICE|Caja 3, Centro|DONE");
    }

    @Test
    void FR_002_theCodeIsNotLeftInTheDatabaseTheHistoryOrTheLog(CapturedOutput output) throws Exception {
        String code = devices.code(elena, CENTRO, "Caja 3").at("/code").asString();
        devices.register(TestDevice.create(), code);
        data.history(2);

        assertThat(data.everythingSaved()).contains("Caja 3").doesNotContainIgnoringCase(code);
        assertThat(output.getAll()).doesNotContainIgnoringCase(code);
    }

    @Test
    void CU08_E2_aNameInUseIsNotRepeatedInItsBranch() throws Exception {
        TestDevice tablet = TestDevice.create();
        String id = devices.registered(elena, tablet, CENTRO, "Caja Rápida")
                .at("/id")
                .asString();

        failed(devices.generate(elena, CENTRO, "CAJA", "caja rapida", null), 409, "DEVICE_NAME_TAKEN");
        ok(devices.approve(elena, id), 200);
        failed(devices.generate(elena, CENTRO, "DEPOSITO", "CAJA  RÁPIDA", null), 409, "DEVICE_NAME_TAKEN");
        ok(devices.generate(elena, SAN_ISIDRO, "CAJA", "caja rapida", null), 201);
    }

    @Test
    void CU08_E5_aRejectedDeviceFreesItsName() throws Exception {
        String id = devices.registered(elena, TestDevice.create(), CENTRO, "Caja 1")
                .at("/id")
                .asString();
        ok(devices.reject(elena, id), 200);

        ok(devices.generate(elena, CENTRO, "CAJA", "Caja 1", null), 201);
    }

    @Test
    void FR_002_generatingAnotherForTheSameNameCancelsThePreviousOne() throws Exception {
        String first = devices.code(elena, CENTRO, "Caja 3").at("/code").asString();
        String second = devices.code(elena, CENTRO, "caja 3").at("/code").asString();

        assertThat(second).isNotEqualTo(first);
        failed(devices.register(TestDevice.create(), first), 409, "DEVICE_CODE_INVALID");
        ok(devices.register(TestDevice.create(), second), 201);
        assertThat(data.history(4))
                .extracting(entry -> entry.split("\\|")[3] + " " + entry.split("\\|")[5])
                .containsExactlyInAnyOrder(
                        "device.code_created Caja 3, Centro",
                        "device.code_cancelled Caja 3, Centro",
                        "device.code_created caja 3, Centro",
                        "device.registered caja 3, Centro");
    }

    @Test
    void CU08_E2_twoPeopleWhoGenerateTheSameNameAtOnceLeaveOneValidCode() throws Exception {
        String beatriz = devices.web().session(H1Data.id("211"));

        List<HttpResponse<String>> responses = data.together(
                "select 1 from identity.branch where id = '" + CENTRO + "' for update",
                List.of(
                        () -> devices.generate(elena, CENTRO, "CAJA", "Caja 3", null),
                        () -> devices.generate(beatriz, CENTRO, "CAJA", "caja 3", null)));

        assertThat(responses).extracting(HttpResponse::statusCode).containsExactly(201, 201);
        assertThat(openCodes()).isEqualTo(1);
    }

    @Test
    void CU08_E2_aCodeUsedWhileAnotherIsGeneratedKeepsItsName() throws Exception {
        String id = devices.code(elena, CENTRO, "Caja 3").at("/id").asString();
        TestDevice tablet = TestDevice.create();
        String registered = """
                update identity.device_code set used_at = now() where id = '%s';
                insert into identity.device (id, branch_id, use, name, name_key, model, public_key, key_id, status,
                    created_by, code_created_at, registered_at)
                select id, branch_id, use, name, name_key, 'Moto', decode('%s', 'base64'), '%s', 'POR_APROBAR',
                    created_by, created_at, now() from identity.device_code where id = '%s'
                """.formatted(id, base64(tablet), tablet.keyId(), id);

        List<HttpResponse<String>> late =
                data.together(registered, List.of(() -> devices.generate(elena, CENTRO, "CAJA", "Caja 3", null)));

        failed(late.getFirst(), 409, "DEVICE_NAME_TAKEN");
        assertThat(openCodes()).isZero();
    }

    @Test
    void CU08_E9_thePhoneBelongsToSomeoneWhoWorksInThatBranch() throws Exception {
        ok(devices.generate(elena, CENTRO, "CELULAR", "Celular de Marco", MARCO), 201);

        failed(devices.generate(elena, CENTRO, "CELULAR", "Otro", JORGE), 409, "DEVICE_OWNER_NOT_ALLOWED");
        failed(devices.generate(elena, CENTRO, "CELULAR", "Otro", UUID.randomUUID()), 409, "DEVICE_OWNER_NOT_ALLOWED");
        data.db()
                .sql("update identity.app_user set status = 'INACTIVO' where id = ?")
                .param(MARCO)
                .update();
        failed(devices.generate(elena, CENTRO, "CELULAR", "Otro", MARCO), 409, "DEVICE_OWNER_NOT_ALLOWED");
    }

    @Test
    void CU08_E9_onlyAPhoneAsksWhoseItIs() throws Exception {
        for (HttpResponse<String> response : List.of(
                devices.generate(elena, CENTRO, "CELULAR", "Celular", null),
                devices.generate(elena, CENTRO, "CAJA", "Caja 3", MARCO))) {
            JsonNode problem = ok(response, 422);
            assertThat(problem.at("/errors/0/field").asString()).isEqualTo("ownerId");
            assertThat(problem.at("/errors").size()).isEqualTo(1);
        }
    }

    @Test
    void CU08_E9_theOwnersAreTheActivePeopleOfThatBranchByName() throws Exception {
        assertThat(owners("branchId=" + CENTRO))
                .containsExactly(
                        "Beatriz Luna",
                        "Elena Paredes",
                        "Marco Huamán",
                        "Patricia León",
                        "Raúl Benavides",
                        "Silvia Campos");
        assertThat(owners("branchId=" + CENTRO + "&q=HUAMAN")).containsExactly("Marco Huamán");
        assertThat(owners("branchId=" + CENTRO + "&q=mhuaman"))
                .as("el usuario no se busca: no se muestra")
                .isEmpty();
        assertThat(owners("branchId=" + CENTRO + "&q=%25")).isEmpty();

        data.db()
                .sql("update identity.profile set status = 'INACTIVO' where code = 'VENDEDOR'")
                .update();
        assertThat(owners("branchId=" + CENTRO)).doesNotContain("Marco Huamán");
    }

    @Test
    void CU08_E9_atMostTwentyOwners() throws Exception {
        data.db().sql("""
                insert into identity.app_user (id, keycloak_sub, username, display_name, search_key, status)
                select uuidv7(), uuidv7(), 'extra' || n, 'Aaron ' || n, 'aaron ' || n || ' extra' || n, 'ACTIVO'
                from generate_series(1, 25) n
                """).update();
        data.db().sql("""
                insert into identity.user_profile (id, user_id, profile_id, branch_id)
                select uuidv7(), u.id, p.id, ? from identity.app_user u, identity.profile p
                where u.username like 'extra%' and p.code = 'VENDEDOR'
                """).param(CENTRO).update();

        assertThat(owners("branchId=" + CENTRO)).hasSize(20);
    }

    @Test
    void CU08_E6_aCancelledCodeDoesNotWorkAndIsCancelledOnlyOnce() throws Exception {
        JsonNode code = devices.code(elena, CENTRO, "Caja 3");
        String id = code.at("/id").asString();

        assertThat(devices.cancel(elena, id).statusCode()).isEqualTo(204);
        assertThat(devices.cancel(elena, id).statusCode()).isEqualTo(204);

        failed(devices.register(TestDevice.create(), code.at("/code").asString()), 409, "DEVICE_CODE_INVALID");
        devices.code(elena, CENTRO, "Caja 4");
        assertThat(data.history(3))
                .extracting(entry -> entry.split("\\|")[3])
                .containsExactlyInAnyOrder("device.code_created", "device.code_cancelled", "device.code_created");
    }

    @Test
    void CU08_E6_aUsedOrUnknownCodeCannotBeCancelled() throws Exception {
        String id = devices.registered(elena, TestDevice.create(), CENTRO, "Caja 3")
                .at("/id")
                .asString();

        failed(devices.cancel(elena, id), 409, "DEVICE_CODE_USED");
        failed(devices.cancel(elena, UUID.randomUUID().toString()), 404, "DEVICE_CODE_NOT_FOUND");
    }

    @Test
    void CU08_E10_whoManagesDevicesInMirafloresCannotTouchCentro() throws Exception {
        String omar = devices.web().session(DeviceData.OMAR_SUB);
        String id = devices.code(elena, CENTRO, "Caja 3").at("/id").asString();

        ok(devices.generate(omar, MIRAFLORES, "CAJA", "Caja 1", null), 201);
        failed(devices.generate(omar, CENTRO, "CAJA", "Caja 9", null), 403, "FORBIDDEN");
        failed(devices.cancel(omar, id), 403, "OUTSIDE_BRANCHES");
        failed(devices.web().get(omar, "/api/device-owners?branchId=" + CENTRO), 403, "FORBIDDEN");

        assertThat(openCodes()).isEqualTo(2);
        assertThat(data.history(5))
                .contains(
                        "Ana Torres|WEB|device:create|DENIED",
                        "Ana Torres|WEB|cancelDeviceCode|DEVICE|DENIED",
                        "Ana Torres|WEB|device:create|DENIED");
    }

    private List<String> owners(String query) throws Exception {
        return ok(devices.web().get(elena, "/api/device-owners?" + query), 200)
                .at("/items")
                .valueStream()
                .map(owner -> owner.at("/name").asString())
                .toList();
    }

    private long openCodes() {
        return data.db()
                .sql("select count(*) from identity.device_code where used_at is null and cancelled_at is null")
                .query(Long.class)
                .single();
    }

    private static String base64(TestDevice device) {
        return java.util.Base64.getEncoder()
                .encodeToString(device.pair().getPublic().getEncoded());
    }
}
