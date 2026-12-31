package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doCallRealMethod;
import static org.mockito.Mockito.doThrow;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.AuditData;
import com.techstore.channels.webbff.KeycloakTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.AccountOwner;
import com.techstore.identity.AccountPages;
import com.techstore.identity.application.port.in.system.SettleAccountChangesUseCase;
import com.techstore.identity.application.port.out.AccountChanges;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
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
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

/**
 * Lo que cada persona cambia en la página de ingreso llega al ERP una sola vez y cierra sus demás sesiones, con el
 * Keycloak real (T093, FR-023, CU-08-E35 y E38, research R19 y R20).
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, KeycloakTestConfig.class})
class SettleAccountChangesIT {

    private static final String NEW_PASSWORD = "Silla-verde-2027";

    @LocalServerPort
    int port;

    @Value("${techstore.web.issuer}")
    String issuer;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @Autowired
    UserLogins logins;

    /** Lo que llama el trabajo de cada 20 segundos. */
    @Autowired
    SettleAccountChangesUseCase job;

    @MockitoSpyBean
    AccountProvider accounts;

    @MockitoSpyBean
    AccountChanges changes;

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
    void CU08_E35_theOtherSessionsCloseAndTheOneThatChangedItStays() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web mine = ana.web(port);
        AccountOwner.Web other = ana.web(port);
        String app = ana.app(port);
        assertThat(AccountOwner.appMe(port, app)).isEqualTo(200);

        mine.changePassword(NEW_PASSWORD);

        mine.assertSettled("PASSWORD_CHANGED");
        mine.assertSettled("PASSWORD_CHANGED");
        assertThat(mine.me()).isEqualTo(200);
        assertThat(other.me()).isEqualTo(401);
        assertThat(AccountOwner.appMe(port, app)).isEqualTo(401);
        assertHistory("user.password_changed|" + ana.id + "|WEB|Chrome en Windows");
    }

    /** FR-023: también quien cierra la ventana antes de volver, en menos de 60 segundos. */
    @Test
    void CU08_E35_theSameHappensWithoutComingBackToMyAccount() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web mine = ana.web(port);
        AccountOwner.Web other = ana.web(port);
        mine.changePassword(NEW_PASSWORD);

        job.settleAll();

        assertThat(other.me()).isEqualTo(401);
        assertThat(mine.me()).isEqualTo(200);
        mine.assertSettled("PASSWORD_CHANGED");
    }

    @Test
    void R19_whenBothArriveAtOnceTheChangeIsAppliedOnce() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web mine = ana.web(port);
        mine.changePassword(NEW_PASSWORD);

        try (ExecutorService threads = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<?>> running = new ArrayList<>();
            for (int i = 0; i < 4; i++) {
                running.add(threads.submit(job::settleAll));
            }
            mine.assertSettled("PASSWORD_CHANGED");
            for (Future<?> one : running) {
                one.get();
            }
        }

        assertHistory("user.password_changed|" + ana.id + "|WEB|Chrome en Windows");
    }

    @Test
    void CU08_E39_cancellingReturnsAnEmptyList() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web mine = ana.web(port);
        mine.assertSettled();

        Thread.sleep(1_100);
        HttpResponse<String> page = mine.open(mine.post("/api/me/password/start", ""));
        HttpResponse<String> form = mine.pages.fill(page, java.util.Map.of("password", ana.password));
        assertThat(AccountPages.location(mine.follow(mine.pages.cancel(form)))).endsWith("/mi-cuenta/listo");

        mine.assertSettled();
        assertThat(mine.me()).isEqualTo(200);
    }

    /** R19: con algo pendiente nunca una lista vacía, que se leería como «canceló». */
    @Test
    void R22_ifKeycloakFailsOnlyTheRemovalIsRetriedAndTheNewPhoneStays() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        String old = ana.phones().getFirst();
        mine.connect(mine.open(mine.startPhone(ana.code())));
        doThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"))
                .when(accounts)
                .removePhone(eq(ana.sub), any());

        assertThat(mine.settle().statusCode()).isEqualTo(503);
        job.settleAll();
        assertThat(mine.settle().statusCode()).isEqualTo(503);
        assertThat(mine.me()).isEqualTo(200);

        doCallRealMethod().when(accounts).removePhone(eq(ana.sub), any());
        job.settleAll();
        mine.assertSettled("PHONE_CHANGED");
        assertThat(ana.phones()).hasSize(1).doesNotContain(old);
        assertHistory("user.phone_changed|" + ana.id + "|WEB|Chrome en Windows");
    }

    @Test
    void R22_ifTheDatabaseFailsAfterTheRemovalTheRetryDoesNotTouchTheGoodPhone() throws Exception {
        AccountOwner ana = seller(true);
        AccountOwner.Web mine = ana.web(port);
        String old = ana.phones().getFirst();
        mine.connect(mine.open(mine.startPhone(ana.code())));
        doThrow(new DataAccessResourceFailureException("sin base"))
                .doCallRealMethod()
                .when(changes)
                .markApplied(any(), any());

        assertThat(mine.settle().statusCode()).isEqualTo(500);
        assertThat(ana.phones()).hasSize(1).doesNotContain(old);
        List<String> after = ana.phones();

        mine.assertSettled("PHONE_CHANGED");
        assertThat(ana.phones()).isEqualTo(after);
    }

    @Test
    void CU08_E35_theFirstLoginWithATemporaryPasswordKeepsItsOwnSession() throws Exception {
        AccountOwner ana = new AccountOwner(dataSource, issuer, "vendedor", false, true);
        AccountOwner.Web mine = ana.new Web(port);
        HttpResponse<String> create = mine.typeCredentials();

        HttpResponse<String> in = mine.follow(mine.pages.newPassword(create, NEW_PASSWORD));

        assertThat(AccountPages.location(in)).endsWith(":4200/");
        job.settleAll();
        assertThat(mine.me()).isEqualTo(200);
    }

    @Test
    void CU08_E38_theFirstPhoneOfWhoeverMustUseItKeepsItsOwnSession() throws Exception {
        AccountOwner elena = new AccountOwner(dataSource, issuer, "administrador", false, false);
        accounts.setPhoneRequired(elena.sub, true);
        AccountOwner.Web mine = elena.new Web(port);

        mine.connect(mine.typeCredentials());

        job.settleAll();
        assertThat(mine.me()).isEqualTo(200);
        assertThat(mine.browser.get("/api/users").statusCode())
                .as("cuenta como ingreso con código")
                .isEqualTo(200);
        assertThat(elena.phones()).hasSize(1);
        assertHistory("user.phone_connected|" + elena.id + "|WEB|");
    }

    @Test
    void R20_twoChangesFromDifferentSessionsKeepOnlyTheLastOne() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web first = ana.web(port);
        first.changePassword(NEW_PASSWORD);
        // Keycloak da la hora del ingreso en segundos: uno en el mismo segundo del cambio parece anterior y se cierra
        Thread.sleep(1_100);
        AccountOwner.Web second = ana.web(port);
        second.changePassword("Lampara-azul-2027");

        job.settleAll();

        assertThat(first.me()).isEqualTo(401);
        assertThat(second.me()).isEqualTo(200);
    }

    @Test
    void R20_ifTheAdministratorClosedTheSessionsInBetweenNoneIsKept() throws Exception {
        AccountOwner ana = seller(false);
        AccountOwner.Web mine = ana.web(port);
        mine.changePassword(NEW_PASSWORD);
        // El reloj de Docker puede ir algo adelantado: el corte es posterior al cambio
        logins.closeSessions(ana.id, Instant.now().plusSeconds(2));

        job.settleAll();

        assertThat(mine.me()).isEqualTo(401);
    }

    private AccountOwner seller(boolean withPhone) {
        return new AccountOwner(dataSource, issuer, "vendedor", withPhone, false);
    }

    private void assertHistory(String... entries) {
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(
                        () -> assertThat(db.sql("""
                                select action || '|' || actor_id || '|' || channel || '|' || coalesce(client, '')
                                from audit.audit_entry order by seq
                                """).query(String.class).list()).containsExactly(entries));
    }
}
