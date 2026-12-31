package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.AccountOwner;
import com.techstore.identity.application.port.in.system.SettleAccountChangesUseCase;
import com.techstore.identity.application.port.out.CodeCheckCount;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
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
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Encender, cambiar y apagar el código del celular desde Mi cuenta, con el Keycloak real (T094, R21 a R23). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class OwnPhoneIT {

    private static final String WRONG = "000000";

    @LocalServerPort
    int port;

    @Value("${techstore.web.issuer}")
    String issuer;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    CodeCheckCount checks;

    @Autowired
    SettleAccountChangesUseCase job;

    @BeforeEach
    void load() {
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        AccessData.clear(dataSource);
    }

    @Test
    void CU08_E38_onlyAGoodCodeLetsHimConnectAnotherPhoneAndTheOldOneStopsWorking() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        AccountOwner.Web other = ana.web(port);
        String app = ana.app(port);
        String old = ana.phones().getFirst();

        assertField(mine.startPhone(null), "REQUIRED");
        assertField(mine.startPhone("12"), "INVALID_FORMAT");
        assertField(mine.startPhone(WRONG), "PHONE_CODE_INVALID");
        assertThat(permits()).as("sin un código bueno no hay permiso").isZero();
        String code = ana.code();
        HttpResponse<String> step = mine.startPhone(code);
        assertThat(step.statusCode()).as(step.body()).isEqualTo(200);
        assertField(other.startPhone(code), "PHONE_CODE_INVALID");

        String fresh = mine.connect(mine.open(step));
        mine.assertSettled("PHONE_CHANGED");

        assertThat(ana.phones()).hasSize(1).doesNotContain(old);
        assertThat(mine.me()).isEqualTo(200);
        assertThat(other.me()).isEqualTo(401);
        assertThat(AccountOwner.appMe(port, app)).isEqualTo(401);
        assertThat(permits()).as("el permiso se gasta").isZero();
        ana.phone = fresh;
        // Keycloak da la hora del ingreso en segundos: uno en el mismo segundo del cambio parece anterior y se cierra
        Thread.sleep(1_100);
        assertThat(ana.web(port).me()).as("entra con el nuevo").isEqualTo(200);
        assertHistory("user.phone_changed|" + ana.id + "|WEB");
    }

    @Test
    void R22_aPhoneConnectedWhenThePermitExpiredIsRemoved() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        HttpResponse<String> page = mine.open(mine.startPhone(ana.code()));
        db.sql("""
                update identity.phone_change
                set granted_at = now() - interval '11 minutes', expires_at = now() - interval '1 minute'
                """).update();

        assertDiscarded(ana, () -> mine.connect(page));
        mine.assertSignedOut();
    }

    @Test
    void R22_thePermitOfAnotherSessionDoesNotCount() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        AccountOwner.Web stranger = ana.web(port);
        assertThat(mine.startPhone(ana.code()).statusCode()).isEqualTo(200);

        assertDiscarded(ana, () -> stranger.connect(stranger.connectPhoneByHand()));

        mine.assertSignedOut();
        stranger.assertSignedOut();
        assertHistory("user.phone_discarded||SYSTEM");
    }

    @Test
    void R22_threePhonesWithoutPermitLeaveOnlyTheFirst() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);

        assertDiscarded(ana, () -> {
            mine.connect(mine.connectPhoneByHand());
            mine.connect(mine.connectPhoneByHand());
        });

        mine.assertSignedOut();
    }

    @Test
    void R22_thePermitWorksOnlyOnce() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        mine.connect(mine.open(mine.startPhone(ana.code())));
        String accepted = ana.phones().getLast();
        mine.connect(mine.connectPhoneByHand());

        job.settleAll();

        assertThat(ana.phones()).containsExactly(accepted);
        mine.assertSignedOut();
    }

    /** No tenía ninguno: se quita el nuevo y sus sesiones siguen, porque nadie probó saber más que ella. */
    @Test
    void R22_withoutAPreviousPhoneTheUnauthorizedOneIsAlsoRemoved() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web mine = ana.web(port);
        mine.connect(mine.connectPhoneByHand());

        job.settleAll();

        assertThat(ana.phones()).isEmpty();
        assertThat(mine.me()).isEqualTo(200);
        assertThat(account(mine).path("connected").asBoolean()).isFalse();
    }

    @Test
    void R22_theUnauthorizedPhoneIsNotEnoughToEnterWithTheCode() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web mine = ana.web(port);
        ana.phone = mine.connect(mine.connectPhoneByHand());
        Thread.sleep(1_100);

        AccountOwner.Web later = ana.web(port);

        assertThat(ana.phones()).isEmpty();
        makeAdministrator(ana);
        assertThat(later.browser.get("/api/users").statusCode()).isEqualTo(403);
    }

    @Test
    void CU08_E40_turnsTheCodeOnAndOffWithoutClosingHerSession() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web mine = ana.web(port);
        assertProblem(mine.turnOff(WRONG), 409, "PHONE_NOT_CONNECTED");

        ana.phone = mine.connect(mine.open(mine.startPhone(null)));
        mine.assertSettled("PHONE_CONNECTED");
        assertThat(account(mine).path("connected").asBoolean()).isTrue();
        assertThat(ana.phones()).hasSize(1);

        assertField(mine.turnOff(WRONG), "PHONE_CODE_INVALID");
        assertThat(ana.phones()).hasSize(1);
        HttpResponse<String> off = mine.turnOff(ana.code());
        assertThat(off.statusCode()).as(off.body()).isEqualTo(204);

        assertThat(ana.phones()).isEmpty();
        assertThat(mine.me()).isEqualTo(200);
        assertThat(account(mine).path("connected").asBoolean()).isFalse();
        assertHistory("user.phone_connected|" + ana.id + "|WEB", "user.phone_disconnected|" + ana.id + "|WEB");
    }

    @Test
    void CU08_E41_whoMustUseTheCodeCannotTurnItOffByAskingDirectly() throws Exception {
        AccountOwner elena = new AccountOwner(dataSource, issuer, "administrador", true, false);
        AccountOwner.Web mine = elena.web(port);

        assertThat(account(mine).path("required").asBoolean()).isTrue();
        assertProblem(mine.turnOff(elena.code()), 409, "PHONE_REQUIRED");

        assertThat(elena.phones()).hasSize(1);
        assertThat(count("code_check")).as("ni siquiera se comprueba").isZero();
    }

    /** R23: la sesión entró con código, pero ya no hay celular que la respalde. */
    @Test
    void R23_sensitiveAccessEndsWhenTheCodeIsTurnedOff() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        HttpResponse<String> off = mine.turnOff(ana.code());
        assertThat(off.statusCode()).as(off.body()).isEqualTo(204);

        makeAdministrator(ana);

        assertThat(mine.browser.get("/api/users").statusCode()).isEqualTo(403);
    }

    /** Esa sesión probó tener el celular de antes, no el que está conectado ahora. */
    @Test
    void R23_turningTheCodeOnAgainDoesNotGiveSensitiveAccessBack() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        assertThat(mine.turnOff(ana.code()).statusCode()).isEqualTo(204);
        ana.phone = mine.connect(mine.open(mine.startPhone(null)));
        mine.assertSettled("PHONE_CONNECTED");
        makeAdministrator(ana);

        assertThat(mine.browser.get("/api/users").statusCode()).isEqualTo(403);

        Thread.sleep(1_100);
        assertThat(ana.web(port).browser.get("/api/users").statusCode())
                .as("con el código al ingresar, sí")
                .isEqualTo(200);
    }

    /** Keycloak lo borró, pero la respuesta no llegó: repetir termina lo que faltaba. */
    @Test
    void R23_turningOffAgainFinishesWhatWasLeftHalfway() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        String code = ana.code();
        ana.losePhones();

        assertThat(mine.turnOff(code).statusCode()).isEqualTo(204);

        assertThat(account(mine).path("connected").asBoolean()).isFalse();
        assertHistory("user.phone_disconnected|" + ana.id + "|WEB");
        assertProblem(mine.turnOff(code), 409, "PHONE_NOT_CONNECTED");
    }

    /** Sabe la contraseña y dejó su ingreso a medias; el celular lo conectó la dueña en otra sesión. */
    @Test
    void R10_aLoginLeftHalfwayDoesNotBorrowThePhoneOfAnotherSession() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web stranger = ana.new Web(port);
        HttpResponse<String> halfway = stranger.loginLeftHalfway();
        AccountOwner.Web mine = ana.web(port);
        ana.phone = mine.connect(mine.open(mine.startPhone(null)));
        mine.assertSettled("PHONE_CONNECTED");
        makeAdministrator(ana);

        stranger.follow(stranger.pages.cancel(halfway));

        assertThat(stranger.me()).isEqualTo(200);
        assertThat(stranger.browser.get("/api/users").statusCode()).isEqualTo(403);
    }

    /** El ERP se cerró por tiempo, pero la página de ingreso de ese navegador sigue abierta (R22). */
    @Test
    void R22_withoutTheErpOpenAPhoneConnectedByHandIsRemoved() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web stranger = ana.new Web(port);
        stranger.pages.login(ana.username, ana.password);
        stranger.connect(stranger.connectPhoneByHand());
        assertThat(ana.phones()).hasSize(1);

        job.settleAll();

        assertThat(ana.phones()).isEmpty();
        assertHistory("user.phone_discarded||SYSTEM");
    }

    @Test
    void R20_changingThePasswordElsewhereCancelsThePermit() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web closed = ana.web(port);
        AccountOwner.Web mine = ana.web(port);
        assertThat(closed.startPhone(null).statusCode()).isEqualTo(200);

        mine.changePassword("Silla-verde-2027");
        job.settleAll();

        assertThat(permits()).isZero();
        closed.assertSignedOut();
        assertThat(mine.me()).isEqualTo(200);
    }

    /** Lo quitaron antes de que el ERP se enterara: el historial no dice que lo conectó sin permiso. */
    @Test
    void R22_aPhoneThatIsAlreadyGoneIsNotCalledUnauthorized() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web mine = ana.web(port);
        mine.connect(mine.open(mine.startPhone(null)));
        ana.losePhones();

        job.settleAll();

        assertHistory("user.phone_discarded||SYSTEM");
        assertThat(db.sql("select detail from audit.audit_entry")
                        .query(String.class)
                        .single())
                .contains("Ya no estaba")
                .doesNotContain("sin permiso");
    }

    @Test
    void R21_theFifthWrongCodeLocksTheAccount() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        for (int i = 0; i < 4; i++) {
            assertField(mine.startPhone(WRONG), "PHONE_CODE_INVALID");
            // Dos fallas en menos de un segundo bloquean antes: Keycloak las toma por un programa
            Thread.sleep(1_050);
        }

        assertWait(mine.startPhone(WRONG), "ACCOUNT_LOCKED");
        assertWait(mine.startPhone(ana.code()), "ACCOUNT_LOCKED");
        assertWait(mine.turnOff(ana.code()), "ACCOUNT_LOCKED");
    }

    /** También cuentan los buenos: cada uno reinicia el conteo de Keycloak. */
    @Test
    void R21_theSixthCheckInFifteenMinutesWaits() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        db.sql("insert into identity.code_check (user_id, checks, window_started_at) values (?, 4, now())")
                .param(ana.id)
                .update();

        assertThat(mine.startPhone(ana.code()).statusCode()).isEqualTo(200);
        assertWait(mine.startPhone(ana.code()), "CODE_CHECK_WAIT");
        assertWait(mine.turnOff(ana.code()), "CODE_CHECK_WAIT");

        db.sql("update identity.code_check set window_started_at = now() - interval '16 minutes'")
                .update();
        assertThat(mine.startPhone(ana.code()).statusCode()).isEqualTo(200);
    }

    @Test
    void R21_checksAtTheSameTimeNeverPassTheLimit() throws Exception {
        AccountOwner ana = seller(false);
        Instant now = Instant.now();
        List<Future<Optional<Instant>>> running = new ArrayList<>();
        try (ExecutorService threads = Executors.newVirtualThreadPerTaskExecutor()) {
            for (int i = 0; i < 20; i++) {
                running.add(threads.submit(() -> checks.add(ana.id, 5, now, now.minusSeconds(900))));
            }
        }

        int passed = 0;
        for (Future<Optional<Instant>> one : running) {
            passed += one.get().isEmpty() ? 1 : 0;
        }
        assertThat(passed).isEqualTo(5);
    }

    /**
     * Mientras nadie aplicó el cambio, el celular anterior todavía sirve: ese ingreso lo aplica y se cierra junto con las
     * demás sesiones.
     */
    @Test
    void R22_aLoginWithTheOldPhoneInTheMiddleOfTheChangeAppliesIt() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        String old = ana.phones().getFirst();
        mine.connect(mine.open(mine.startPhone(ana.code())));

        AccountOwner.Web later = ana.web(port);

        assertThat(ana.phones()).hasSize(1).doesNotContain(old);
        later.assertSignedOut();
        assertThat(mine.me()).as("la que hizo el cambio sigue").isEqualTo(200);
        mine.assertSettled("PHONE_CHANGED");
    }

    private interface Step {
        void run() throws Exception;
    }

    /** Se conecta sin permiso: queda el de antes y el historial dice que lo quitó el sistema. */
    private void assertDiscarded(AccountOwner owner, Step connect) throws Exception {
        List<String> before = owner.phones();
        connect.run();
        assertThat(owner.phones().size()).isGreaterThan(1);

        job.settleAll();

        assertThat(owner.phones()).isEqualTo(before);
    }

    private AccountOwner seller(boolean withPhone) {
        return new AccountOwner(dataSource, issuer, "vendedor", withPhone, false);
    }

    private void makeAdministrator(AccountOwner owner) {
        db.sql("""
                        insert into identity.user_profile (id, user_id, profile_id, branch_id)
                        select uuidv7(), ?, id, null from identity.profile where code = 'ADMIN'
                        """).param(owner.id).update();
    }

    private JsonNode account(AccountOwner.Web web) throws Exception {
        HttpResponse<String> response = web.browser.get("/api/me/account");
        assertThat(response.statusCode()).as(response.body()).isEqualTo(200);
        return JsonMapper.shared().readTree(response.body()).path("phone");
    }

    private static void assertField(HttpResponse<String> response, String code) {
        assertThat(response.statusCode()).as(response.body()).isEqualTo(422);
        JsonNode error =
                JsonMapper.shared().readTree(response.body()).path("errors").path(0);
        assertThat(error.path("field").asString()).isEqualTo("code");
        assertThat(error.path("code").asString()).isEqualTo(code);
    }

    private static void assertProblem(HttpResponse<String> response, int status, String code) {
        assertThat(response.statusCode()).as(response.body()).isEqualTo(status);
        assertThat(JsonMapper.shared().readTree(response.body()).path("code").asString())
                .isEqualTo(code);
    }

    private static void assertWait(HttpResponse<String> response, String code) {
        assertProblem(response, 429, code);
        assertThat(response.headers().firstValueAsLong("retry-after").orElse(0)).isBetween(1L, 900L);
    }

    private long permits() {
        return count("phone_change");
    }

    private long count(String table) {
        return db.sql("select count(*) from identity." + table)
                .query(Long.class)
                .single();
    }

    private void assertHistory(String... entries) {
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(
                        () -> assertThat(db.sql("""
                                select action || '|' || coalesce(actor_id::text, '') || '|' || channel
                                from audit.audit_entry order by seq
                                """).query(String.class).list()).containsExactly(entries));
    }
}
