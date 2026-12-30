package com.techstore.identity.application;

import static com.techstore.identity.application.DeviceWeb.failed;
import static com.techstore.identity.application.DeviceWeb.ok;
import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.mobileapi.TestDevice;
import com.techstore.channels.security.HttpProbe;
import com.techstore.identity.H1Data;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.List;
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
import tools.jackson.databind.JsonNode;

/** Lista, ficha y decisión sobre un equipo (T021, CU-08-E3 a E5, E9 y E10, FR-006, FR-007). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class DevicesIT {

    private static final UUID CENTRO = H1Data.id("104");
    private static final UUID MIRAFLORES = H1Data.id("101");
    private static final UUID MARCO = H1Data.id("018");

    @LocalServerPort
    int port;

    @Autowired
    DataSource dataSource;

    @Autowired
    SessionRepository<?> sessions;

    private final TestDevice tablet = TestDevice.create();
    private DeviceData data;
    private DeviceWeb devices;
    private String elena;
    private String beatriz;

    @BeforeEach
    void load() {
        data = new DeviceData(dataSource);
        data.load();
        devices = new DeviceWeb(new AdminWeb(port, sessions), new HttpProbe(port));
        elena = devices.web().session(H1Data.id("210"));
        beatriz = devices.web().session(H1Data.id("211"));
    }

    @AfterEach
    void clear() {
        data.clear();
    }

    @Test
    void CU08_E4_anApprovedDeviceIsReady() throws Exception {
        String id = register("Caja 3");

        HttpResponse<String> response = devices.approve(elena, id);

        JsonNode approved = ok(response, 200);
        assertThat(response.headers().firstValue("cache-control")).contains("no-store");
        assertThat(approved.at("/status").asString()).isEqualTo("ACTIVE");
        assertThat(approved.at("/words").isNull()).isTrue();
        assertThat(approved.at("/decided/by").asString()).isEqualTo("Elena Paredes");
        assertThat(approved.at("/allowedActions").isEmpty()).isTrue();
        JsonNode mine = ok(devices.current(tablet), 200);
        assertThat(mine.at("/status").asString()).isEqualTo("ACTIVE");
        assertThat(mine.at("/words").isNull()).isTrue();
        assertThat(data.history(3))
                .contains("Elena Paredes|WEB|Chrome en Windows|device.approved|DEVICE|Caja 3, Centro|DONE");
    }

    @Test
    void CU08_E5_aRejectedDeviceHasNoAccess() throws Exception {
        String id = register("Caja 3");

        JsonNode rejected = ok(devices.reject(elena, id), 200);

        assertThat(rejected.at("/status").asString()).isEqualTo("REJECTED");
        assertThat(rejected.at("/words").isNull()).isTrue();
        assertThat(data.history(3))
                .contains("Elena Paredes|WEB|Chrome en Windows|device.rejected|DEVICE|Caja 3, Centro|DONE");
    }

    @Test
    void FR_006_ofTwoDecisionsAtOnceTheFirstCountsAndTheSecondSeesWhoAndWhen() throws Exception {
        String id = register("Caja 3");

        List<HttpResponse<String>> responses = data.together(
                "select 1 from identity.device for update",
                List.of(() -> devices.approve(elena, id), () -> devices.reject(beatriz, id)));

        assertThat(responses).extracting(HttpResponse::statusCode).containsExactlyInAnyOrder(200, 409);
        boolean elenaFirst = responses.getFirst().statusCode() == 200;
        JsonNode late = ok(responses.get(elenaFirst ? 1 : 0), 409);
        assertThat(late.at("/code").asString()).isEqualTo("DEVICE_ALREADY_DECIDED");
        assertThat(late.at("/changedBy").asString()).isEqualTo(elenaFirst ? "Elena Paredes" : "Beatriz Luna");
        JsonNode detail = ok(devices.detail(elena, id), 200);
        assertThat(detail.at("/status").asString()).isEqualTo(elenaFirst ? "ACTIVE" : "REJECTED");
        // Se comparan los instantes: el mismo puede escribirse con o sin ceros al final
        assertThat(Instant.parse(late.at("/changedAt").asString()))
                .isEqualTo(Instant.parse(detail.at("/decided/at").asString()));
        assertThat(data.history(3)).hasSize(3);
    }

    @Test
    void FR_006_aDecidedDeviceIsNotDecidedAgain() throws Exception {
        String id = register("Caja 3");
        ok(devices.approve(elena, id), 200);

        JsonNode late = ok(devices.reject(beatriz, id), 409);

        assertThat(late.at("/code").asString()).isEqualTo("DEVICE_ALREADY_DECIDED");
        assertThat(late.at("/changedBy").asString()).isEqualTo("Elena Paredes");
        ok(devices.current(tablet), 200);
        failed(devices.approve(elena, UUID.randomUUID().toString()), 404, "DEVICE_NOT_FOUND");
    }

    @Test
    void CU08_E3_theOnesWaitingForApprovalGoFirstAndTheOnesWithoutAccessLast() throws Exception {
        ok(devices.approve(elena, register("Caja 2")), 200);
        ok(devices.reject(elena, register("Caja 1")), 200);
        ok(devices.approve(elena, register("Álmacén")), 200);
        String offline = register("Bodega");
        ok(devices.approve(elena, offline), 200);
        data.db()
                .sql("update identity.device set last_seen_at = now() - interval '25 hours' where id = ?")
                .param(UUID.fromString(offline))
                .update();
        register("Caja 9");

        JsonNode page = devices.list(elena);

        assertThat(page.at("/items")
                        .valueStream()
                        .map(item -> item.at("/name").asString() + " "
                                + item.at("/status").asString()))
                .containsExactly(
                        "Caja 9 PENDING", "Álmacén ACTIVE", "Bodega OFFLINE", "Caja 2 ACTIVE", "Caja 1 REJECTED");
        assertThat(page.at("/total").asInt()).isEqualTo(5);
        JsonNode second = ok(devices.web().get(elena, "/api/devices?size=2&page=1"), 200);
        assertThat(second.at("/items/0/name").asString()).isEqualTo("Bodega");
        assertThat(second.at("/total").asInt()).isEqualTo(5);
        assertThat(ok(devices.web().get(elena, "/api/devices?size=2&page=9"), 200)
                        .at("/total")
                        .asInt())
                .isEqualTo(5);
    }

    @Test
    void CU08_E9_thePhoneShowsWhoseItIs() throws Exception {
        String code = ok(devices.generate(elena, CENTRO, "CELULAR", "Celular de Marco", MARCO), 201)
                .at("/code")
                .asString();
        String id = ok(devices.register(tablet, code), 201).at("/id").asString();
        register("Caja 3");

        JsonNode items = devices.list(elena).at("/items");
        assertThat(items.at("/1/ownerName").asString()).isEqualTo("Marco Huamán");
        assertThat(items.at("/0").has("ownerName"))
                .as("una caja no tiene dueño")
                .isFalse();
        JsonNode detail = ok(devices.detail(elena, id), 200);
        assertThat(detail.at("/owner/id").asString()).isEqualTo(MARCO.toString());
        assertThat(detail.at("/owner/name").asString()).isEqualTo("Marco Huamán");
        assertThat(detail.at("/use").asString()).isEqualTo("CELULAR");
    }

    @Test
    void FR_007_theDetailSaysEverythingAboutTheDevice() throws Exception {
        String id = register("Caja 3");

        JsonNode pending = ok(devices.detail(beatriz, id), 200);
        assertThat(pending.at("/name").asString()).isEqualTo("Caja 3");
        assertThat(pending.at("/branch/name").asString()).isEqualTo("Centro");
        assertThat(pending.at("/model").asString()).isEqualTo(DeviceWeb.MODEL);
        assertThat(pending.at("/owner").isNull()).isTrue();
        assertThat(pending.at("/words").size()).isEqualTo(3);
        assertThat(pending.at("/lastSeenAt").isNull()).isFalse();
        assertThat(pending.at("/codeCreated/by").asString()).isEqualTo("Elena Paredes");
        assertThat(pending.at("/decided").isNull()).isTrue();
        assertThat(pending.at("/removed").isNull()).isTrue();
        assertThat(pending.at("/allowedActions").valueStream().map(JsonNode::asString))
                .containsExactly("APPROVE", "REJECT");

        ok(devices.approve(beatriz, id), 200);
        assertThat(ok(devices.detail(elena, id), 200).at("/decided/by").asString())
                .isEqualTo("Beatriz Luna");
        failed(devices.detail(elena, UUID.randomUUID().toString()), 404, "DEVICE_NOT_FOUND");
    }

    @Test
    void CU08_E10_whoManagesDevicesInMirafloresOnlySeesAndDecidesThose() throws Exception {
        String omar = devices.web().session(DeviceData.OMAR_SUB);
        String centro = register("Caja 3");
        String mine = devices.registered(elena, TestDevice.create(), MIRAFLORES, "Caja 1")
                .at("/id")
                .asString();

        JsonNode page = devices.list(omar);
        assertThat(page.at("/items").valueStream().map(item -> item.at("/id").asString()))
                .containsExactly(mine);
        assertThat(page.at("/total").asInt()).isEqualTo(1);
        failed(devices.detail(omar, centro), 404, "DEVICE_NOT_FOUND");
        failed(devices.approve(omar, centro), 403, "OUTSIDE_BRANCHES");
        failed(devices.reject(omar, centro), 403, "OUTSIDE_BRANCHES");
        assertThat(ok(devices.detail(elena, centro), 200).at("/status").asString())
                .isEqualTo("PENDING");
        ok(devices.approve(omar, mine), 200);

        assertThat(data.history(7))
                .contains("Ana Torres|WEB|approveDevice|DEVICE|DENIED", "Ana Torres|WEB|rejectDevice|DEVICE|DENIED");
    }

    @Test
    void FR_007_onlyWhoCanApproveSeesTheButtons() throws Exception {
        String omar = devices.web().session(DeviceData.OMAR_SUB);
        String mine = devices.registered(elena, TestDevice.create(), MIRAFLORES, "Caja 1")
                .at("/id")
                .asString();
        data.db()
                .sql("delete from identity.profile_permission where permission_code = 'device:approve'"
                        + " and profile_id = (select id from identity.profile where code = 'SUPERVISOR')")
                .update();

        assertThat(ok(devices.detail(omar, mine), 200).at("/allowedActions").isEmpty())
                .isTrue();
        failed(devices.approve(omar, mine), 403, "FORBIDDEN");
    }

    /** Cada equipo tiene su clave; {@code tablet} es el primero. */
    private String register(String name) throws Exception {
        TestDevice device = devices.list(elena).at("/total").asInt() == 0 ? tablet : TestDevice.create();
        return devices.registered(elena, device, CENTRO, name).at("/id").asString();
    }
}
