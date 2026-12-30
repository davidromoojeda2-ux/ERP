package com.techstore.identity.application.port.in;

import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Aprobar o rechazar un equipo que espera. Vale la primera decisión (FR-006, CU-08-E4 y E5). */
public interface DecideDeviceUseCase {

    @PreAuthorize("hasPermission(null, 'device:approve')")
    DeviceView approve(UUID deviceId);

    @PreAuthorize("hasPermission(null, 'device:approve')")
    DeviceView reject(UUID deviceId);
}
