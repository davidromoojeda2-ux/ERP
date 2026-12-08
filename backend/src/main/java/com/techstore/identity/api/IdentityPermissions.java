package com.techstore.identity.api;

/** Permisos base de identity (docs/02 §3.2). */
public final class IdentityPermissions {

    /** Ver su nombre y sus sucursales: todo usuario activo. */
    public static final String SELF_VIEW = "self:view";

    /** Cerrar su sesión: toda sesión autenticada, también la de un usuario desactivado. */
    public static final String SESSION_CLOSE = "session:close";

    private IdentityPermissions() {}
}
