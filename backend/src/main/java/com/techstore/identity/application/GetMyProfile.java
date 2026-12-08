package com.techstore.identity.application;

import com.techstore.identity.application.port.in.GetMyProfileUseCase;
import com.techstore.identity.application.port.in.MyProfile;
import com.techstore.identity.application.port.out.AppUsers;
import com.techstore.identity.application.port.out.CurrentAccount;
import com.techstore.identity.domain.AppUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GetMyProfile implements GetMyProfileUseCase {

    private final CurrentAccount account;
    private final AppUsers users;

    GetMyProfile(CurrentAccount account, AppUsers users) {
        this.account = account;
        this.users = users;
    }

    @Override
    @Transactional(readOnly = true)
    public MyProfile execute() {
        AppUser user = AppUser.requireActive(account.keycloakSub().flatMap(users::findByKeycloakSub));
        return new MyProfile(user.id(), user.displayName(), user.activeBranches());
    }
}
