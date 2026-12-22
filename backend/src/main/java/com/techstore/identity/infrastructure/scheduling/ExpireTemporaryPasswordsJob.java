package com.techstore.identity.infrastructure.scheduling;

import com.techstore.identity.application.port.in.system.ExpireTemporaryPasswordsUseCase;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Cada minuto, en una sola réplica, vence las contraseñas temporales de más de 24 horas (research R13). */
@Component
class ExpireTemporaryPasswordsJob {

    private final ExpireTemporaryPasswordsUseCase expire;

    ExpireTemporaryPasswordsJob(ExpireTemporaryPasswordsUseCase expire) {
        this.expire = expire;
    }

    @Scheduled(fixedDelayString = "PT1M", initialDelayString = "PT1M")
    @SchedulerLock(name = "identity-expire-temporary-passwords")
    void run() {
        expire.expireDue();
    }
}
