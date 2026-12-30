package com.techstore.identity.application.port.in;

import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Anula un código que todavía sirve (FR-002). Repetirlo no cambia nada. */
public interface CancelDeviceCodeUseCase {

    @PreAuthorize("hasPermission(null, 'device:create')")
    void execute(UUID codeId);
}
