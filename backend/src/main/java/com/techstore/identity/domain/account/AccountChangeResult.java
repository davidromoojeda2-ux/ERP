package com.techstore.identity.domain.account;

/** Qué cambió una persona en su propia cuenta. {@code PHONE_DISCARDED}: conectó un celular sin permiso y se quita. */
public enum AccountChangeResult {
    PASSWORD_CHANGED,
    PHONE_CONNECTED,
    PHONE_CHANGED,
    PHONE_DISCARDED
}
