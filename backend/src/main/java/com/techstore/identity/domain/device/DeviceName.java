package com.techstore.identity.domain.device;

import com.techstore.identity.domain.user.SearchKey;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.List;
import java.util.regex.Pattern;

/** Nombre de un equipo, de hasta 60 caracteres y único en su sucursal sin distinguir tildes ni mayúsculas (FR-001). */
public record DeviceName(String value) {

    private static final int MAX = 60;
    private static final Pattern SPACES = Pattern.compile("[\\s\\p{Z}]+");

    public DeviceName {
        if (value == null || value.isBlank() || value.length() > MAX) {
            throw BusinessException.invalid(
                    List.of(new FieldError("name", "INVALID", "Escribe un nombre, hasta 60 caracteres.")));
        }
    }

    /** Sin espacios a los lados ni repetidos: dos nombres que se leen igual son el mismo. */
    public static DeviceName of(String raw) {
        return new DeviceName(
                raw == null ? null : SPACES.matcher(raw).replaceAll(" ").trim());
    }

    /** Con lo que se compara: «Caja 1» y «caja 1» son el mismo (CU-08-E2). */
    public String key() {
        return SearchKey.of(value);
    }
}
