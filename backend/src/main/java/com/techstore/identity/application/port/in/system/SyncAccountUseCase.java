package com.techstore.identity.application.port.in.system;

import java.util.UUID;

/** Lleva a Keycloak lo que ya se decidió en PostgreSQL sobre el ingreso de una persona (research R11). */
public interface SyncAccountUseCase {

    /** Permite o impide el ingreso según cómo está la cuenta ahora, no según el evento que llegó. */
    void syncAccess(UUID userId);

    void closeSessions(UUID userId);
}
