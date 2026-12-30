package com.techstore.identity.domain.account;

import java.time.Duration;
import java.time.Instant;

/** Permiso para conectar un celular desde Mi cuenta: dura poco y vale una vez, en la sesión que lo pidió (R22). */
public record PhoneChange(String sessionId, Instant grantedAt, Instant expiresAt) {

    private static final Duration LIFE = Duration.ofMinutes(10);

    public static PhoneChange grant(String sessionId, Instant now) {
        return new PhoneChange(sessionId, now, now.plus(LIFE));
    }

    /** @param at cuándo se conectó el celular, no cuándo se revisa */
    public boolean covers(String session, Instant at) {
        return sessionId.equals(session) && !at.isBefore(grantedAt) && at.isBefore(expiresAt);
    }
}
