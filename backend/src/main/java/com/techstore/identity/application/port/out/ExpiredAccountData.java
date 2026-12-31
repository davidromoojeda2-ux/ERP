package com.techstore.identity.application.port.out;

import java.time.Instant;

/** Lo que se guarda por un rato de los cambios de cada cuenta. */
public interface ExpiredAccountData {

    /** Solo los que ya terminaron en Keycloak. */
    void deleteChanges(Instant appliedBefore);

    void deletePermits(Instant expiredBefore);

    void deleteCodeChecks(Instant startedBefore);
}
