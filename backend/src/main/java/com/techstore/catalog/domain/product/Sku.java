package com.techstore.catalog.domain.product;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.List;
import java.util.regex.Pattern;

/** Código de una variante. La base lo hace único en todo el catálogo, sin distinguir mayúsculas (FR-007). */
public record Sku(String value) {

    private static final Pattern FORM = Pattern.compile("[A-Za-z0-9._/-]{1,40}");

    public Sku {
        if (value == null || !FORM.matcher(value).matches()) {
            throw BusinessException.invalid(List.of(new FieldError(
                    "sku", "INVALID", "Usa letras, números, punto, guion o barra, hasta 40 caracteres.")));
        }
    }
}
