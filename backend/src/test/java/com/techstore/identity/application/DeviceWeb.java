package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.channels.mobileapi.TestDevice;
import com.techstore.channels.security.HttpProbe;
import java.net.http.HttpResponse;
import java.util.UUID;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Los pasos de un equipo, vistos desde la web y desde la app. */
public record DeviceWeb(AdminWeb web, HttpProbe app) {

    public static final String MODEL = "Motorola Moto G84";
    private static final String DEVICES = "/mobile/devices";

    /** @param ownerId {@code null} si no es el celular de una persona */
    public HttpResponse<String> generate(String cookie, UUID branchId, String use, String name, UUID ownerId)
            throws Exception {
        String owner = ownerId == null ? "" : ",\"ownerId\":\"" + ownerId + "\"";
        return web.send(
                "POST",
                cookie,
                "/api/device-codes",
                "{\"branchId\":\"%s\",\"use\":\"%s\",\"name\":\"%s\"%s}".formatted(branchId, use, name, owner));
    }

    /** El código de una caja, ya generado. */
    public JsonNode code(String cookie, UUID branchId, String name) throws Exception {
        return ok(generate(cookie, branchId, "CAJA", name, null), 201);
    }

    public HttpResponse<String> cancel(String cookie, String codeId) throws Exception {
        return web.send("POST", cookie, "/api/device-codes/" + codeId + "/cancel", "");
    }

    /** El equipo envía el código que escribió la persona. */
    public HttpResponse<String> register(TestDevice device, String code) throws Exception {
        String body = body(code);
        return app.send(
                "POST",
                DEVICES,
                body,
                device.enrollmentHeaders("POST", DEVICES, body, "Content-Type", "application/json"));
    }

    public static String body(String code) {
        return "{\"code\":\"%s\",\"model\":\"%s\"}".formatted(code, MODEL);
    }

    /** Un equipo nuevo, por aprobar. */
    public JsonNode registered(String cookie, TestDevice device, UUID branchId, String name) throws Exception {
        String code = code(cookie, branchId, name).at("/code").asString();
        return ok(register(device, code), 201);
    }

    /** «Comprobar ahora». */
    public HttpResponse<String> current(TestDevice device) throws Exception {
        String path = DEVICES + "/current";
        return app.get(path, device.headers("GET", path, ""));
    }

    public JsonNode list(String cookie) throws Exception {
        return ok(web.get(cookie, "/api/devices?size=100"), 200);
    }

    public HttpResponse<String> detail(String cookie, String deviceId) throws Exception {
        return web.get(cookie, "/api/devices/" + deviceId);
    }

    public HttpResponse<String> approve(String cookie, String deviceId) throws Exception {
        return web.send("POST", cookie, "/api/devices/" + deviceId + "/approve", "");
    }

    public HttpResponse<String> reject(String cookie, String deviceId) throws Exception {
        return web.send("POST", cookie, "/api/devices/" + deviceId + "/reject", "");
    }

    public static JsonNode ok(HttpResponse<String> response, int status) {
        assertThat(response.statusCode()).as(response.body()).isEqualTo(status);
        return JsonMapper.shared().readTree(response.body());
    }

    public static void failed(HttpResponse<String> response, int status, String code) {
        assertThat(ok(response, status).at("/code").asString()).isEqualTo(code);
    }
}
