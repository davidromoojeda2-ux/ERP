package com.techstore.catalog.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.ContainersTestConfig;
import com.techstore.catalog.ProductData;
import com.techstore.catalog.api.events.CatalogChanged;
import com.techstore.catalog.api.events.CatalogChanged.Change;
import com.techstore.catalog.api.events.CatalogChanged.EntityType;
import com.techstore.catalog.api.events.CatalogChanged.Kind;
import com.techstore.identity.api.CurrentActor;
import com.techstore.shared.event.Actor;
import java.util.List;
import java.util.stream.StreamSupport;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.modulith.test.ApplicationModuleTest;
import org.springframework.modulith.test.AssertablePublishedEvents;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.support.TransactionTemplate;

/** El historial y su aviso salen juntos o no salen (FR-028, T027). También prueba que el módulo arranca. */
@ApplicationModuleTest
@Import(ContainersTestConfig.class)
class ChangeRecorderIT {

    private static final Actor ELENA =
            new Actor(ProductData.id("0010"), "Elena Paredes", Actor.Channel.WEB, "Chrome en Windows");
    private static final List<Change> CHANGES = List.of(
            new Change(null, "Nombre", "iPhone 15", "iPhone 15 (2027)"),
            new Change("128 GB negro", "Código de barras", null, "2001000079193"));

    /** Lo implementa {@code identity}, que aquí no arranca. */
    @TestConfiguration
    static class SignedIn {

        @Bean
        CurrentActor currentActor() {
            return () -> ELENA;
        }
    }

    @Autowired
    ChangeRecorder recorder;

    @Autowired
    JdbcClient db;

    @Autowired
    DataSource dataSource;

    @Autowired
    TransactionTemplate transaction;

    @BeforeEach
    @AfterEach
    void clear() {
        ProductData.clear(dataSource);
    }

    @Test
    void FR_028_aChangeIsKeptAndAnnounced(AssertablePublishedEvents events) {
        transaction.executeWithoutResult(status -> record("Nuevo modelo"));

        CatalogChanged event = published(events).getFirst();
        assertThat(published(events)).hasSize(1);
        assertThat(event.actor()).isEqualTo(ELENA);
        assertThat(event.entityId()).isEqualTo(ProductData.IPHONE_15);
        assertThat(event.entityName()).isEqualTo("iPhone 15");
        assertThat(event.changes()).isEqualTo(CHANGES);
        assertThat(event.reason()).isEqualTo("Nuevo modelo");
        assertThat(event.importId()).isNull();
        assertThat(db.sql("""
                        select concat_ws(' | ', entity_type, entity_id, kind, reason, actor_id, actor_name,
                               changes ->> 0, changes ->> 1)
                        from catalog.change_log where id = ? and abs(extract(epoch from at - now())) < 60
                        """).param(event.eventId()).query(String.class).single())
                .isEqualTo(
                        String.join(
                                " | ",
                                "PRODUCT",
                                ProductData.IPHONE_15.toString(),
                                "DATA",
                                "Nuevo modelo",
                                ELENA.userId().toString(),
                                "Elena Paredes",
                                "{\"after\": \"iPhone 15 (2027)\", \"field\": \"Nombre\", \"before\": \"iPhone 15\", \"subject\": null}",
                                "{\"after\": \"2001000079193\", \"field\": \"Código de barras\", \"before\": null, \"subject\": \"128 GB negro\"}"));
    }

    @Test
    void ifTheChangeIsUndoneItsHistoryIsToo() {
        transaction.executeWithoutResult(status -> {
            record(null);
            status.setRollbackOnly();
        });

        assertThat(rows()).isZero();
    }

    @Test
    void itOnlyWorksInsideTheChange() {
        assertThatExceptionOfType(IllegalTransactionStateException.class).isThrownBy(() -> record(null));
        assertThat(rows()).isZero();
    }

    private void record(String reason) {
        recorder.record(EntityType.PRODUCT, ProductData.IPHONE_15, "iPhone 15", Kind.DATA, reason, CHANGES);
    }

    private static List<CatalogChanged> published(AssertablePublishedEvents events) {
        return StreamSupport.stream(events.ofType(CatalogChanged.class).spliterator(), false)
                .toList();
    }

    private int rows() {
        return db.sql("select count(*) from catalog.change_log")
                .query(Integer.class)
                .single();
    }
}
