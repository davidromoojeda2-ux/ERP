package com.techstore.identity.domain.access;

import java.util.Set;

/**
 * El perfil inicial Administrador, reconocido por su código y nunca por su nombre, que se puede cambiar (FR-018,
 * RN-25). Solo el dominio sabe cuál es: el resto pregunta aquí.
 */
public final class AdministratorProfile {

    public static final String CODE = "ADMIN";

    /** Módulos cuyas acciones conserva siempre: sin ellas nadie podría administrar los accesos (RN-25). */
    static final Set<String> MODULES_IT_KEEPS = Set.of("users", "profiles");

    private AdministratorProfile() {}

    public static boolean is(String profileCode) {
        return CODE.equals(profileCode);
    }
}
