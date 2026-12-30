package com.techstore.identity.application;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;

/** Por qué no se atiende a un equipo. La app decide qué hacer según el código (research R8). */
final class DeviceDenied {

    private DeviceDenied() {}

    /** No se puede comprobar que la solicitud salga de él. */
    static BusinessException unverified() {
        return denied("DEVICE_UNVERIFIED");
    }

    /** Todavía no se registró. */
    static BusinessException unknown() {
        return denied("DEVICE_UNKNOWN");
    }

    /** Lo rechazaron o lo quitaron: la app borra todo, así que solo sale con una firma buena. */
    static BusinessException removed() {
        return denied("DEVICE_REMOVED");
    }

    /** Su hora está más de 5 minutos fuera. */
    static BusinessException clock() {
        return denied("DEVICE_CLOCK");
    }

    private static BusinessException denied(String code) {
        return new BusinessException(ErrorKind.UNAUTHENTICATED, code);
    }
}
