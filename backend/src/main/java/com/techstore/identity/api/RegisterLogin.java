package com.techstore.identity.api;

/** Registra el ingreso de la persona y decide si entró con código del celular (research R10, T033). */
public interface RegisterLogin {

    /** @return {@code true} si el ingreso tuvo código del celular o corresponde al primer enlace dentro de 30 min */
    boolean register(LoginFacts facts);
}
