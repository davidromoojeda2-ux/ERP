package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.GetMyAccountUseCase;
import com.techstore.identity.application.port.in.SettleMyAccountChangesUseCase;
import com.techstore.shared.web.Calls;
import contract.mobile.api.MyAccountApi;
import contract.mobile.model.AccountChange;
import contract.mobile.model.AccountChanges;
import contract.mobile.model.MyAccountProfile;
import contract.mobile.model.MyMobileAccount;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** Mi cuenta en la app. */
@RestController
class MobileMyAccountController {

    private final GetMyAccountUseCase getMyAccount;
    private final SettleMyAccountChangesUseCase settleMyAccountChanges;

    MobileMyAccountController(GetMyAccountUseCase getMyAccount, SettleMyAccountChangesUseCase settleMyAccountChanges) {
        this.getMyAccount = getMyAccount;
        this.settleMyAccountChanges = settleMyAccountChanges;
    }

    @GetMapping(MyAccountApi.PATH_GET_MY_MOBILE_ACCOUNT)
    @Calls(GetMyAccountUseCase.class)
    ResponseEntity<MyMobileAccount> getMyMobileAccount() {
        var account = getMyAccount.execute();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new MyMobileAccount(
                        account.displayName(),
                        account.profiles().stream()
                                .map(profile ->
                                        new MyAccountProfile(profile.name(), profile.allBranches(), profile.branches()))
                                .toList()));
    }

    @PostMapping(MyAccountApi.PATH_SETTLE_MY_MOBILE_ACCOUNT_CHANGES)
    @Calls(SettleMyAccountChangesUseCase.class)
    ResponseEntity<AccountChanges> settleMyMobileAccountChanges() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new AccountChanges(settleMyAccountChanges.execute().stream()
                        .map(change -> AccountChange.valueOf(change.name()))
                        .toList()));
    }
}
