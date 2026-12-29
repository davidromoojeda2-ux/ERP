package com.techstore.identity.domain.policy;

import com.techstore.identity.api.IdentityPermissions;

/** Lo que se hace con la cuenta de una persona desde Usuarios (FR-028). */
public enum AccountAction {
    EDIT_DATA(IdentityPermissions.USER_EDIT, true),
    GIVE_PASSWORD(IdentityPermissions.USER_EDIT, false),
    REMOVE_PHONE(IdentityPermissions.USER_EDIT, false),
    UNLOCK(IdentityPermissions.USER_EDIT, false),
    CLOSE_SESSIONS(IdentityPermissions.USER_REVOKE_SESSIONS, true),
    DEACTIVATE(IdentityPermissions.USER_DEACTIVATE, false),
    REACTIVATE(IdentityPermissions.USER_DEACTIVATE, false);

    private final String permission;
    private final boolean onOneself;

    AccountAction(String permission, boolean onOneself) {
        this.permission = permission;
        this.onOneself = onOneself;
    }

    public String permission() {
        return permission;
    }

    /**
     * La contraseña y el celular propios van en Mi cuenta, y nadie se da de baja (FR-027, FR-029). Tampoco se desbloquea
     * a sí mismo: con una sesión robada se podría probar la contraseña sin límite.
     */
    boolean onOneself() {
        return onOneself;
    }
}
