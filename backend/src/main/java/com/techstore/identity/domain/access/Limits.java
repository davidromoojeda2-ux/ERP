package com.techstore.identity.domain.access;

/** Límites de un perfil (FR-010): el descuento en porcentaje y los demás en soles enteros. 0 es «No puede». */
public record Limits(int discountPct, int voidAmount, int returnAmount, int poApprovalAmount) {

    /** Con varios perfiles, en cada límite rige el mayor (RN-23). */
    Limits highest(Limits other) {
        return new Limits(
                Math.max(discountPct, other.discountPct),
                Math.max(voidAmount, other.voidAmount),
                Math.max(returnAmount, other.returnAmount),
                Math.max(poApprovalAmount, other.poApprovalAmount));
    }
}
