package com.techstore.identity.application.port.out;

import com.techstore.identity.domain.account.SessionCutoff;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Estado de ingreso y corte de sesiones de una persona en PostgreSQL (research R10, R14 y R16). */
public interface UserLogins {

    record LoginState(UUID id, Instant phoneConnectedAt, Instant lastLoginAt, SessionCutoff cutoff) {}

    Optional<LoginState> findByKeycloakSub(UUID keycloakSub);

    void recordLogin(UUID userId, Instant lastLoginAt, Instant phoneConnectedAt);

    /** Desde ahora solo valen los ingresos posteriores a {@code at}, sin conservar ninguna sesión ni permiso pendiente. */
    void closeSessions(UUID userId, Instant at);
}
