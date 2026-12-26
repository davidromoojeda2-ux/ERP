package com.techstore.identity.application.port.in.system;

import java.time.Instant;

/**
 * El equipo técnico desde el servidor (research R18): la primera cuenta de Administrador y su recuperación, sin abrir
 * puertos. Pasa por las mismas reglas que la pantalla y deja registro con «Equipo técnico» como autor.
 */
public interface AdministratorAccountUseCase {

    /** Solo si no hay ningún Administrador activo ({@code ADMINISTRATOR_EXISTS}). */
    IssuedPassword createFirst(String username, String displayName, String email);

    /** Una contraseña temporal nueva y sin celular, para un Administrador activo ({@code ADMINISTRATOR_NOT_FOUND}). */
    IssuedPassword recover(String username);

    /** La contraseña temporal, que se muestra una sola vez y nunca se registra. */
    record IssuedPassword(String username, String value, Instant expiresAt) {

        @Override
        public String toString() {
            return "IssuedPassword[username=" + username + ", value=oculta, expiresAt=" + expiresAt + "]";
        }
    }
}
