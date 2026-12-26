package com.techstore.identity.application.port.in;

import com.techstore.identity.domain.access.PermissionCatalog;
import org.springframework.security.access.prepost.PreAuthorize;

/** Módulos que la instalación tiene, con sus acciones, límites y pares que conviene no juntar (FR-009, FR-012). */
public interface GetPermissionCatalogUseCase {

    @PreAuthorize("hasPermission(null, 'profile:view')")
    PermissionCatalog execute();
}
