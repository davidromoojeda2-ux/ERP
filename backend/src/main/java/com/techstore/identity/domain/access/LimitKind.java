package com.techstore.identity.domain.access;

import java.util.function.ToIntFunction;

/** Los cuatro límites de un perfil (FR-010). El descuento va en porcentaje; los demás, en soles enteros. */
public enum LimitKind {
    DISCOUNT_PCT("discountPct", 100, Limits::discountPct),
    VOID_AMOUNT("voidAmount", 999_999, Limits::voidAmount),
    RETURN_AMOUNT("returnAmount", 999_999, Limits::returnAmount),
    PO_APPROVAL_AMOUNT("poApprovalAmount", 999_999, Limits::poApprovalAmount);

    private final String field;
    private final int max;
    private final ToIntFunction<Limits> value;

    LimitKind(String field, int max, ToIntFunction<Limits> value) {
        this.field = field;
        this.max = max;
        this.value = value;
    }

    /** Su nombre en el contrato. */
    public String field() {
        return field;
    }

    public int max() {
        return max;
    }

    public int of(Limits limits) {
        return value.applyAsInt(limits);
    }

    public boolean accepts(int amount) {
        return amount >= 0 && amount <= max;
    }
}
