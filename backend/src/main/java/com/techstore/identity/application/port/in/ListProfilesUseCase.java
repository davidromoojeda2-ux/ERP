package com.techstore.identity.application.port.in;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Todos los perfiles, para elegir uno al crear o asignar (CU-19-E8, CU-19-E18). */
public interface ListProfilesUseCase {

    /**
     * @param initial uno de los doce de fábrica
     * @param userCount personas que lo tienen en alguna sucursal
     */
    record ProfileRow(UUID id, String name, boolean initial, boolean active, List<MenuModule> modules, int userCount) {

        public ProfileRow {
            modules = List.copyOf(modules);
        }
    }

    /** Activos primero y luego por nombre. */
    @PreAuthorize("hasPermission(null, 'profile:view') or hasPermission(null, 'profile:assign')")
    List<ProfileRow> execute();
}
