package com.techstore.identity.api;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Sesiones abiertas de una persona en el ERP web. La implementa {@code channels}, que es quien las guarda (R14). */
@FunctionalInterface
public interface OpenSessions {

    /**
     * @param sessionId el {@code sid} de Keycloak, o {@code null} en una abierta antes de guardarlo
     * @param client navegador y sistema, o {@code null} si no se reconoció
     * @param startedAt cuándo escribió su contraseña
     */
    record OpenSession(String sessionId, String client, Instant startedAt) {}

    List<OpenSession> of(UUID keycloakSub);
}
