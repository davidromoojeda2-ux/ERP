package com.techstore.identity.application.port.in;

import org.springframework.security.access.prepost.PreAuthorize;

/** El equipo usa su código y queda por aprobar (FR-003 a FR-005, CU-08-E3). */
public interface RegisterDeviceUseCase {

    /** @param model lo que el equipo dice que es */
    record RegisterDeviceCommand(String code, String model) {

        @Override
        public String toString() {
            return "RegisterDeviceCommand[code=oculto]";
        }
    }

    /** @param created {@code false} si ya estaba registrado: no gasta otro código (CU-08-E8) */
    record Registration(MyDevice device, boolean created) {}

    @PreAuthorize("hasPermission(null, 'device:enroll')")
    Registration execute(RegisterDeviceCommand command);
}
