package com.techstore.identity.infrastructure.event;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.AccessData;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.api.events.UserProfilesChanged;
import com.techstore.identity.application.CatalogData;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.id.Uuid7;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.modulith.events.FailedEventPublications;
import org.springframework.modulith.events.ResubmissionOptions;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Sincronización del grupo {@code codigo-celular} en Keycloak con reintento ante fallos (T035, research R9 y R11). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class KeycloakSyncListenerIT {

    private static final UUID ELENA = UUID.fromString("01940000-0000-7000-8000-000000000010");
    private static final UUID ELENA_SUB = UUID.fromString("01940000-0000-7000-8000-000000000210");
    private static final UUID SILVIA_SUB = UUID.fromString("01940000-0000-7000-8000-000000000217");
    private static final UUID MARCO = UUID.fromString("01940000-0000-7000-8000-000000000018");
    private static final UUID MARCO_SUB = UUID.fromString("01940000-0000-7000-8000-000000000218");

    @MockitoBean
    AccountProvider accounts;

    @Autowired
    ApplicationEventPublisher events;

    @Autowired
    TransactionTemplate transaction;

    @Autowired
    FailedEventPublications failedEvents;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @BeforeEach
    void load() {
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
    }

    @AfterEach
    void clear() {
        db.sql("delete from platform.event_publication").update();
        AccessData.clear(dataSource);
    }

    @Test
    void movesUsersIntoOrOutOfPhoneGroupWhenAccessChanges() {
        doNothing().when(accounts).setPhoneRequired(ELENA_SUB, true);
        doNothing().when(accounts).setPhoneRequired(MARCO_SUB, false);

        transaction.executeWithoutResult(status -> {
            events.publishEvent(new UserProfilesChanged(
                    Uuid7.next(),
                    Instant.now(),
                    Actor.system(),
                    ELENA,
                    "Elena Paredes",
                    UserProfilesChanged.Kind.ASSIGNMENTS,
                    "Cambio",
                    List.of()));
            events.publishEvent(new UserAccountChanged(
                    Uuid7.next(),
                    Instant.now(),
                    Actor.system(),
                    MARCO,
                    "Marco Huamán",
                    UserAccountChanged.Kind.CREATED,
                    null,
                    List.of()));
        });

        await().atMost(Duration.ofSeconds(10)).untilAsserted(() -> {
            verify(accounts).setPhoneRequired(ELENA_SUB, true);
            verify(accounts).setPhoneRequired(MARCO_SUB, false);
        });
    }

    @Test
    void retriesWhenKeycloakIsUnavailable() {
        doThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"))
                .doNothing()
                .when(accounts)
                .setPhoneRequired(ELENA_SUB, true);

        UUID adminProfile = db.sql("select id from identity.profile where code = 'ADMIN'")
                .query(UUID.class)
                .single();

        transaction.executeWithoutResult(status -> events.publishEvent(new ProfileChanged(
                Uuid7.next(),
                Instant.now(),
                Actor.system(),
                adminProfile,
                "Administrador",
                ProfileChanged.Kind.UPDATED,
                "Ajuste",
                List.of())));

        await().atMost(Duration.ofSeconds(10)).until(() -> pendingForListener() == 1);

        failedEvents.resubmit(ResubmissionOptions.defaults().withMinAge(Duration.ZERO));

        await().atMost(Duration.ofSeconds(10)).until(() -> pendingForListener() == 0);
        verify(accounts, org.mockito.Mockito.times(2)).setPhoneRequired(ELENA_SUB, true);
    }

    @Test
    void oneFailureDoesNotStopTheOthersNorHoldsATransactionOpen() {
        UUID supervisor = db.sql("select id from identity.profile where code = 'SUPERVISOR'")
                .query(UUID.class)
                .single();
        db.sql("""
                insert into identity.user_profile (id, user_id, profile_id, branch_id)
                select uuidv7(), id, ?, '01940000-0000-7000-8000-000000000104'::uuid
                from identity.app_user where id in (?, ?)
                """).params(supervisor, ELENA, MARCO).update();
        Set<UUID> synced = ConcurrentHashMap.newKeySet();
        List<Boolean> openTransactions = new CopyOnWriteArrayList<>();
        doAnswer(call -> {
                    openTransactions.add(TransactionSynchronizationManager.isActualTransactionActive());
                    synced.add(call.getArgument(0));
                    throw new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE");
                })
                .when(accounts)
                .setPhoneRequired(any(), anyBoolean());

        transaction.executeWithoutResult(status -> events.publishEvent(new ProfileChanged(
                Uuid7.next(),
                Instant.now(),
                Actor.system(),
                supervisor,
                "Supervisor",
                ProfileChanged.Kind.UPDATED,
                "Ajuste",
                List.of())));

        await().atMost(Duration.ofSeconds(10)).until(() -> synced.containsAll(List.of(ELENA_SUB, MARCO_SUB)));
        assertThat(openTransactions).isNotEmpty().containsOnly(false);
        // Sigue pendiente: el trabajo de cada minuto la vuelve a entregar
        assertThat(pendingForListener()).isEqualTo(1);
    }

    @Test
    void R11_takesToKeycloakHowTheAccountIsNow() {
        db.sql("update identity.app_user set status = 'INACTIVO' where id = ?")
                .param(MARCO)
                .update();

        publish(MARCO, UserAccountChanged.Kind.DEACTIVATED);
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() -> {
            verify(accounts).setEnabled(MARCO_SUB, false);
            verify(accounts).closeSessions(MARCO_SUB);
        });

        // Elena sigue activa: una baja que llega tarde no la apaga
        publish(ELENA, UserAccountChanged.Kind.DEACTIVATED);
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> verify(accounts).setEnabled(ELENA_SUB, true));
        verify(accounts, never()).closeSessions(ELENA_SUB);

        publish(ELENA, UserAccountChanged.Kind.SESSIONS_CLOSED);
        await().atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> verify(accounts).closeSessions(ELENA_SUB));
    }

    private void publish(UUID user, UserAccountChanged.Kind kind) {
        transaction.executeWithoutResult(status -> events.publishEvent(new UserAccountChanged(
                Uuid7.next(), Instant.now(), Actor.system(), user, "Persona", kind, "Prueba", List.of())));
    }

    private int pendingForListener() {
        return db.sql("select count(*) from platform.event_publication where listener_id like ?")
                .param("%KeycloakSyncListener%")
                .query(Integer.class)
                .single();
    }

    @Test
    void RFLIC01_turningOnAPackageReviewsWhoNeedsTheCodeAndRetriesIfKeycloakFails() {
        doThrow(new BusinessException(ErrorKind.UNAVAILABLE, "IDENTITY_PROVIDER_UNAVAILABLE"))
                .doNothing()
                .when(accounts)
                .setPhoneRequired(SILVIA_SUB, true);
        CatalogData.load(dataSource);
        try {
            CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);
            assertThat(requiresCode(SILVIA_SUB)).isFalse();

            transaction.executeWithoutResult(
                    status -> CatalogData.contract(dataSource, events, PackageCode.BASIC, PackageCode.FINANCE_PAYROLL));

            await().atMost(Duration.ofSeconds(10)).until(() -> pendingForListener() == 1);
            failedEvents.resubmit(ResubmissionOptions.defaults().withMinAge(Duration.ZERO));
            await().atMost(Duration.ofSeconds(10)).until(() -> pendingForListener() == 0);
            verify(accounts, org.mockito.Mockito.times(2)).setPhoneRequired(SILVIA_SUB, true);
        } finally {
            CatalogData.clear(dataSource);
        }
    }

    private boolean requiresCode(UUID sub) {
        return db.sql("""
                        select exists (select 1 from identity.v_user_access v
                        join identity.app_user u on u.id = v.user_id where u.keycloak_sub = ? and v.sensitive)
                        """).param(sub).query(Boolean.class).single();
    }
}
