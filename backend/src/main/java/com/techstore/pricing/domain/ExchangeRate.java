package com.techstore.pricing.domain;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

/** Soles por un dólar en un día de Lima, de 1.000 a 9.999 (FR-013). */
public record ExchangeRate(LocalDate day, BigDecimal rate) {

    private static final int DECIMALS = 3;
    private static final BigDecimal MIN = new BigDecimal("1.000");
    private static final BigDecimal MAX = new BigDecimal("9.999");

    public ExchangeRate {
        Objects.requireNonNull(day);
        if (rate == null
                || rate.compareTo(MIN) < 0
                || rate.compareTo(MAX) > 0
                || rate.stripTrailingZeros().scale() > DECIMALS) {
            throw BusinessException.invalid(
                    List.of(new FieldError("rate", "INVALID", "Escribe el tipo de cambio, como 3.742.")));
        }
        rate = rate.setScale(DECIMALS, RoundingMode.UNNECESSARY);
    }
}
