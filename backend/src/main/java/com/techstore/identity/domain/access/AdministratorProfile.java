package com.techstore.identity.domain.access;

/**
 * El perfil inicial Administrador, reconocido por su código y nunca por su nombre, que se puede cambiar (FR-018,
 * RN-25). Solo el dominio sabe cuál es: el resto pregunta aquí.
 */
public final class AdministratorProfile {

    public static final String CODE = "ADMIN";

    private AdministratorProfile() {}

    public static boolean is(String profileCode) {
        return CODE.equals(profileCode);
    }
}
