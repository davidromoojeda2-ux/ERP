package com.techstore.audit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.awaitility.Awaitility.await;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.api.AuditApi;
import com.techstore.audit.api.DeniedAttempt;
import com.techstore.audit.application.port.in.system.VerifyAuditTrailUseCase;
import com.techstore.audit.application.port.in.system.VerifyAuditTrailUseCase.Review;
import com.techstore.identity.api.events.DeviceChanged;
import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.api.events.UserProfilesChanged;
import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import com.techstore.shared.id.Uuid7;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.support.TransactionTemplate;

/** El registro se llena con los eventos y no se puede alterar sin que se note (CU19_E56, FR-037, research R8). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class AuditTrailIT {

    private static final UUID BEATRIZ = UUID.fromString("01940000-0000-7000-8000-000000000011");
    private static final Actor ACTOR = new Actor(BEATRIZ, "Beatriz Luna", Actor.Channel.WEB, "Chrome en Windows");

    @Autowired
    ApplicationEventPublisher events;

    @Autowired
    TransactionTemplate transaction;

    @Autowired
    AuditApi audit;

    @Autowired
    VerifyAuditTrailUseCase verify;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @BeforeEach
    void start() {
        waitForDeliveries();
        AuditData.clear(dataSource);
    }

    @AfterEach
    void clear() {
        waitForDeliveries();
        AuditData.clear(dataSource);
    }

    @Test
    void FR_037_aChangeKeepsWhoWhenWhereBeforeAndAfter() {
        Instant at = Instant.parse("2027-02-03T15:20:00Z");
        UUID profile = UUID.randomUUID();

        publish(new ProfileChanged(
                UUID.randomUUID(),
                at,
                ACTOR,
                profile,
                "Cajero",
                ProfileChanged.Kind.UPDATED,
                "Campaña escolar",
                List.of(new FieldChange("Descuento máximo", "5 %", "10 %"), new FieldChange("Clientes", null, "Ver"))));

        assertThat(db.sql("""
                        select concat_ws('|', seq, at at time zone 'UTC', actor_id, actor_name, channel, client, action,
                            entity_type, entity_id, entity_label, outcome, reason, detail)
                        from audit.audit_entry
                        """).query(String.class).list())
                .containsExactly("1|2027-02-03 15:20:00|" + BEATRIZ
                        + "|Beatriz Luna|WEB|Chrome en Windows|profile.updated|PROFILE|" + profile
                        + "|Cajero|DONE|Campaña escolar|"
                        + "{\"changes\":[{\"field\":\"Descuento máximo\",\"before\":\"5 %\",\"after\":\"10 %\"},"
                        + "{\"field\":\"Clientes\",\"before\":null,\"after\":\"Ver\"}]}");
        assertThat(verify.execute()).isEqualTo(new Review(1, true));
    }

    @Test
    void changesOfPeopleAndOfTheSystemAreKeptToo() {
        UUID jorge = UUID.randomUUID();
        publish(new UserProfilesChanged(
                UUID.randomUUID(),
                Instant.now(),
                ACTOR,
                jorge,
                "Jorge Ramos",
                UserProfilesChanged.Kind.DELEGATION_REVOKED,
                null,
                List.of()));
        publish(new UserAccountChanged(
                UUID.randomUUID(),
                Instant.now(),
                Actor.system(),
                jorge,
                "Jorge Ramos",
                UserAccountChanged.Kind.RECOVERED,
                null,
                List.of()));

        assertThat(db.sql("""
                        select actor_name || ' ' || channel || ' ' || action || ' ' || entity_type || ' ' || entity_label
                        from audit.audit_entry order by seq
                        """).query(String.class).list())
                .containsExactly(
                        "Beatriz Luna WEB user.delegation_revoked USER Jorge Ramos",
                        "Sistema SYSTEM user.recovered USER Jorge Ramos");
        assertThat(verify.execute()).isEqualTo(new Review(2, true));
    }

    @Test
    void CU08_FR_032_everyStepOfADeviceIsKept() {
        UUID device = UUID.randomUUID();
        Actor unregistered = new Actor(null, "Equipo por registrar", Actor.Channel.APP, "Motorola Moto G84");
        for (DeviceChanged.Kind kind : DeviceChanged.Kind.values()) {
            publish(new DeviceChanged(
                    UUID.randomUUID(),
                    Instant.now(),
                    kind == DeviceChanged.Kind.REGISTERED ? unregistered : ACTOR,
                    device,
                    "Caja 3, Centro",
                    UUID.randomUUID(),
                    kind,
                    kind == DeviceChanged.Kind.REMOVED ? "Se perdió en un traslado" : null,
                    List.of()));
        }

        assertThat(db.sql("""
                        select concat_ws('|', actor_name, channel, client, action, entity_type, entity_label, reason)
                        from audit.audit_entry where entity_id = ? order by seq
                        """).param(device).query(String.class).list())
                .containsExactly(
                        "Beatriz Luna|WEB|Chrome en Windows|device.code_created|DEVICE|Caja 3, Centro",
                        "Beatriz Luna|WEB|Chrome en Windows|device.code_cancelled|DEVICE|Caja 3, Centro",
                        "Equipo por registrar|APP|Motorola Moto G84|device.registered|DEVICE|Caja 3, Centro",
                        "Beatriz Luna|WEB|Chrome en Windows|device.approved|DEVICE|Caja 3, Centro",
                        "Beatriz Luna|WEB|Chrome en Windows|device.rejected|DEVICE|Caja 3, Centro",
                        "Beatriz Luna|WEB|Chrome en Windows|device.removed|DEVICE|Caja 3, Centro|Se perdió en un traslado");
        assertThat(verify.execute()).isEqualTo(new Review(6, true));
    }

    @Test
    void FR_037_aDeniedAttemptIsKeptEvenIfTheChangeWasUndone() {
        transaction.executeWithoutResult(status -> {
            audit.recordDenied(new DeniedAttempt(
                    BEATRIZ, "Beatriz Luna", "WEB", null, "user:edit", "USER", BEATRIZ, "REQUIRES_ADMINISTRATOR"));
            audit.recordDenied(
                    new DeniedAttempt(null, "Cuenta sin acceso", "APP", null, "user:view", null, null, "NO_ACCESS"));
            status.setRollbackOnly();
        });

        assertThat(db.sql("select action || ' ' || outcome || ' ' || detail from audit.audit_entry order by seq")
                        .query(String.class)
                        .list())
                .containsExactly(
                        "user:edit DENIED {\"code\":\"REQUIRES_ADMINISTRATOR\"}",
                        "user:view DENIED {\"code\":\"NO_ACCESS\"}");
        assertThat(verify.execute()).isEqualTo(new Review(2, true));
    }

    @Test
    void anEventDeliveredTwiceLeavesOneEntry() {
        ProfileChanged event = change(1);

        publish(event);
        publish(event);

        assertThat(entries()).isOne();
    }

    @Test
    void CU19_E56_twentyChangesAtOnceLeaveNoGaps() {
        CompletableFuture<?>[] all = IntStream.range(0, 20)
                .mapToObj(i -> CompletableFuture.runAsync(
                        () -> transaction.executeWithoutResult(status -> events.publishEvent(change(i)))))
                .toArray(CompletableFuture[]::new);
        CompletableFuture.allOf(all).join();
        waitForDeliveries();

        assertThat(db.sql("select max(seq) from audit.audit_entry")
                        .query(Long.class)
                        .single())
                .isEqualTo(20);
        assertThat(entries()).isEqualTo(20);
        assertThat(verify.execute()).isEqualTo(new Review(20, true));
    }

    @ParameterizedTest
    @ValueSource(
            strings = {
                "update audit.audit_entry set reason = 'otro'",
                "delete from audit.audit_entry",
                "truncate audit.audit_entry",
                "delete from audit.audit_head",
                "truncate audit.audit_head",
            })
    void CU19_E56_theDatabaseRejectsChanges(String sql) {
        publish(change(1));

        assertThatExceptionOfType(DataIntegrityViolationException.class)
                .isThrownBy(() -> db.sql(sql).update());
        assertThat(entries()).isOne();
    }

    @ParameterizedTest
    @ValueSource(
            strings = {
                "update audit.audit_entry set reason = 'otro' where seq = 2",
                "update audit.audit_entry set actor_name = 'Otra persona' where seq = 2",
                "update audit.audit_entry set at = at + interval '1 microsecond' where seq = 2",
                "delete from audit.audit_entry where seq = 2",
            })
    void CU19_E56_anAlteredOrDeletedEntryIsNoticed(String sql) {
        publish(change(1), change(2), change(3));

        AuditData.tamper(dataSource, base -> base.sql(sql).update());

        assertThat(verify.execute()).isEqualTo(new Review(1, false));
    }

    @Test
    void CU19_E56_aDeletedEndIsNoticed() {
        publish(change(1), change(2), change(3));

        AuditData.tamper(
                dataSource,
                base -> base.sql("delete from audit.audit_entry where seq = 3").update());
        assertThat(verify.execute()).isEqualTo(new Review(2, false));

        AuditData.tamper(dataSource, base -> base.sql("""
                        update audit.audit_head set seq = 2, hash = (select hash from audit.audit_entry where seq = 2)
                        """).update());
        assertThat(verify.execute()).as("sin el sello del final").isEqualTo(new Review(2, false));
    }

    private void publish(Object... changes) {
        for (Object change : changes) {
            transaction.executeWithoutResult(status -> events.publishEvent(change));
            waitForDeliveries();
        }
    }

    /** Lo entregado se borra de la lista de pendientes. */
    private void waitForDeliveries() {
        await().atMost(Duration.ofSeconds(20))
                .until(() -> db.sql("select count(*) from platform.event_publication where listener_id like ?")
                                .param("com.techstore.audit.%")
                                .query(Integer.class)
                                .single()
                        == 0);
    }

    private long entries() {
        return db.sql("select count(*) from audit.audit_entry")
                .query(Long.class)
                .single();
    }

    private static ProfileChanged change(int number) {
        return new ProfileChanged(
                Uuid7.next(),
                Instant.now(),
                ACTOR,
                UUID.randomUUID(),
                "Perfil " + number,
                ProfileChanged.Kind.CREATED,
                null,
                List.of());
    }
}
