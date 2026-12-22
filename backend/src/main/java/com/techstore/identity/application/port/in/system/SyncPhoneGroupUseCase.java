package com.techstore.identity.application.port.in.system;

import java.util.UUID;

/** Mantiene al día el grupo que exige código del celular en Keycloak cuando cambian los accesos (research R10). */
public interface SyncPhoneGroupUseCase {

    void syncUser(UUID userId);

    void syncProfile(UUID profileId);

    void syncAll();
}
