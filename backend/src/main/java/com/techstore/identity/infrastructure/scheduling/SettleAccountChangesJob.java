package com.techstore.identity.infrastructure.scheduling;

import com.techstore.identity.application.port.in.system.SettleAccountChangesUseCase;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Cada 20 segundos, en una sola réplica: quien cerró la ventana antes de volver también cierra sus demás sesiones (R19). */
@Component
class SettleAccountChangesJob {

    private final SettleAccountChangesUseCase settle;

    SettleAccountChangesJob(SettleAccountChangesUseCase settle) {
        this.settle = settle;
    }

    @Scheduled(fixedDelayString = "PT20S", initialDelayString = "PT20S")
    @SchedulerLock(name = "identity-settle-account-changes")
    void run() {
        settle.settleAll();
    }
}
