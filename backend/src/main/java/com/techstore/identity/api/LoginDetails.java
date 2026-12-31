package com.techstore.identity.api;

import java.time.Instant;

/**
 * De dónde viene la solicitud. Cada canal lo deja en los detalles de la autenticación.
 *
 * @param client navegador o equipo, como «Chrome en Windows», o {@code null} si no se reconoce
 * @param sessionId el {@code sid} de Keycloak, o {@code null} en una sesión abierta antes de guardarlo
 * @param loginAt cuándo escribió su contraseña
 */
public record LoginDetails(String client, String sessionId, Instant loginAt) {}
