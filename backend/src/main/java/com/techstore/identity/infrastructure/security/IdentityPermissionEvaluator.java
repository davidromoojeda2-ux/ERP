package com.techstore.identity.infrastructure.security;

import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.out.CurrentAccount;
import java.io.Serializable;
import java.util.UUID;
import org.springframework.security.access.PermissionEvaluator;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Decide cada permiso de {@code @PreAuthorize} (docs/02 §3.2):
 *
 * <ul>
 *   <li>{@code hasPermission(#branchId, 'Branch', 'sale:void')} lo pide en esa sucursal;
 *   <li>{@code hasPermission(null, 'product:view')}, en alguna de las suyas.
 * </ul>
 *
 * Todo lo demás se niega.
 */
@Component
class IdentityPermissionEvaluator implements PermissionEvaluator {

    private static final String BRANCH = "Branch";

    private final CurrentAccount account;
    private final CurrentAuthorization current;

    IdentityPermissionEvaluator(CurrentAccount account, CurrentAuthorization current) {
        this.account = account;
        this.current = current;
    }

    @Override
    public boolean hasPermission(Authentication authentication, Object target, Object permission) {
        // Lo tiene el equipo que firmó, y nada más que eso: nunca una persona (specs/009, research R4)
        if (IdentityPermissions.DEVICE_ENROLL.equals(permission)) {
            return target == null && SecurityContextDevice.of(authentication).isPresent();
        }
        if (target != null || account.keycloakSub().isEmpty()) {
            return false;
        }
        // También quien está de baja puede cerrar su sesión
        return IdentityPermissions.SESSION_CLOSE.equals(permission)
                || current.get().allows(String.valueOf(permission));
    }

    @Override
    public boolean hasPermission(Authentication authentication, Serializable id, String type, Object permission) {
        return BRANCH.equals(type)
                && id instanceof UUID branchId
                && account.keycloakSub().isPresent()
                && current.get().allowsIn(branchId, String.valueOf(permission));
    }
}
