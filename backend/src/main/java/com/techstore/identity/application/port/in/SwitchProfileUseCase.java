package com.techstore.identity.application.port.in;

import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Apaga un perfil sin quitárselo a nadie, y lo vuelve a encender (FR-013, CU-19-E17). */
public interface SwitchProfileUseCase {

    /** @param expectedVersion la que vio quien lo apaga (FR-030) */
    @PreAuthorize("hasPermission(null, 'profile:deactivate')")
    void deactivate(UUID profileId, long expectedVersion, String reason);

    /** No pide motivo (FR-036). */
    @PreAuthorize("hasPermission(null, 'profile:deactivate')")
    void activate(UUID profileId, long expectedVersion);
}
