package com.techstore.identity.api;

import java.time.Instant;
import java.util.UUID;

/** Comprueba si una sesión web o token de la app sigue vigente respecto a {@code sessions_valid_from} (specs/007 R14). */
public interface SessionValidity {

    /** @param sessionId el {@code sid} de Keycloak, o {@code null} en una sesión abierta antes de guardarlo */
    boolean isValid(UUID keycloakSub, Instant loginAt, String sessionId);
}
