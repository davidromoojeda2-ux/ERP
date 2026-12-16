package com.techstore.audit.infrastructure.scheduling;

import com.techstore.audit.application.port.in.system.VerifyAuditTrailUseCase;
import com.techstore.audit.application.port.in.system.VerifyAuditTrailUseCase.Review;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Revisa el registro de cambios cada noche. El número de entradas queda fuera de la base: si una noche baja, alguien
 * repuso una copia antigua.
 */
@Component
class AuditReviewJob {

    private static final Logger LOG = LoggerFactory.getLogger(AuditReviewJob.class);

    private final VerifyAuditTrailUseCase verifyAuditTrail;

    AuditReviewJob(VerifyAuditTrailUseCase verifyAuditTrail) {
        this.verifyAuditTrail = verifyAuditTrail;
    }

    @Scheduled(cron = "0 0 3 * * *", zone = "America/Lima")
    @SchedulerLock(name = "audit-review", lockAtLeastFor = "PT5M", lockAtMostFor = "PT2H")
    void run() {
        Review review = verifyAuditTrail.execute();
        if (review.entries() == 0 && review.intact()) {
            // El primer arranque ya deja entradas: vacío es que las borraron
            LOG.error("El registro de cambios está vacío");
        } else if (review.intact()) {
            LOG.info("Registro de cambios revisado: {} entradas sin alterar", review.entries());
        } else {
            LOG.error("El registro de cambios fue alterado después de la entrada {}", review.entries());
        }
    }
}
