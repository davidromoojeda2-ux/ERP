package com.techstore.identity.application.port.in;

import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** De quién puede ser un celular: personas activas con un perfil en esa sucursal (FR-001, CU-08-E9). */
public interface ListDeviceOwnersUseCase {

    record DeviceOwner(UUID id, String name) {}

    /** @param text parte del nombre; {@code null} para todas */
    @PreAuthorize("hasPermission(#branchId, 'Branch', 'device:create')")
    List<DeviceOwner> execute(UUID branchId, String text);
}
