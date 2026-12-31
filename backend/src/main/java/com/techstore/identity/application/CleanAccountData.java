package com.techstore.identity.application;

import com.techstore.identity.application.port.in.system.CleanAccountDataUseCase;
import com.techstore.identity.application.port.out.ExpiredAccountData;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Service;

@Service
class CleanAccountData implements CleanAccountDataUseCase {

    /** Keycloak recuerda cada cambio 24 horas: borrado antes, se leería como nuevo y se aplicaría otra vez. */
    private static final Duration CHANGES = Duration.ofHours(48);

    /** Un cambio que se lee tarde todavía necesita el permiso que tenía. */
    private static final Duration THE_REST = Duration.ofHours(24);

    private final ExpiredAccountData expired;

    CleanAccountData(ExpiredAccountData expired) {
        this.expired = expired;
    }

    @Override
    public void clean() {
        Instant now = Instant.now();
        expired.deleteChanges(now.minus(CHANGES));
        expired.deletePermits(now.minus(THE_REST));
        expired.deleteCodeChecks(now.minus(THE_REST));
    }
}
