package com.techstore.identity.application;

import com.techstore.identity.application.port.in.system.SyncPhoneGroupUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.PhoneRequirements;
import com.techstore.identity.application.port.out.PhoneRequirements.Target;
import com.techstore.shared.error.BusinessException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** Mueve a cada persona dentro o fuera del grupo {@code codigo-celular} en Keycloak (T035, research R10 y R11). */
@Service
public class SyncPhoneGroup implements SyncPhoneGroupUseCase {

    private final PhoneRequirements requirements;
    private final AccountProvider accounts;

    SyncPhoneGroup(PhoneRequirements requirements, AccountProvider accounts) {
        this.requirements = requirements;
        this.accounts = accounts;
    }

    @Override
    public void syncUser(UUID userId) {
        requirements
                .ofUser(userId)
                .ifPresent(target -> accounts.setPhoneRequired(target.keycloakSub(), target.requiresCode()));
    }

    @Override
    public void syncProfile(UUID profileId) {
        sync(requirements.ofProfile(profileId));
    }

    @Override
    public void syncAll() {
        sync(requirements.ofAllActiveUsers());
    }

    private void sync(List<Target> targets) {
        BusinessException failure = null;
        for (Target target : targets) {
            try {
                accounts.setPhoneRequired(target.keycloakSub(), target.requiresCode());
            } catch (BusinessException unavailable) {
                failure = unavailable;
            }
        }
        // Una cuenta con problemas no deja sin código a las demás; el evento queda pendiente y se reintenta
        if (failure != null) {
            throw failure;
        }
    }
}
