package com.techstore.identity.application;

import com.techstore.identity.application.port.in.system.SyncAccountUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * La baja y el cierre de sesiones en Keycloak (research R11). Un evento puede llegar tarde, después de que la persona
 * volvió: por eso siempre lee cómo está la cuenta en ese momento.
 */
@Service
class SyncAccount implements SyncAccountUseCase {

    private final UserAccountStore store;
    private final AccountProvider accounts;

    SyncAccount(UserAccountStore store, AccountProvider accounts) {
        this.store = store;
        this.accounts = accounts;
    }

    @Override
    public void syncAccess(UUID userId) {
        Optional<Account> seen = store.find(userId);
        while (seen.isPresent()) {
            Account account = seen.get();
            accounts.setEnabled(account.keycloakSub(), account.active());
            if (!account.active()) {
                accounts.closeSessions(account.keycloakSub());
            }
            // Si cambió mientras Keycloak respondía, lo escrito ya no vale
            seen = store.find(userId).filter(now -> now.active() != account.active());
        }
    }

    @Override
    public void closeSessions(UUID userId) {
        store.find(userId).ifPresent(account -> accounts.closeSessions(account.keycloakSub()));
    }
}
