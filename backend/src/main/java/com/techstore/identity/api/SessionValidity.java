package com.techstore.identity.api;

import java.time.Instant;
import java.util.UUID;

/** Comprueba si una sesión web o token de la app sigue vigente respecto a {@code sessions_valid_from} (R14). */
public interface SessionValidity {

    boolean isValid(UUID keycloakSub, Instant loginAt);
}
