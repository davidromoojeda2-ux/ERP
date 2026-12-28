package com.techstore.identity.infrastructure.event;

import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.api.events.UserProfilesChanged;
import com.techstore.identity.application.port.in.system.ModuleAvailabilityChanged;
import com.techstore.identity.application.port.in.system.SyncAccountUseCase;
import com.techstore.identity.application.port.in.system.SyncPhoneGroupUseCase;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;

/**
 * Lleva a Keycloak los cambios de acceso: el grupo {@code codigo-celular}, la baja y el cierre de sesiones (research R10). Sin
 * transacción: ninguna llamada a Keycloak retiene una conexión a la base (R11).
 */
@Component
class KeycloakSyncListener {

    private final SyncPhoneGroupUseCase syncPhoneGroup;
    private final SyncAccountUseCase syncAccount;

    KeycloakSyncListener(SyncPhoneGroupUseCase syncPhoneGroup, SyncAccountUseCase syncAccount) {
        this.syncPhoneGroup = syncPhoneGroup;
        this.syncAccount = syncAccount;
    }

    @ApplicationModuleListener(propagation = Propagation.NOT_SUPPORTED)
    void on(ProfileChanged event) {
        if (event.kind() == ProfileChanged.Kind.CATALOG) {
            syncPhoneGroup.syncAll();
        } else {
            syncPhoneGroup.syncProfile(event.profileId());
        }
    }

    /** Un paquete que se enciende puede dar accesos delicados a quien no usaba el código (specs/008, R5). */
    @ApplicationModuleListener(propagation = Propagation.NOT_SUPPORTED)
    void on(ModuleAvailabilityChanged event) {
        syncPhoneGroup.syncAll();
    }

    @ApplicationModuleListener(propagation = Propagation.NOT_SUPPORTED)
    void on(UserProfilesChanged event) {
        syncPhoneGroup.syncUser(event.userId());
    }

    @ApplicationModuleListener(propagation = Propagation.NOT_SUPPORTED)
    void on(UserAccountChanged event) {
        switch (event.kind()) {
            case CREATED -> syncPhoneGroup.syncUser(event.userId());
            case REACTIVATED -> {
                syncAccount.syncAccess(event.userId());
                syncPhoneGroup.syncUser(event.userId());
            }
            case DEACTIVATED -> syncAccount.syncAccess(event.userId());
            case SESSIONS_CLOSED -> syncAccount.closeSessions(event.userId());
            // Lo demás pasa por Keycloak antes de guardarse, o no le toca
            default -> {}
        }
    }
}
