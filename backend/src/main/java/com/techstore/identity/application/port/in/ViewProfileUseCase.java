package com.techstore.identity.application.port.in;

import com.techstore.identity.domain.access.Limits;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Un perfil con lo que permite y quiénes lo tienen (CU-19-E13, CU-19-E17). */
public interface ViewProfileUseCase {

    record PersonRef(UUID id, String name) {}

    /** Lo que quien mira no puede hacer con el perfil y el código con que se rechazaría. */
    record Blocked(Operation operation, String code) {}

    enum Operation {
        EDIT,
        DEACTIVATE,
        DUPLICATE,
        ASSIGN
    }

    record LastChange(String byName, Instant at) {}

    /**
     * @param permissions en el orden del catálogo
     * @param people solo las de las sucursales de quien mira; el Administrador, todas
     * @param grantable lo que quien mira puede encender o apagar aquí
     * @param lastChange {@code null} si sigue como llegó de fábrica
     */
    record ProfileView(
            UUID id,
            String name,
            boolean initial,
            boolean administrator,
            boolean active,
            long version,
            List<String> permissions,
            Limits limits,
            List<PersonRef> people,
            List<Blocked> blocked,
            List<String> grantable,
            Limits grantableLimits,
            LastChange lastChange) {

        public ProfileView {
            permissions = List.copyOf(permissions);
            people = List.copyOf(people);
            blocked = List.copyOf(blocked);
            grantable = List.copyOf(grantable);
        }
    }

    @PreAuthorize("hasPermission(null, 'profile:view')")
    ProfileView execute(UUID profileId);
}
