package com.techstore.identity.application;

import com.techstore.identity.application.port.in.GetMyProfileUseCase;
import com.techstore.identity.application.port.in.MyProfile;
import com.techstore.identity.application.port.out.CurrentAccess;
import com.techstore.identity.application.port.out.CurrentAccess.UserAccess;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GetMyProfile implements GetMyProfileUseCase {

    private final CurrentAccess current;

    GetMyProfile(CurrentAccess current) {
        this.current = current;
    }

    @Override
    @Transactional(readOnly = true)
    public MyProfile execute() {
        UserAccess me = current.current();
        return new MyProfile(
                me.user().id(), me.user().displayName(), me.access().branches());
    }
}
