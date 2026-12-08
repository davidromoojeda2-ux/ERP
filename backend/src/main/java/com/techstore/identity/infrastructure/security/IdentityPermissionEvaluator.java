package com.techstore.identity.infrastructure.security;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.out.AppUsers;
import com.techstore.identity.application.port.out.CurrentAccount;
import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.Branch;
import java.io.Serializable;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.security.access.PermissionEvaluator;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Decide cada permiso de {@code @PreAuthorize}. Lee el usuario de PostgreSQL en cada solicitud, así que desactivarlo lo
 * corta en la siguiente (FR-009). En H1 solo existen los permisos base (research R3).
 */
@Component
class IdentityPermissionEvaluator implements PermissionEvaluator {

    private static final Set<String> ACTIVE_USER =
            Set.of(IdentityPermissions.SELF_VIEW, IdentityPermissions.SESSION_CLOSE);

    private final CurrentAccount account;
    private final AppUsers users;

    IdentityPermissionEvaluator(CurrentAccount account, AppUsers users) {
        this.account = account;
        this.users = users;
    }

    @Override
    public boolean hasPermission(Authentication authentication, Object target, Object permission) {
        Optional<UUID> sub = account.keycloakSub();
        if (sub.isEmpty()) {
            return false;
        }
        return IdentityPermissions.SESSION_CLOSE.equals(permission)
                || context(sub.get()).allows(String.valueOf(permission));
    }

    /** Permisos sobre un objeto, como una sucursal: llegan con los perfiles en el Sprint 3. */
    @Override
    public boolean hasPermission(Authentication authentication, Serializable id, String type, Object permission) {
        return false;
    }

    private AuthorizationContext context(UUID sub) {
        AppUser user = AppUser.requireActive(users.findByKeycloakSub(sub));
        Set<UUID> branches = user.activeBranches().stream().map(Branch::id).collect(Collectors.toSet());
        return new AuthorizationContext(user.id(), branches, ACTIVE_USER);
    }
}
