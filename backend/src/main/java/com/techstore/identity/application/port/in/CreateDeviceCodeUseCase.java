package com.techstore.identity.application.port.in;

import com.techstore.identity.domain.device.DeviceUse;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Genera el código con el que se registra un solo equipo (FR-001, FR-002, CU-08-E1). */
public interface CreateDeviceCodeUseCase {

    /** @param ownerId de quién es; solo con {@link DeviceUse#CELULAR} */
    record CreateDeviceCodeCommand(UUID branchId, DeviceUse use, String name, UUID ownerId) {}

    /** El código no se puede volver a pedir. */
    record CreatedDeviceCode(UUID id, String code, Instant expiresAt) {

        @Override
        public String toString() {
            return "CreatedDeviceCode[id=" + id + ", code=oculto]";
        }
    }

    @PreAuthorize("hasPermission(#command.branchId(), 'Branch', 'device:create')")
    CreatedDeviceCode execute(CreateDeviceCodeCommand command);
}
