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

/** Las siete operaciones de equipos de la web responden lo que dice {@code admin-api.yaml} (T022, CU-08). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class DevicesContractTest {

    private static final UUID CENTRO = H1Data.id("104");
    private static final String NONE = UUID.randomUUID().toString();

    @LocalServerPort
    int port;

    @Autowired
    DataSource dataSource;

    @Autowired
    SessionRepository<?> sessions;

    private static OpenApiContract contract;
    private DeviceData data;
    private DeviceWeb devices;
    private String elena;

    @BeforeEach
    void load() throws Exception {
        if (contract == null) {
            contract = OpenApiContract.load("admin-api.yaml");
        }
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
    void codesFollowTheContract() throws Exception {
        follows("listDeviceOwners", devices.web().get(elena, "/api/device-owners?branchId=" + CENTRO), 200);
        follows("listDeviceOwners", devices.web().get(elena, "/api/device-owners"), 422);
        follows("listDeviceOwners", devices.web().get(elena, "/api/device-owners?branchId=centro"), 422);
        follows(
                "listDeviceOwners",
                devices.web().get(elena, "/api/device-owners?branchId=" + CENTRO + "&q=" + "a".repeat(81)),
                422);
        follows("createDeviceCode", devices.generate(elena, CENTRO, "CAJA", "Caja 3", null), 201);
        follows("createDeviceCode", devices.generate(elena, CENTRO, "CAJA", " ", null), 422);
        follows("createDeviceCode", devices.generate(elena, CENTRO, "TABLET", "Caja 3", null), 422);
        follows("createDeviceCode", devices.generate(elena, CENTRO, "CELULAR", "Celular", null), 422);
        follows("createDeviceCode", devices.web().send("POST", elena, "/api/device-codes", "{}"), 422);
        follows("createDeviceCode", devices.web().send("POST", elena, "/api/device-codes", "{"), 400);

        String id = devices.registered(elena, TestDevice.create(), CENTRO, "Caja 1")
                .at("/id")
                .asString();
        follows("createDeviceCode", devices.generate(elena, CENTRO, "CAJA", "Caja 1", null), 409);
        follows("cancelDeviceCode", devices.cancel(elena, id), 409);
        follows("cancelDeviceCode", devices.cancel(elena, NONE), 404);
        String open = devices.code(elena, CENTRO, "Caja 2").at("/id").asString();
        follows("cancelDeviceCode", devices.cancel(elena, open), 204);
    }

    @Test
    void devicesFollowTheContract() throws Exception {
        String code = DeviceWeb.ok(
                        devices.generate(elena, CENTRO, "CELULAR", "Celular de Marco", H1Data.id("018")), 201)
                .at("/code")
                .asString();
        String phone = DeviceWeb.ok(devices.register(TestDevice.create(), code), 201)
                .at("/id")
                .asString();
        String box = devices.registered(elena, TestDevice.create(), CENTRO, "Caja 1")
                .at("/id")
                .asString();

        follows("listDevices", devices.web().get(elena, "/api/devices"), 200);
        follows("listDevices", devices.web().get(elena, "/api/devices?size=101&page=-1"), 422);
        follows("getDevice", devices.detail(elena, phone), 200);
        follows("getDevice", devices.detail(elena, NONE), 404);
        follows("approveDevice", devices.approve(elena, phone), 200);
        follows("approveDevice", devices.approve(elena, phone), 409);
        follows("approveDevice", devices.approve(elena, NONE), 404);
        follows("rejectDevice", devices.reject(elena, box), 200);
        follows("rejectDevice", devices.reject(elena, box), 409);
        follows("getDevice", devices.detail(elena, box), 200);
        follows("listDevices", devices.web().get(elena, "/api/devices"), 200);
    }

    @Test
    void FR_031_withoutThePermissionEverythingIsRejected() throws Exception {
        String jorge = devices.web().session(H1Data.id("212"));

        follows("listDeviceOwners", devices.web().get(jorge, "/api/device-owners?branchId=" + CENTRO), 403);
        follows("createDeviceCode", devices.web().send("POST", jorge, "/api/device-codes", "{}"), 403);
        follows("cancelDeviceCode", devices.cancel(jorge, NONE), 403);
        follows("listDevices", devices.web().get(jorge, "/api/devices"), 403);
        follows("getDevice", devices.detail(jorge, NONE), 403);
        follows("approveDevice", devices.approve(jorge, NONE), 403);
        follows("rejectDevice", devices.reject(jorge, NONE), 403);
    }

    @Test
    void withoutASessionEverythingIsRejected() throws Exception {
        follows("listDevices", devices.app().get("/api/devices"), 401);
        follows("getDevice", devices.app().get("/api/devices/" + NONE), 401);
        follows("listDeviceOwners", devices.app().get("/api/device-owners?branchId=" + CENTRO), 401);
    }

    private static void follows(String operationId, HttpResponse<String> response, int status) {
        ContractAssert.follows(contract, operationId, response, status);
    }
}
