package com.techstore.identity.api;

import java.time.Instant;
import java.util.UUID;

/**
 * Lo que el canal sabe de un ingreso recién completado o de un token recibido (research R10).
 *
 * @param keycloakSub identificador de la cuenta en Keycloak
 * @param authTime hora en que terminó el ingreso en Keycloak
 * @param otpInToken si el token ya declara {@code otp} en {@code amr}
 * @param checkProvider si conviene consultar a Keycloak cuando no hay fecha guardada de celular
 */
public record LoginFacts(UUID keycloakSub, Instant authTime, boolean otpInToken, boolean checkProvider) {}
