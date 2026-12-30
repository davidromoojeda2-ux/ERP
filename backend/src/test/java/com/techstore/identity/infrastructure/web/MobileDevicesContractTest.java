package com.techstore.identity.infrastructure.web;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.mobileapi.TestDevice;
import com.techstore.channels.security.HttpProbe;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.AdminWeb;
import com.techstore.identity.application.DeviceData;
import com.techstore.identity.application.DeviceWeb;
import java.net.http.HttpResponse;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.session.SessionRepository;

/** Las dos operaciones que un equipo hace sin persona responden lo que dice {@code mobile-api.yaml} (T022, CU-08). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class MobileDevicesContractTest {

    private static final UUID CENTRO = H1Data.id("104");
    private static final String PATH = "/mobile/devices";

    @LocalServerPort
    int port;

    @Autowired
    DataSource dataSource;

    @Autowired
    SessionRepository<?> sessions;

    private final TestDevice tablet = TestDevice.create();
    private DeviceData data;
    private DeviceWeb devices;
    private OpenApiContract contract;
    private String elena;

    @BeforeEach
    void load() throws Exception {
        contract = OpenApiContract.load("mobile-api.yaml");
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
    void registeringFollowsTheContract() throws Exception {
        String code = devices.code(elena, CENTRO, "Caja 3").at("/code").asString();

        follows("registerDevice", send("{\"code\":\"\",\"model\":\"\"}"), 422);
        follows("registerDevice", send("{\"code\":\"" + "A".repeat(21) + "\",\"model\":\"Moto\"}"), 422);
        follows("registerDevice", send("{\"code\":\"A\",\"model\":\"Mo\\u0007to\"}"), 422);
        follows("registerDevice", send("{\"code\":\"A\",\"model\":\"Moto\",\"serial\":\"1\"}"), 422);
        follows("registerDevice", send("["), 400);
        follows("registerDevice", send(DeviceWeb.body("x".repeat(1024 * 1024))), 413);
        follows("registerDevice", devices.app().send("POST", PATH, DeviceWeb.body(code)), 401);
        follows("registerDevice", devices.register(tablet, "AAAAAAAA"), 409);
        follows("registerDevice", devices.register(tablet, code), 201);
        follows("registerDevice", devices.register(tablet, code), 200);
        TestDevice other = TestDevice.create();
        for (int wrong = 0; wrong < 5; wrong++) {
            follows("registerDevice", devices.register(other, "AAAAAAAA"), 409);
        }
        follows("registerDevice", devices.register(other, "AAAAAAAA"), 429);
    }

    @Test
    void askingHowItGoesFollowsTheContract() throws Exception {
        follows("getMyDevice", devices.current(tablet), 401);
        String id =
                devices.registered(elena, tablet, CENTRO, "Caja 3").at("/id").asString();

        follows("getMyDevice", devices.current(tablet), 200);
        DeviceWeb.ok(devices.approve(elena, id), 200);
        follows("getMyDevice", devices.current(tablet), 200);
        follows("getMyDevice", devices.app().get(PATH + "/current"), 401);
    }

    private HttpResponse<String> send(String body) throws Exception {
        return devices.app()
                .send(
                        "POST",
                        PATH,
                        body,
                        tablet.enrollmentHeaders("POST", PATH, body, "Content-Type", "application/json"));
    }

    private void follows(String operationId, HttpResponse<String> response, int status) {
        ContractAssert.follows(contract, operationId, response, status);
    }
}
