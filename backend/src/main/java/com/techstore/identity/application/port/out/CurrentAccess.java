package com.techstore.identity.application.port.out;

import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.access.EffectiveAccess;

/** Quién hace la solicitud, con sus accesos. */
public interface CurrentAccess {

    /** @throws com.techstore.shared.error.BusinessException {@code NO_ACCESS} si no es un usuario activo */
    UserAccess current();

    record UserAccess(AppUser user, EffectiveAccess access) {}
}
