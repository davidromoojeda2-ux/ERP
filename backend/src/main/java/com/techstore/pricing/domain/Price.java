package com.techstore.pricing.domain;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/** Monto de una variante en una lista: mayor que 0 y con dos decimales (FR-011). */
public record Price(BigDecimal amount) {

    static final int DECIMALS = 2;
    private static final int MAX_WHOLE_DIGITS = 10;

    public Price {
        if (amount == null
                || amount.signum() <= 0
                || amount.stripTrailingZeros().scale() > DECIMALS
                || amount.precision() - amount.scale() > MAX_WHOLE_DIGITS) {
            throw BusinessException.invalid(List.of(new FieldError("amount", "INVALID", "Escribe un precio.")));
        }
        amount = amount.setScale(DECIMALS, RoundingMode.UNNECESSARY);
    }
}
