package com.techstore.channels.background;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

import com.techstore.ContainersTestConfig;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.modulith.events.core.EventPublicationRegistry;
import org.springframework.modulith.events.core.Staleness;
import org.springframework.transaction.support.TransactionTemplate;

/** Un evento que no se pudo entregar se vuelve a entregar (specs/007, research R9). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({ContainersTestConfig.class, PendingEventsJobIT.Listeners.class})
@ExtendWith(OutputCaptureExtension.class)
class PendingEventsJobIT {

    private static final String PENDING = "select count(*) from platform.event_publication where event_type like ?";

    @Autowired
    ApplicationEventPublisher events;

    @Autowired
    TransactionTemplate transaction;

    @Autowired
    PendingEventsJob job;

    @Autowired
    EventPublicationRegistry registry;

    @Autowired
    Staleness staleness;

    @Autowired
    Listener listener;

    @Autowired
    JdbcClient db;

    @BeforeEach
    @AfterEach
    void clear() {
        listener.received().clear();
        db.sql("delete from platform.event_publication where event_type like ?")
                .param("%SampleEvent")
                .update();
    }

    @Test
    void aFailedDeliveryIsRepeatedUntilItWorks(CapturedOutput output) {
        SampleEvent event = new SampleEvent(UUID.randomUUID());
        listener.fail(true);
        transaction.executeWithoutResult(status -> events.publishEvent(event));
        await().untilAsserted(() -> assertThat(output).contains("IllegalStateException"));
        assertThat(pending()).isOne();

        listener.fail(false);
        job.run();
        assertThat(listener.received())
                .as("recién publicado: puede estar en camino")
                .isEmpty();

        db.sql("update platform.event_publication set publication_date = now() - interval '5 minutes'")
                .update();
        job.run();

        await().untilAsserted(() -> assertThat(listener.received()).containsExactly(event));
        await().untilAsserted(() -> assertThat(pending()).isZero());
        assertThat(output).doesNotContain("dato de una persona");
    }

    @Test
    void aDeliveryCutByAShutdownIsRepeated() {
        SampleEvent event = new SampleEvent(UUID.randomUUID());
        listener.fail(true);
        transaction.executeWithoutResult(status -> events.publishEvent(event));
        await().untilAsserted(() -> assertThat(statuses()).containsExactly("FAILED"));
        db.sql("""
                        update platform.event_publication
                        set status = 'PROCESSING', publication_date = t, last_resubmission_date = t
                        from (select now() - interval '6 minutes' as t) as before
                        """).update();
        listener.fail(false);

        registry.markStalePublicationsFailed(staleness);
        assertThat(statuses()).containsExactly("FAILED");
        job.run();

        await().untilAsserted(() -> assertThat(listener.received()).contains(event));
        await().untilAsserted(() -> assertThat(pending()).isZero());
    }

    @Test
    void nothingIsDeliveredIfTheChangeIsUndone() {
        transaction.executeWithoutResult(status -> {
            events.publishEvent(new SampleEvent(UUID.randomUUID()));
            status.setRollbackOnly();
        });

        assertThat(pending()).isZero();
    }

    private List<String> statuses() {
        return db.sql("select status from platform.event_publication")
                .query(String.class)
                .list();
    }

    private int pending() {
        return db.sql(PENDING).param("%SampleEvent").query(Integer.class).single();
    }

    record SampleEvent(UUID id) {}

    static class Listener {

        private final List<SampleEvent> received = new CopyOnWriteArrayList<>();
        private volatile boolean failing;

        List<SampleEvent> received() {
            return received;
        }

        void fail(boolean value) {
            failing = value;
        }

        @ApplicationModuleListener
        void on(SampleEvent event) {
            if (failing) {
                throw new IllegalStateException("dato de una persona");
            }
            received.add(event);
        }
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class Listeners {

        @Bean
        Listener listener() {
            return new Listener();
        }
    }
}
