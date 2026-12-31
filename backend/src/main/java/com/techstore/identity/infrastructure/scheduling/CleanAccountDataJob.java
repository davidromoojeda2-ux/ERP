package com.techstore.identity.infrastructure.scheduling;

import com.techstore.identity.application.port.in.system.CleanAccountDataUseCase;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Cada día, en una sola réplica, borra lo que ya venció de los cambios de cuenta (specs/009, data-model.md). */
@Component
class CleanAccountDataJob {

    private final CleanAccountDataUseCase cleanAccountData;

    CleanAccountDataJob(CleanAccountDataUseCase cleanAccountData) {
        this.cleanAccountData = cleanAccountData;
    }

    @Scheduled(fixedDelayString = "PT24H", initialDelayString = "PT15M")
    @SchedulerLock(name = "identity-clean-account-data")
    void run() {
        cleanAccountData.clean();
    }
}
