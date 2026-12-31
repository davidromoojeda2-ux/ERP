package com.techstore.identity.application;

import com.techstore.identity.application.port.in.DisconnectMyPhoneUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.CurrentAccess;
import com.techstore.identity.application.port.out.PhoneRequirements;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.domain.account.ConnectedPhone;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.List;
import org.springframework.stereotype.Service;

/** Apaga el código sin cerrar ninguna sesión (specs/009, R23). */
@Service
class DisconnectMyPhone implements DisconnectMyPhoneUseCase {

    private final OwnAccounts own;
    private final CurrentAccess current;
    private final SettleAccountChanges settle;
    private final AccountProvider accounts;
    private final PhoneRequirements requirements;
    private final CodeChecks codes;
    private final PhoneDisconnection disconnection;

    DisconnectMyPhone(
            OwnAccounts own,
            CurrentAccess current,
            SettleAccountChanges settle,
            AccountProvider accounts,
            PhoneRequirements requirements,
            CodeChecks codes,
            PhoneDisconnection disconnection) {
        this.own = own;
        this.current = current;
        this.settle = settle;
        this.accounts = accounts;
        this.requirements = requirements;
        this.codes = codes;
        this.disconnection = disconnection;
    }

    @Override
    public void execute(String code) {
        Account me = own.get();
        // También a quien la envía a mano, y sin gastar una comprobación (E41)
        PhoneDisconnection.requireOptional(requirements, me.id());
        settle.settle(me.keycloakSub());
        List<ConnectedPhone> phones = accounts.phones(me.keycloakSub());
        if (!phones.isEmpty()) {
            codes.require(me, code);
        } else if (!current.current().user().phoneConnected()) {
            throw new BusinessException(ErrorKind.CONFLICT, "PHONE_NOT_CONNECTED");
        }
        disconnection.apply(me, phones);
    }
}
