package com.techstore.identity.application.port.out;

import java.time.Instant;

/** Números de un solo uso ya vistos (research R3). */
public interface DeviceRequests {

    /** @return {@code false} si ese equipo ya lo había usado */
    boolean firstUse(String keyId, byte[] nonce, Instant now);
}
