package com.techstore.identity.application.port.out;

/** Comprueba los seis números del celular conectado de una persona (specs/009, R21). */
public interface PhoneCodes {

    /**
     * Uno bueno no sirve otra vez, y uno malo suma al bloqueo de la cuenta. Con la cuenta bloqueada ninguno es bueno.
     *
     * @throws com.techstore.shared.error.BusinessException {@code IDENTITY_PROVIDER_UNAVAILABLE} si no se pudo comprobar,
     *     también si no tiene un celular conectado
     */
    boolean isValid(String username, String code);
}
