package com.techstore.identity.domain.policy;

import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.Set;
import java.util.UUID;

/** Siempre queda alguien que administre los accesos (RN-25, FR-027, research R7). */
public final class AdministratorPolicy {

    private AdministratorPolicy() {}

    /**
     * Una persona va a dejar de ser Administradora: porque le quitan el perfil o porque la dan de baja.
     *
     * @param anotherActive si además de ella hay otra persona activa con el perfil
     * @throws BusinessException si es la última, venga de quien venga, o si se lo quita a sí misma
     */
    public static void checkLoss(UUID actorId, UUID personId, boolean anotherActive) {
        if (!anotherActive) {
            throw new BusinessException(ErrorKind.CONFLICT, "LAST_ADMINISTRATOR");
        }
        if (personId.equals(actorId)) {
            throw new BusinessException(ErrorKind.FORBIDDEN, "OWN_ACCOUNT");
        }
    }

    /**
     * Lo que va a permitir el perfil Administrador.
     *
     * @throws BusinessException si pierde alguna acción de Usuarios o de Perfiles y permisos
     */
    public static void checkContent(Set<String> permissions, PermissionCatalog catalog) {
        if (!permissions.containsAll(catalog.administratorKeeps())) {
            throw protectedProfile();
        }
    }

    /** El perfil Administrador no cambia así: ni pierde lo que necesita ni se apaga. */
    public static BusinessException protectedProfile() {
        return new BusinessException(ErrorKind.CONFLICT, "ADMINISTRATOR_PROFILE_PROTECTED");
    }
}
