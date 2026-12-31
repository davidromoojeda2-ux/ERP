package com.techstore.identity.api;

import java.time.Instant;
import java.util.UUID;

/**
 * Lo que el canal sabe de un ingreso recién completado o de un token recibido (research R10).
 *
 * @param keycloakSub identificador de la cuenta en Keycloak
 * @param authTime hora en que terminó el ingreso en Keycloak; sin ella, el ingreso nunca cuenta como hecho con código
 * @param otpInToken si el token ya declara {@code otp} en {@code amr}
 * @param checkProvider si es un ingreso recién completado, que siempre se puede confirmar con Keycloak
 * @param sessionId el {@code sid} de Keycloak (specs/009, R20)
 */
public record LoginFacts(
        UUID keycloakSub, Instant authTime, boolean otpInToken, boolean checkProvider, String sessionId) {}
