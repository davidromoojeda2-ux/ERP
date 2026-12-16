package com.techstore.channels.background;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import javax.sql.DataSource;
import net.javacrumbs.shedlock.core.LockProvider;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.modulith.events.FailedEventPublications;
import org.springframework.scheduling.annotation.ScheduledAnnotationBeanPostProcessor;

class BackgroundConfigTest {

    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withBean(DataSource.class, () -> mock(DataSource.class))
            .withBean(FailedEventPublications.class, () -> mock(FailedEventPublications.class))
            .withUserConfiguration(BackgroundConfig.class, BackgroundConfig.Jobs.class, PendingEventsJob.class);

    @Test
    void jobsRunUnlessTheyAreTurnedOff() {
        context.run(started -> {
            assertThat(started).hasSingleBean(LockProvider.class);
            assertThat(started.getBean(ScheduledAnnotationBeanPostProcessor.class)
                            .getScheduledTasks())
                    .hasSize(1);
        });
        context.withPropertyValues("techstore.background-jobs=false")
                .run(started -> assertThat(started).doesNotHaveBean(ScheduledAnnotationBeanPostProcessor.class));
    }
}
