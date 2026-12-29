package com.techstore.catalog.domain.product;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.List;
import java.util.regex.Pattern;

/** Código de barras de 13 números cuyo último comprueba a los demás (FR-007). */
public record Barcode(String value) {

    private static final int LENGTH = 13;
    private static final int TEN = 10;
    private static final Pattern THIRTEEN = Pattern.compile("[0-9]{13}");

    public Barcode {
        if (value == null || !THIRTEEN.matcher(value).matches() || !hasRightCheckDigit(value)) {
            throw BusinessException.invalid(
                    List.of(new FieldError("barcode", "BARCODE_INVALID", "Revisa los números.")));
        }
    }

    /** Los de 12 números de Estados Unidos se guardan con un cero delante. */
    public static Barcode of(String scanned) {
        return new Barcode(scanned != null && scanned.length() == LENGTH - 1 ? "0" + scanned : scanned);
    }

    private static boolean hasRightCheckDigit(String digits) {
        int sum = 0;
        for (int i = 0; i < LENGTH; i++) {
            int digit = digits.charAt(i) - '0';
            sum += i % 2 == 0 ? digit : digit * 3;
        }
        return sum % TEN == 0;
    }
}
