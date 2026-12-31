package com.techstore.identity.application;

import com.techstore.identity.application.port.in.SettleMyAccountChangesUseCase;
import com.techstore.identity.application.port.out.AccountChanges;
import com.techstore.identity.application.port.out.AccountSteps;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
class SettleMyAccountChanges implements SettleMyAccountChangesUseCase {

    private final OwnAccounts own;
    private final SettleAccountChanges settle;
    private final AccountChanges changes;
    private final AccountSteps steps;

    SettleMyAccountChanges(OwnAccounts own, SettleAccountChanges settle, AccountChanges changes, AccountSteps steps) {
        this.own = own;
        this.settle = settle;
        this.changes = changes;
        this.steps = steps;
    }

    @Override
    public List<OwnChange> execute() {
        Account me = own.get();
        settle.settle(me.keycloakSub());
        Instant since = steps.since();
        if (since == null) {
            return List.of();
        }
        return changes.since(me.id(), since).stream()
                .map(result -> OwnChange.valueOf(result.name()))
                .toList();
    }
}
