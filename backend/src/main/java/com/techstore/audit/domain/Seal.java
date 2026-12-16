package com.techstore.audit.domain;

/** Huella que solo puede calcular quien tiene la clave, que no está en la base. */
public interface Seal {

    /** 64 caracteres hexadecimales. */
    String of(String text);

    int keyId();
}
