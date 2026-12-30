package com.techstore.channels.mobileapi;

import static com.techstore.identity.application.DeviceWeb.failed;
import static com.techstore.identity.application.DeviceWeb.ok;
import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.security.HttpProbe;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.AdminWeb;
import com.techstore.identity.application.DeviceData;
import com.techstore.identity.application.DeviceWeb;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.session.SessionRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * Un equipo sin persona usa su código y pregunta cómo va (T020, CU-08-E3 a E8, FR-003 a FR-005, FR-014,
 * {@code contracts/device-signature.md}).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
@ExtendWith(OutputCaptureExtension.class)
class DeviceEnrollmentIT {

    private static final UUID CENTRO = H1Data.id("104");
    private static final String DEVICES = "/mobile/devices";
    private static final String CURRENT = "/mobile/devices/current";
    private static final String NOBODY_HAS_IT = "AAAAAAAA";

    @LocalServerPort
    int port;

    @Value("${techstore.web.issuer}")
    String issuer;

    @Autowired
    DataSource dataSource;

    @Autowired
    SessionRepository<?> sessions;

    private final TestDevice tablet = TestDevice.create();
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
    void CU08_E3_theTabletWaitsForApprovalWithTheSameThreeWordsTheWebShows() throws Exception {
        HttpResponse<String> response = devices.register(tablet, newCode());

        JsonNode mine = ok(response, 201);
        assertThat(response.headers().firstValue("cache-control")).contains("no-store");
        assertThat(mine.at("/name").asString()).isEqualTo("Caja 3");
        assertThat(mine.at("/branchName").asString()).isEqualTo("Centro");
        assertThat(mine.at("/status").asString()).isEqualTo("PENDING");
        assertThat(mine.at("/words").size()).isEqualTo(3);
        assertThat(ok(devices.current(tablet), 200)).isEqualTo(mine);

        JsonNode detail = ok(devices.detail(elena, mine.at("/id").asString()), 200);
        assertThat(detail.at("/words")).isEqualTo(mine.at("/words"));
        assertThat(detail.at("/model").asString()).isEqualTo(DeviceWeb.MODEL);
        assertThat(data.history(2))
                .contains("Equipo por registrar|APP|Motorola Moto G84|device.registered|DEVICE|Caja 3, Centro|DONE");
    }

    @Test
    void FR_003_theCodeIsReadHoweverItWasTyped() throws Exception {
        String code = newCode().toLowerCase(java.util.Locale.ROOT);

        ok(devices.register(tablet, " " + code.substring(0, 4) + " - " + code.substring(4)), 201);
    }

    @Test
    void FR_032_neitherTheKeyNorTheWordsAreLeftInTheHistoryOrTheLog(CapturedOutput output) throws Exception {
        JsonNode mine = ok(devices.register(tablet, newCode()), 201);
        String words = String.join(
                ", ", mine.at("/words").valueStream().map(JsonNode::asString).toList());
        data.history(2);
        String history = String.join(" ", data.db().sql("""
                        select to_jsonb(e)::text from audit.audit_entry e
                        union all select to_jsonb(p)::text from platform.event_publication p
                        """).query(String.class).list());

        assertThat(history).as("ya llegó el registro").contains("Equipo por registrar");
        for (String secret : List.of(tablet.publicKey(), tablet.keyId(), words)) {
            assertThat(history).doesNotContain(secret);
            assertThat(output.getAll()).doesNotContain(secret);
        }
    }

    @Test
    void CU08_E6_aCodeThatDoesNotWorkAlwaysGetsTheSameAnswer() throws Exception {
        String expired = newCode("Vencido");
        data.db().sql("""
                update identity.device_code
                set created_at = created_at - interval '16 minutes', expires_at = expires_at - interval '16 minutes'
                """).update();
        String used = newCode("Usado");
        ok(devices.register(TestDevice.create(), used), 201);
        JsonNode cancelled = devices.code(elena, CENTRO, "Anulado");
        devices.cancel(elena, cancelled.at("/id").asString());

        List<ObjectNode> answers = new ArrayList<>();
        for (String code : List.of(expired, used, cancelled.at("/code").asString(), NOBODY_HAS_IT, "no es código")) {
            ObjectNode answer = (ObjectNode) ok(devices.register(TestDevice.create(), code), 409);
            answer.remove("traceId");
            answers.add(answer);
        }

        assertThat(answers.getFirst().at("/code").asString()).isEqualTo("DEVICE_CODE_INVALID");
        assertThat(answers.getFirst().at("/title").asString()).isEqualTo("El código no sirve");
        assertThat(answers).containsOnly(answers.getFirst());
        assertThat(registered()).isEqualTo(1);
    }

    @Test
    void CU08_E6_aBranchClosedInTheMeantimeAlsoLeavesTheCodeUseless() throws Exception {
        String code = newCode();
        data.db()
                .sql("update identity.branch set status = 'INACTIVO' where id = ?")
                .param(CENTRO)
                .update();

        failed(devices.register(tablet, code), 409, "DEVICE_CODE_INVALID");
        assertThat(registered()).isZero();
    }

    @Test
    void CU08_E7_afterFiveWrongCodesAGoodOneAlsoWaits() throws Exception {
        String good = newCode();
        for (int wrong = 0; wrong < 5; wrong++) {
            failed(devices.register(tablet, NOBODY_HAS_IT), 409, "DEVICE_CODE_INVALID");
        }

        HttpResponse<String> waiting = devices.register(tablet, good);

        failed(waiting, 429, "DEVICE_CODE_WAIT");
        assertThat(ok(waiting, 429).at("/title").asString()).isEqualTo("Espera para volver a intentar");
        assertThat(waiting.headers().firstValueAsLong("retry-after").orElseThrow())
                .isBetween(880L, 900L);
        assertThat(registered()).isZero();
        assertThat(devices.register(TestDevice.create(), NOBODY_HAS_IT).statusCode())
                .as("el freno es de ese equipo")
                .isEqualTo(409);

        data.db()
                .sql(
                        "update identity.device_code_attempt set blocked_until = now() - interval '1 minute' where source = ?")
                .param(tablet.keyId())
                .update();
        ok(devices.register(tablet, good), 201);
        assertThat(attempts(tablet.keyId()))
                .as("un código bueno borra la cuenta")
                .isEmpty();
    }

    @Test
    void CU08_E7_manyWrongCodesAtOnceDoNotSkipTheBrake() throws Exception {
        List<HttpResponse<String>> responses = data.together(
                "insert into identity.device_code_attempt values ('" + tablet.keyId() + "', 0, now(), null)",
                Stream.<java.util.concurrent.Callable<HttpResponse<String>>>generate(
                                () -> () -> devices.register(tablet, NOBODY_HAS_IT))
                        .limit(7)
                        .toList());

        assertThat(responses)
                .filteredOn(response -> response.statusCode() == 409)
                .hasSize(5);
        assertThat(responses)
                .filteredOn(response -> response.statusCode() == 429)
                .hasSize(2);
    }

    @Test
    void FR_004_withFiveHundredWrongCodesTheTechnicalTeamIsWarnedOnceAndDevicesStillRegister(CapturedOutput output)
            throws Exception {
        String good = newCode();
        wrongFromEveryone(498);
        failed(devices.register(TestDevice.create(), NOBODY_HAS_IT), 409, "DEVICE_CODE_INVALID");
        assertThat(output.getAll()).doesNotContain("códigos incorrectos");

        failed(devices.register(TestDevice.create(), NOBODY_HAS_IT), 409, "DEVICE_CODE_INVALID");
        failed(devices.register(TestDevice.create(), NOBODY_HAS_IT), 409, "DEVICE_CODE_INVALID");

        assertThat(output.getAll())
                .containsOnlyOnce("códigos incorrectos")
                .contains("500 códigos incorrectos")
                .doesNotContain("no se registran equipos");
        ok(devices.register(tablet, good), 201);
    }

    @Test
    void FR_004_withThreeThousandWrongCodesNobodyRegistersAndTheTechnicalTeamSeesIt(CapturedOutput output)
            throws Exception {
        String good = newCode();
        ok(devices.register(tablet, newCode("Caja 1")), 201);
        wrongFromEveryone(2_998);
        failed(devices.register(TestDevice.create(), NOBODY_HAS_IT), 409, "DEVICE_CODE_INVALID");
        assertThat(output.getAll()).doesNotContain("códigos incorrectos");

        failed(devices.register(TestDevice.create(), NOBODY_HAS_IT), 409, "DEVICE_CODE_INVALID");

        TestDevice another = TestDevice.create();
        failed(devices.register(another, good), 429, "DEVICE_CODE_WAIT");
        assertThat(attempts(another.keyId()))
                .as("con el freno puesto, crear claves no llena la tabla")
                .isEmpty();
        assertThat(output.getAll()).containsOnlyOnce("3000 códigos incorrectos");
        assertThat(ok(devices.register(tablet, good), 200).at("/name").asString())
                .as("quien ya se registró no espera")
                .isEqualTo("Caja 1");
    }

    @Test
    void CU08_E8_sendingTheSameCodeAgainDoesNotRegisterAnotherDevice() throws Exception {
        String code = newCode();
        JsonNode first = ok(devices.register(tablet, code), 201);

        assertThat(ok(devices.register(tablet, code), 200)).isEqualTo(first);
        String other = newCode("Caja 4");
        assertThat(ok(devices.register(tablet, other), 200))
                .as("tampoco gasta otro código")
                .isEqualTo(first);

        assertThat(registered()).isEqualTo(1);
        ok(devices.register(TestDevice.create(), other), 201);
        assertThat(data.history(4)).hasSize(4);
    }

    @Test
    void CU08_E8_theSameDeviceTwiceAtOnceIsOneDevice() throws Exception {
        String code = newCode();

        List<HttpResponse<String>> responses = data.together(
                "select 1 from identity.device_code for update",
                List.of(() -> devices.register(tablet, code), () -> devices.register(tablet, code)));

        assertThat(responses).extracting(HttpResponse::statusCode).containsExactlyInAnyOrder(200, 201);
        assertThat(registered()).isEqualTo(1);
    }

    @Test
    void FR_002_twoDevicesWithTheSameCodeAtOnceLeaveOne() throws Exception {
        String code = newCode();

        List<HttpResponse<String>> responses = data.together(
                "select 1 from identity.device_code for update",
                List.of(() -> devices.register(tablet, code), () -> devices.register(TestDevice.create(), code)));

        assertThat(responses).extracting(HttpResponse::statusCode).containsExactlyInAnyOrder(201, 409);
        assertThat(registered()).isEqualTo(1);
    }

    @Test
    void CU08_E5_aRejectedDeviceNoLongerHasAccessAndNeedsAnotherKey() throws Exception {
        String id =
                devices.registered(elena, tablet, CENTRO, "Caja 3").at("/id").asString();
        ok(devices.reject(elena, id), 200);
        String another = newCode();

        failed(devices.current(tablet), 401, "DEVICE_REMOVED");
        assertThat(ok(devices.current(tablet), 401).at("/title").asString())
                .isEqualTo("Este equipo ya no tiene acceso");
        failed(devices.current(tablet.at(Instant.now().minusSeconds(86_400))), 401, "DEVICE_REMOVED");
        failed(devices.register(tablet, another), 401, "DEVICE_REMOVED");
        ok(devices.register(TestDevice.create(), another), 201);
    }

    @Test
    void FR_008_aDeviceWithoutARegistrationIsToldSo() throws Exception {
        failed(devices.current(tablet), 401, "DEVICE_UNKNOWN");
    }

    @Test
    void FR_008_theClockCanBeFiveMinutesOff() throws Exception {
        devices.registered(elena, tablet, CENTRO, "Caja 3");

        for (int seconds : new int[] {-290, 290}) {
            ok(devices.current(tablet.at(Instant.now().plusSeconds(seconds))), 200);
        }
        for (int seconds : new int[] {-310, 310}) {
            failed(devices.current(tablet.at(Instant.now().plusSeconds(seconds))), 401, "DEVICE_CLOCK");
        }
        failed(devices.current(tablet.at(Instant.ofEpochSecond(99_999_999_999L))), 401, "DEVICE_CLOCK");
    }

    @Test
    void FR_008_aRequestWorksOnlyOnce() throws Exception {
        devices.registered(elena, tablet, CENTRO, "Caja 3");
        TestDevice same = tablet.withNonce("ABEiM0RVZneImaq7zN3u_w");

        ok(devices.current(same), 200);
        failed(devices.current(same), 401, "DEVICE_UNVERIFIED");
        ok(devices.current(tablet), 200);
    }

    @Test
    void FR_008_aSignatureThatDoesNotMatchIsRejectedAndLeavesNothing() throws Exception {
        String code = newCode();
        String body = DeviceWeb.body(code);
        String[] good = tablet.enrollmentHeaders("POST", DEVICES, body, "Content-Type", "application/json");
        String signature = good[3];
        TestDevice other = TestDevice.create();

        unverified(body, "Content-Type", "application/json");
        unverified(body, replaced(good, 3, ""));
        unverified(body, replaced(good, 3, signature.replace("v=1", "v=2")));
        unverified(body, replaced(good, 3, signature + ";x=1"));
        unverified(body, replaced(good, 3, signature.replace("k=", "K=")));
        unverified(body, replaced(good, 3, signature.replaceFirst("t=\\d+", "t=ahora")));
        unverified(body, replaced(good, 3, signature.replaceFirst("t=\\d+", "t=99999999999999999999")));
        unverified(body, replaced(good, 3, signature.replaceFirst("n=[^;]+", "n=corto")));
        unverified(body, replaced(good, 5, other.publicKey()));
        unverified(body, replaced(good, 5, "no-es-una-clave"));
        unverified(body, tablet.headers("POST", DEVICES, body, "Content-Type", "application/json"));
        unverified(body.replace("Moto G84", "Moto G85"), good);
        unverified(body, tablet.enrollmentHeaders("POST", DEVICES + "?a=1", body, "Content-Type", "application/json"));
        unverified(body, tablet.enrollmentHeaders("PUT", DEVICES, body, "Content-Type", "application/json"));

        assertThat(registered()).isZero();
        assertThat(data.db()
                        .sql("select count(*) from identity.device_request")
                        .query(Long.class)
                        .single())
                .isZero();
        ok(devices.app().send("POST", DEVICES, body, good), 201);
    }

    @Test
    void FR_008_aSignedHeaderSentTwiceIsRejected() throws Exception {
        String body = DeviceWeb.body(newCode());
        for (String header :
                List.of("Authorization", "Idempotency-Key", "If-Match", "X-Device-Key", "X-Device-Signature")) {
            String[] once =
                    tablet.enrollmentHeaders("POST", DEVICES, body, "Content-Type", "application/json", header, "uno");
            unverified(body, with(once, header, "dos"));
        }
        unverified(body, tablet.enrollmentHeaders("POST", DEVICES, body, "Idempotency-Key", "-"));
    }

    @Test
    void FR_008_theContentTypeIsAlsoSigned() throws Exception {
        String body = DeviceWeb.body(newCode());
        String[] signed = tablet.enrollmentHeaders("POST", DEVICES, body, "Content-Type", "application/json");
        String[] signedWithout = tablet.enrollmentHeaders("POST", DEVICES, body);

        unverified(body, replaced(signed, 1, "application/json; charset=utf-8"));
        unverified(body, Arrays.copyOfRange(signed, 2, signed.length));
        unverified(body, with(signedWithout, "Content-Type", "application/json"));
        unverified(body, with(signedWithout, "Content-Type", "-"));
        unverified(body, with(signed, "Content-Type", "application/json"));
        unverified(body, with(signed, "Content-Type", "text/plain"));

        assertThat(registered()).isZero();
        ok(devices.app().send("POST", DEVICES, body, signed), 201);
    }

    /** OkHttp puede agregar el {@code charset}: se firma lo que sale. */
    @Test
    void FR_008_theContentTypeWithItsCharsetIsAccepted() throws Exception {
        String body = DeviceWeb.body(newCode());

        ok(
                devices.app()
                        .send(
                                "POST",
                                DEVICES,
                                body,
                                tablet.enrollmentHeaders(
                                        "POST", DEVICES, body, "Content-Type", "application/json; charset=utf-8")),
                201);
    }

    @Test
    void FR_008_aBodyLargerThanARegistrationIsNotRead() throws Exception {
        String body = DeviceWeb.body("x".repeat(4 * 1024));

        failed(
                devices.app()
                        .send(
                                "POST",
                                DEVICES,
                                body,
                                tablet.enrollmentHeaders("POST", DEVICES, body, "Content-Type", "application/json")),
                413,
                "REQUEST_TOO_LARGE");
    }

    @Test
    void FR_033_theServerChecksEachField() throws Exception {
        String empty = "{\"code\":\"\"}";
        JsonNode problem = ok(send(empty), 422);

        assertThat(problem.at("/errors")
                        .valueStream()
                        .map(error -> error.at("/field").asString()))
                .containsExactly("code", "model");
        JsonNode blank = ok(send("{\"code\":\"K7M492QX\",\"model\":\" \"}"), 422);
        assertThat(blank.at("/errors/0/field").asString()).isEqualTo("model");
        failed(send("{"), 400, "BAD_REQUEST");
        assertThat(attempts("*")).as("no son códigos incorrectos").isEmpty();
    }

    @Test
    void FR_031_thePersonAndTheDeviceDoNotReplaceEachOther() throws Exception {
        devices.registered(elena, tablet, CENTRO, "Caja 3");
        String token = "Bearer " + new TestTokens(issuer).valid(H1Data.id("210"));

        failed(devices.app().get(CURRENT, "Authorization", token), 401, "DEVICE_UNVERIFIED");
        failed(devices.app().get("/mobile/me", tablet.headers("GET", "/mobile/me", "")), 401, "UNAUTHENTICATED");
        assertThat(devices.app()
                        .send("HEAD", CURRENT, "", "Authorization", token)
                        .statusCode())
                .isEqualTo(403);
    }

    @Test
    void R10_theLastUseIsWrittenAtMostEveryFiveMinutes() throws Exception {
        devices.registered(elena, tablet, CENTRO, "Caja 3");
        lastSeen("now() - interval '4 minutes'");
        String before = lastSeen();

        ok(devices.current(tablet), 200);
        assertThat(lastSeen()).isEqualTo(before);

        lastSeen("now() - interval '6 minutes'");
        ok(devices.current(tablet), 200);
        assertThat(data.db()
                        .sql("select last_seen_at > now() - interval '1 minute' from identity.device")
                        .query(Boolean.class)
                        .single())
                .isTrue();
    }

    private void lastSeen(String when) {
        data.db().sql("update identity.device set last_seen_at = " + when).update();
    }

    private String lastSeen() {
        return data.db()
                .sql("select last_seen_at::text from identity.device")
                .query(String.class)
                .single();
    }

    private String newCode() throws Exception {
        return newCode("Caja 3");
    }

    private String newCode(String name) throws Exception {
        return devices.code(elena, CENTRO, name).at("/code").asString();
    }

    private void wrongFromEveryone(int failures) {
        data.db()
                .sql("insert into identity.device_code_attempt values ('*', ?, now(), null)")
                .param(failures)
                .update();
    }

    private HttpResponse<String> send(String body) throws Exception {
        return devices.app()
                .send(
                        "POST",
                        DEVICES,
                        body,
                        tablet.enrollmentHeaders("POST", DEVICES, body, "Content-Type", "application/json"));
    }

    private void unverified(String body, String... headers) throws Exception {
        failed(devices.app().send("POST", DEVICES, body, headers), 401, "DEVICE_UNVERIFIED");
    }

    private static String[] with(String[] headers, String name, String value) {
        return Stream.concat(Stream.of(headers), Stream.of(name, value)).toArray(String[]::new);
    }

    private static String[] replaced(String[] headers, int position, String value) {
        String[] changed = headers.clone();
        changed[position] = value;
        return changed;
    }

    private long registered() {
        return data.db()
                .sql("select count(*) from identity.device")
                .query(Long.class)
                .single();
    }

    private List<Integer> attempts(String source) {
        return data.db()
                .sql("select failures from identity.device_code_attempt where source = ?")
                .param(source)
                .query(Integer.class)
                .list();
    }
}
