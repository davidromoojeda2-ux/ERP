package com.techstore.identity.infrastructure.event;

import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.api.events.UserProfilesChanged;
import com.techstore.identity.application.port.in.system.SyncPhoneGroupUseCase;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/** Sincroniza el grupo {@code codigo-celular} en Keycloak ante cambios de acceso (T035, research R10 y R11). */
@Component
class KeycloakSyncListener {

    private final SyncPhoneGroupUseCase syncPhoneGroup;

    KeycloakSyncListener(SyncPhoneGroupUseCase syncPhoneGroup) {
        this.syncPhoneGroup = syncPhoneGroup;
    }

    @ApplicationModuleListener
    void on(ProfileChanged event) {
        if (event.kind() == ProfileChanged.Kind.CATALOG) {
            syncPhoneGroup.syncAll();
        } else {
            syncPhoneGroup.syncProfile(event.profileId());
        }
    }

    @ApplicationModuleListener
    void on(UserProfilesChanged event) {
        syncPhoneGroup.syncUser(event.userId());
    }

    @ApplicationModuleListener
    void on(UserAccountChanged event) {
        if (event.kind() == UserAccountChanged.Kind.CREATED || event.kind() == UserAccountChanged.Kind.REACTIVATED) {
            syncPhoneGroup.syncUser(event.userId());
        }
    }
}
