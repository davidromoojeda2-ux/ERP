package com.techstore.identity.application.port.out;

import java.time.Instant;

/** Lo que se guarda por un rato de los equipos. */
public interface ExpiredDeviceData {

    void deleteRequests(Instant before);

    void deleteSessions(Instant before);

    /** Los frenos que no cambian desde entonces. */
    void deleteAttempts(Instant before);
}
