package com.techstore.identity.domain.device;

import java.time.Duration;
import java.time.Instant;

/** «Sin conexión» no se guarda: sale de cuándo se comunicó por última vez (FR-007, research R10). */
public final class DevicePresence {

    private static final Duration LIMIT = Duration.ofHours(24);

    private DevicePresence() {}

    /** @param lastSeenAt {@code null} si no se comunicó nunca */
    public static boolean isOffline(DeviceStatus status, Instant lastSeenAt, Instant now) {
        return status == DeviceStatus.ACTIVO && (lastSeenAt == null || lastSeenAt.isBefore(now.minus(LIMIT)));
    }
}
