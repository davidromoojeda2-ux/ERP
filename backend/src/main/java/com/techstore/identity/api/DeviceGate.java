package com.techstore.identity.api;

/**
 * Revisa que una solicitud salga del equipo que dice (research R8). Si no, lanza una {@code BusinessException} con el
 * código {@code DEVICE_*} del contrato.
 */
public interface DeviceGate {

    /** El que usa un código: puede no estar registrado todavía y por eso manda su clave (research R4). */
    AppDevice enrolling(SignedCall call);

    /** Uno ya registrado, aprobado o por aprobar. */
    AppDevice registered(SignedCall call);
}
