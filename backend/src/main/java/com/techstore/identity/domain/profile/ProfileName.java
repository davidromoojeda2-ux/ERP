package com.techstore.identity.domain.profile;

import com.techstore.identity.domain.user.SearchKey;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.List;
import java.util.regex.Pattern;

/** Nombre de un perfil, de hasta 60 caracteres y único sin distinguir tildes ni mayúsculas (FR-007). */
public record ProfileName(String value) {

    private static final int MAX = 60;
    private static final Pattern SPACES = Pattern.compile("[\\s\\p{Z}]+");

    public ProfileName {
        if (value == null || value.isBlank() || value.length() > MAX) {
            throw BusinessException.invalid(
                    List.of(new FieldError("name", "INVALID", "Escribe un nombre, hasta 60 caracteres.")));
        }
    }

    /** Sin espacios a los lados ni repetidos: dos nombres que se leen igual son el mismo. */
    public static ProfileName of(String raw) {
        return new ProfileName(
                raw == null ? null : SPACES.matcher(raw).replaceAll(" ").trim());
    }

    /** Con lo que se compara: «Jefe de tienda» y «jefe de tienda» son el mismo (CU-19-E10). */
    public String key() {
        return SearchKey.of(value);
    }
}
