package com.techstore.identity.application;

import com.techstore.identity.application.port.in.system.ExpireTemporaryPasswordsUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Expired;
import com.techstore.shared.error.BusinessException;
import java.time.Instant;
import org.springframework.stereotype.Service;

/**
 * Keycloak no vence contraseñas temporales: a las 24 horas se borra la credencial si la persona sigue sin crear la suya
 * (research R13). Desde ahí ve el mismo aviso que con una contraseña equivocada.
 */
@Service
class ExpireTemporaryPasswords implements ExpireTemporaryPasswordsUseCase {

    private final UserAccountStore store;
    private final AccountProvider accounts;

    ExpireTemporaryPasswords(UserAccountStore store, AccountProvider accounts) {
        this.store = store;
        this.accounts = accounts;
    }

    @Override
    public int expireDue() {
        int expired = 0;
        BusinessException failure = null;
        for (Expired due : store.expiredTemporaryPasswords(Instant.now())) {
            try {
                accounts.expireTemporaryPassword(due.keycloakSub(), due.dueAt());
                store.forgetTemporaryPassword(due.userId(), due.dueAt());
                expired++;
            } catch (BusinessException unavailable) {
                // Queda para la vuelta siguiente; una cuenta con problemas no detiene a las demás
                failure = unavailable;
            }
        }
        if (failure != null && expired == 0) {
            throw failure;
        }
        return expired;
    }
}
