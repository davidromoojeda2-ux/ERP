package com.techstore.channels.background;

import java.time.Duration;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.modulith.events.FailedEventPublications;
import org.springframework.modulith.events.ResubmissionOptions;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Vuelve a entregar los eventos que se quedaron sin llegar (R9). Si el servidor se apagó a mitad de camino, Spring
 * Modulith los da por fallidos según {@code spring.modulith.events.staleness}.
 */
@Component
class PendingEventsJob {

    private static final Duration MIN_AGE = Duration.ofMinutes(1);

    private final FailedEventPublications failed;

    PendingEventsJob(FailedEventPublications failed) {
        this.failed = failed;
    }

    @Scheduled(fixedDelayString = "PT1M", initialDelayString = "PT1M")
    @SchedulerLock(name = "pending-events")
    void run() {
        failed.resubmit(ResubmissionOptions.defaults().withMinAge(MIN_AGE));
    }
}
