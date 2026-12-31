package com.techstore.identity.application;

import com.techstore.identity.application.port.in.StartMyPhoneConnectionUseCase;
import com.techstore.identity.application.port.out.AccountChanges;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.AccountSteps;
import com.techstore.identity.application.port.out.CurrentAccount;
import com.techstore.identity.application.port.out.ProviderPages;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.domain.account.PhoneChange;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.net.URI;
import java.time.Instant;
import org.springframework.stereotype.Service;

/** Da el permiso para conectar un celular (specs/009, R22). Quien ya tiene uno muestra antes que lo tiene en la mano. */
@Service
class StartMyPhoneConnection implements StartMyPhoneConnectionUseCase {

    private final OwnAccounts own;
    private final CurrentAccount session;
    private final SettleAccountChanges settle;
    private final AccountProvider accounts;
    private final CodeChecks codes;
    private final AccountChanges changes;
    private final AccountSteps steps;
    private final ProviderPages pages;

    StartMyPhoneConnection(
            OwnAccounts own,
            CurrentAccount session,
            SettleAccountChanges settle,
            AccountProvider accounts,
            CodeChecks codes,
            AccountChanges changes,
            AccountSteps steps,
            ProviderPages pages) {
        this.own = own;
        this.session = session;
        this.settle = settle;
        this.accounts = accounts;
        this.codes = codes;
        this.changes = changes;
        this.steps = steps;
        this.pages = pages;
    }

    @Override
    public URI execute(String code) {
        Account me = own.get();
        if (session.sessionId() == null) {
            // Abierta antes de que el ERP guardara el identificador: sin él, el permiso no sería de ninguna sesión
            throw new BusinessException(ErrorKind.UNAUTHENTICATED, "SESSION_EXPIRED");
        }
        // Antes de dar otro permiso: el nuevo reemplaza al que cubría un celular recién conectado
        settle.settle(me.keycloakSub());
        // Se pregunta a Keycloak y no a la base: aquí no puede quedar uno sin comprobar
        if (!accounts.phones(me.keycloakSub()).isEmpty()) {
            codes.require(me, code);
        }
        Instant now = Instant.now();
        changes.grant(me.id(), PhoneChange.grant(session.sessionId(), now));
        steps.opened(now);
        return pages.connectPhone();
    }
}
