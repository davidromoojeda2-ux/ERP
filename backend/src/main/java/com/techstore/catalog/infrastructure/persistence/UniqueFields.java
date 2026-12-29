package com.techstore.catalog.infrastructure.persistence;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.List;
import org.springframework.dao.DuplicateKeyException;

/**
 * Convierte un código repetido en un error de su campo. La base es la que decide, así que también cubre a dos personas
 * que guardan el mismo a la vez (RF-CAT-E16, research R4).
 */
final class UniqueFields {

    private UniqueFields() {}

    /**
     * @param row dónde va la variante en lo que se envió, como {@code variants[1]}
     * @return el error para la persona, o el mismo si lo repetido es otra cosa
     */
    static RuntimeException translate(DuplicateKeyException repeated, String row) {
        String detail = String.valueOf(repeated.getMessage());
        if (detail.contains("variant_sku_key")) {
            return taken(row + ".sku", "SKU_EXISTS");
        }
        if (detail.contains("variant_barcode_key")) {
            return taken(row + ".barcode", "BARCODE_EXISTS");
        }
        return repeated;
    }

    private static BusinessException taken(String field, String code) {
        return BusinessException.invalid(List.of(new FieldError(field, code, "Este código ya es de otra variante.")));
    }
}
