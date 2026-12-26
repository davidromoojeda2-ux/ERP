package com.techstore.identity.domain.profile;

import com.techstore.identity.domain.access.LimitKind;
import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Un perfil con lo que permite. Solo lleva lo que está en el catálogo: lo retirado o no contratado se conserva guardado
 * y aquí no existe (specs/008, FR-009 y FR-010).
 *
 * @param administrator si es el perfil inicial Administrador; se decide por su código, nunca por el nombre
 */
public record Profile(UUID id, boolean administrator, ProfileName name, boolean active, ProfileContent content) {

    private static final String PERMISSIONS = "permissions";

    public static Profile empty(UUID id, ProfileName name) {
        return new Profile(id, false, name, true, ProfileContent.EMPTY);
    }

    /** Otro perfil con lo mismo, que cambia por su cuenta (CU-19-E9). Lo exclusivo del Administrador no se copia. */
    public Profile copyAs(UUID copyId, ProfileName copyName, PermissionCatalog catalog) {
        Set<String> permissions = new HashSet<>(content.permissions());
        permissions.removeAll(catalog.administratorOnly());
        return new Profile(copyId, false, copyName, true, new ProfileContent(permissions, content.limits()));
    }

    /** @throws BusinessException con el error de cada campo, o si el Administrador se quedaría sin administrar */
    public Profile edit(ProfileName newName, ProfileContent newContent, PermissionCatalog catalog) {
        check(newContent, catalog);
        if (administrator && !newContent.permissions().containsAll(catalog.administratorKeeps())) {
            throw protectedProfile();
        }
        return new Profile(id, administrator, newName, active, newContent);
    }

    /** Revisa acciones y límites sin guardar: la vista previa usa las mismas reglas. */
    public void check(ProfileContent newContent, PermissionCatalog catalog) {
        List<FieldError> errors = new ArrayList<>();
        permissionError(newContent.permissions(), catalog).ifPresent(errors::add);
        for (LimitKind limit : LimitKind.values()) {
            limitError(limit, limit.of(newContent.limits()), catalog).ifPresent(errors::add);
        }
        if (!errors.isEmpty()) {
            throw BusinessException.invalid(errors);
        }
    }

    public Profile deactivate() {
        if (administrator) {
            throw protectedProfile();
        }
        return withActive(false);
    }

    public Profile activate() {
        return withActive(true);
    }

    private Profile withActive(boolean newActive) {
        return new Profile(id, administrator, name, newActive, content);
    }

    private Optional<FieldError> permissionError(Set<String> permissions, PermissionCatalog catalog) {
        // La misma respuesta para lo que no existe y lo no contratado: así no se sabe que existe
        if (!catalog.hasAll(permissions)) {
            return Optional.of(new FieldError(
                    PERMISSIONS, "INVALID", "Una de las acciones ya no existe. Vuelve a abrir el perfil."));
        }
        if (!administrator && !Collections.disjoint(permissions, catalog.administratorOnly())) {
            return Optional.of(new FieldError(
                    PERMISSIONS, "ONLY_ADMINISTRATOR", "Una de las acciones es solo del Administrador."));
        }
        return catalog.moduleWithoutView(permissions)
                .map(module -> new FieldError(
                        PERMISSIONS, "VIEW_REQUIRED", "Enciende «Ver» en " + module.name() + " para usar lo demás."));
    }

    private static Optional<FieldError> limitError(LimitKind limit, int value, PermissionCatalog catalog) {
        String field = "limits." + limit.field();
        if (!limit.accepts(value)) {
            return Optional.of(new FieldError(field, "OUT_OF_RANGE", "Entre 0 y " + limit.max() + "."));
        }
        if (value > 0 && !catalog.hasLimit(limit)) {
            return Optional.of(new FieldError(field, "INVALID", "Ese límite no existe."));
        }
        return Optional.empty();
    }

    private static BusinessException protectedProfile() {
        return new BusinessException(ErrorKind.CONFLICT, "ADMINISTRATOR_PROFILE_PROTECTED");
    }
}
