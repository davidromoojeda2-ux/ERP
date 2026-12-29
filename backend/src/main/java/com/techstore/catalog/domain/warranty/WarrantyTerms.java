package com.techstore.catalog.domain.warranty;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.ArrayList;
import java.util.List;

/**
 * Lo que cubre una garantía (FR-017).
 *
 * @param storeMonths de 0 a 24
 * @param manufacturerMonths de 0 a 60
 * @param extendOnRepair si se alarga cuando se repara
 * @param expiringThresholdDays cuántos días antes de terminar se avisa, de 1 a 90 (RN-05)
 */
public record WarrantyTerms(
        int storeMonths, int manufacturerMonths, boolean extendOnRepair, int expiringThresholdDays) {

    private static final int MAX_STORE_MONTHS = 24;
    private static final int MAX_MANUFACTURER_MONTHS = 60;
    private static final int MAX_THRESHOLD_DAYS = 90;

    public WarrantyTerms {
        List<FieldError> errors = new ArrayList<>();
        check(errors, "storeMonths", storeMonths, 0, MAX_STORE_MONTHS);
        check(errors, "manufacturerMonths", manufacturerMonths, 0, MAX_MANUFACTURER_MONTHS);
        check(errors, "expiringThresholdDays", expiringThresholdDays, 1, MAX_THRESHOLD_DAYS);
        if (!errors.isEmpty()) {
            throw BusinessException.invalid(errors);
        }
    }

    private static void check(List<FieldError> errors, String field, int value, int min, int max) {
        if (value < min || value > max) {
            errors.add(new FieldError(field, "INVALID", "Escribe un número de " + min + " a " + max + "."));
        }
    }
}
