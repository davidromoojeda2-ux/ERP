package com.techstore.identity.api;

/** Límites de un perfil. El descuento va en porcentaje; los demás, en soles enteros. */
public enum LimitType {
    DISCOUNT_PCT,
    VOID_AMOUNT,
    RETURN_AMOUNT,
    PO_APPROVAL_AMOUNT
}
