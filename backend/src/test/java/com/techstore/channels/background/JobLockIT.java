package com.techstore.channels.background;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import com.techstore.ContainersTestConfig;
import java.util.concurrent.CompletableFuture;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DelegatingDataSource;
import org.springframework.modulith.events.FailedEventPublications;
import org.springframework.scheduling.annotation.ScheduledAnnotationBeanPostProcessor;

/** Dos servidores con la misma base: un trabajo no corre en los dos a la vez (specs/007, research R9). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class JobLockIT {

    @Autowired
    ApplicationContext server;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    private final FailedEventPublications first = mock(FailedEventPublications.class);
    private final FailedEventPublications second = mock(FailedEventPublications.class);

    @AfterEach
    void clear() {
        db.sql("delete from platform.shedlock").update();
    }

    /** En las pruebas cada trabajo se llama a mano: uno que corriera solo cambiaría los datos a mitad de otra prueba. */
    @Test
    void theWholeServerRunsNoJobWhenTheyAreTurnedOff() {
        assertThat(server.getBeansOfType(ScheduledAnnotationBeanPostProcessor.class))
                .isEmpty();
    }

    @Test
    void aJobDoesNotRunInTwoServersAtOnce() {
        server(first)
                .run(one -> server(second).run(two -> {
                    doAnswer(inTheMiddle -> {
                                // En otro hilo: ShedLock deja repetir en el mismo hilo
                                CompletableFuture.runAsync(() -> two.getBean(PendingEventsJob.class)
                                                .run())
                                        .join();
                                return null;
                            })
                            .when(first)
                            .resubmit(any());

                    one.getBean(PendingEventsJob.class).run();
                    verify(first).resubmit(any());
                    verifyNoInteractions(second);

                    two.getBean(PendingEventsJob.class).run();
                    verify(second).resubmit(any());
                }));
        assertThat(db.sql("select name from platform.shedlock")
                        .query(String.class)
                        .list())
                .containsExactly("pending-events");
    }

    private ApplicationContextRunner server(FailedEventPublications events) {
        return new ApplicationContextRunner()
                // Envuelta, para que cerrar este contexto no cierre la conexión de los demás
                .withBean(DataSource.class, () -> new DelegatingDataSource(dataSource))
                .withBean(FailedEventPublications.class, () -> events)
                .withUserConfiguration(BackgroundConfig.class, BackgroundConfig.Jobs.class, PendingEventsJob.class);
    }
}
