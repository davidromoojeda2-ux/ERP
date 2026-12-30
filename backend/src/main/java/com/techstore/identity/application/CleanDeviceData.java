package com.techstore.identity.application;

import com.techstore.identity.application.port.in.system.CleanDeviceDataUseCase;
import com.techstore.identity.application.port.out.ExpiredDeviceData;
import java.time.Duration;
import java.time.Instant;
import org.springframework.stereotype.Service;

@Service
class CleanDeviceData implements CleanDeviceDataUseCase {

    /** Una solicitud vale desde 5 minutos antes hasta 5 después de su hora: con 11 ya no se puede repetir (R3). */
    private static final Duration REQUESTS = Duration.ofMinutes(11);

    /** Una sesión de la app dura 12 horas y un freno, 15 minutos. */
    private static final Duration THE_REST = Duration.ofHours(24);

    private final ExpiredDeviceData expired;

    CleanDeviceData(ExpiredDeviceData expired) {
        this.expired = expired;
    }

    @Override
    public void clean() {
        Instant now = Instant.now();
        expired.deleteRequests(now.minus(REQUESTS));
        expired.deleteSessions(now.minus(THE_REST));
        expired.deleteAttempts(now.minus(THE_REST));
    }
}
