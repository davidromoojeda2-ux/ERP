package com.techstore.identity.application;

import com.techstore.identity.application.port.out.CurrentAccess;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import org.springframework.stereotype.Service;

/** La cuenta de quien hace la solicitud. Sale siempre de su sesión: ninguna operación recibe a quién (specs/009, E43). */
@Service
class OwnAccounts {

    private final CurrentAccess current;
    private final UserAccountStore store;

    OwnAccounts(CurrentAccess current, UserAccountStore store) {
        this.current = current;
        this.store = store;
    }

    Account get() {
        return store.find(current.current().user().id()).orElseThrow();
    }
}
