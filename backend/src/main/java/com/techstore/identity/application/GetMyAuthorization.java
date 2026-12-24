package com.techstore.identity.application;

import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.in.GetMyAuthorizationUseCase;
import com.techstore.identity.application.port.in.MyAuthorization;
import com.techstore.identity.application.port.in.MyAuthorization.BranchAccess;
import com.techstore.identity.application.port.out.CurrentAccess;
import com.techstore.identity.application.port.out.MenuModules;
import com.techstore.identity.domain.access.EffectiveAccess;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GetMyAuthorization implements GetMyAuthorizationUseCase {

    private final CurrentAccess current;
    private final MenuModules modules;

    GetMyAuthorization(CurrentAccess current, MenuModules modules) {
        this.current = current;
        this.modules = modules;
    }

    @Override
    @Transactional(readOnly = true)
    public MyAuthorization execute() {
        EffectiveAccess access = current.current().access();
        Set<String> anywhere = access.grants().values().stream()
                .flatMap(grants -> grants.permissions().stream())
                .collect(Collectors.toCollection(HashSet::new));
        // Quien solo da perfiles los da desde Usuarios (research R4)
        if (anywhere.contains(IdentityPermissions.PROFILE_ASSIGN)) {
            anywhere.add(IdentityPermissions.USER_VIEW);
        }
        return new MyAuthorization(
                access.administrator(),
                modules.openedBy(anywhere),
                modules.available(),
                access.grants().entrySet().stream()
                        .map(entry -> new BranchAccess(entry.getKey(), entry.getValue()))
                        .toList());
    }
}
