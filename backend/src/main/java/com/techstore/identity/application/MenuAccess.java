package com.techstore.identity.application;

import com.techstore.identity.api.IdentityPermissions;
import java.util.HashSet;
import java.util.Set;

/** Con qué permisos se arma el menú. */
final class MenuAccess {

    private MenuAccess() {}

    /** Quien solo da perfiles los da desde Usuarios (research R4). */
    static Set<String> of(Set<String> permissions) {
        Set<String> opened = new HashSet<>(permissions);
        if (opened.contains(IdentityPermissions.PROFILE_ASSIGN)) {
            opened.add(IdentityPermissions.USER_VIEW);
        }
        return opened;
    }
}
