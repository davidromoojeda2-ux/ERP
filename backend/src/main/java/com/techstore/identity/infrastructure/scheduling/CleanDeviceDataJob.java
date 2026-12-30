package com.techstore.identity.infrastructure.scheduling;

import com.techstore.identity.application.port.in.system.CleanDeviceDataUseCase;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Cada 10 minutos, en una sola réplica, borra lo que ya venció de los equipos (specs/009, data-model.md). */
@Component
class CleanDeviceDataJob {

    private final CleanDeviceDataUseCase cleanDeviceData;

    CleanDeviceDataJob(CleanDeviceDataUseCase cleanDeviceData) {
        this.cleanDeviceData = cleanDeviceData;
    }

    @Scheduled(fixedDelayString = "PT10M", initialDelayString = "PT10M")
    @SchedulerLock(name = "identity-clean-device-data")
    void run() {
        cleanDeviceData.clean();
    }
}
