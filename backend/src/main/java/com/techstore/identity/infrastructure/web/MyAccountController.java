package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.DisconnectMyPhoneUseCase;
import com.techstore.identity.application.port.in.GetMyAccountUseCase;
import com.techstore.identity.application.port.in.SettleMyAccountChangesUseCase;
import com.techstore.identity.application.port.in.StartMyPasswordChangeUseCase;
import com.techstore.identity.application.port.in.StartMyPhoneConnectionUseCase;
import com.techstore.shared.web.Calls;
import contract.admin.api.MyAccountApi;
import contract.admin.model.AccountChange;
import contract.admin.model.AccountChanges;
import contract.admin.model.AccountStep;
import contract.admin.model.MyAccount;
import contract.admin.model.MyAccountProfile;
import contract.admin.model.MyPhone;
import contract.admin.model.PhoneCodeInput;
import contract.admin.model.PhoneConnectionInput;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Mi cuenta en la web (contracts/openapi/admin-api.yaml, tag MyAccount). */
@RestController
class MyAccountController {

    private final GetMyAccountUseCase getMyAccount;
    private final StartMyPasswordChangeUseCase startMyPasswordChange;
    private final StartMyPhoneConnectionUseCase startMyPhoneConnection;
    private final DisconnectMyPhoneUseCase disconnectMyPhone;
    private final SettleMyAccountChangesUseCase settleMyAccountChanges;

    MyAccountController(
            GetMyAccountUseCase getMyAccount,
            StartMyPasswordChangeUseCase startMyPasswordChange,
            StartMyPhoneConnectionUseCase startMyPhoneConnection,
            DisconnectMyPhoneUseCase disconnectMyPhone,
            SettleMyAccountChangesUseCase settleMyAccountChanges) {
        this.getMyAccount = getMyAccount;
        this.startMyPasswordChange = startMyPasswordChange;
        this.startMyPhoneConnection = startMyPhoneConnection;
        this.disconnectMyPhone = disconnectMyPhone;
        this.settleMyAccountChanges = settleMyAccountChanges;
    }

    @GetMapping(MyAccountApi.PATH_GET_MY_ACCOUNT)
    @Calls(GetMyAccountUseCase.class)
    ResponseEntity<MyAccount> getMyAccount() {
        var account = getMyAccount.execute();
        return answer(new MyAccount(
                account.displayName(),
                account.username(),
                account.profiles().stream()
                        .map(profile -> new MyAccountProfile(profile.name(), profile.allBranches(), profile.branches()))
                        .toList(),
                new MyPhone(account.phoneConnected(), account.phoneRequired())));
    }

    @PostMapping(MyAccountApi.PATH_START_MY_PASSWORD_CHANGE)
    @Calls(StartMyPasswordChangeUseCase.class)
    ResponseEntity<AccountStep> startMyPasswordChange() {
        return answer(new AccountStep(startMyPasswordChange.execute()));
    }

    @PostMapping(MyAccountApi.PATH_START_MY_PHONE_CONNECTION)
    @Calls(StartMyPhoneConnectionUseCase.class)
    ResponseEntity<AccountStep> startMyPhoneConnection(@Valid @RequestBody PhoneConnectionInput input) {
        return answer(new AccountStep(startMyPhoneConnection.execute(input.getCode())));
    }

    @PostMapping(MyAccountApi.PATH_DISCONNECT_MY_PHONE)
    @Calls(DisconnectMyPhoneUseCase.class)
    ResponseEntity<Void> disconnectMyPhone(@Valid @RequestBody PhoneCodeInput input) {
        disconnectMyPhone.execute(input.getCode());
        return ResponseEntity.noContent().build();
    }

    @PostMapping(MyAccountApi.PATH_SETTLE_MY_ACCOUNT_CHANGES)
    @Calls(SettleMyAccountChangesUseCase.class)
    ResponseEntity<AccountChanges> settleMyAccountChanges() {
        return answer(new AccountChanges(settleMyAccountChanges.execute().stream()
                .map(change -> AccountChange.valueOf(change.name()))
                .toList()));
    }

    private static <T> ResponseEntity<T> answer(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
