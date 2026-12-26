package com.techstore.identity.domain.access;

import java.util.function.ToIntFunction;

/** Límites de un perfil (FR-010): el descuento en porcentaje y los demás en soles enteros. 0 es «No puede». */
public record Limits(int discountPct, int voidAmount, int returnAmount, int poApprovalAmount) {

    /** No puede nada. */
    public static final Limits NONE = new Limits(0, 0, 0, 0);

    /** Los que dice {@code value} para cada uno. */
    public static Limits of(ToIntFunction<LimitKind> value) {
        return new Limits(
                value.applyAsInt(LimitKind.DISCOUNT_PCT),
                value.applyAsInt(LimitKind.VOID_AMOUNT),
                value.applyAsInt(LimitKind.RETURN_AMOUNT),
                value.applyAsInt(LimitKind.PO_APPROVAL_AMOUNT));
    }

    /** Con varios perfiles, en cada límite rige el mayor (RN-23). */
    Limits highest(Limits other) {
        return new Limits(
                Math.max(discountPct, other.discountPct),
                Math.max(voidAmount, other.voidAmount),
                Math.max(returnAmount, other.returnAmount),
                Math.max(poApprovalAmount, other.poApprovalAmount));
    }
}
