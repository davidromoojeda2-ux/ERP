package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Puerta temporal para cambios sobre cuentas y perfiles: hasta US6 y US7, solo el Administrador puede hacerlos
 * (specs/007, T036, plan.md).
 */
@Service
class AccessChange {

    private final CurrentAuthorization current;

    AccessChange(CurrentAuthorization current) {
        this.current = current;
    }

    AuthorizationContext requireAdministrator() {
        AuthorizationContext context = current.get();
        if (!context.administrator()) {
            throw new BusinessException(ErrorKind.FORBIDDEN, "ADMINISTRATOR_ONLY");
        }
        return context;
    }

    void forbidSelf(AuthorizationContext actor, UUID targetUserId) {
        if (actor.userId().equals(targetUserId)) {
            throw new BusinessException(ErrorKind.FORBIDDEN, "OWN_ACCOUNT");
        }
    }
}
