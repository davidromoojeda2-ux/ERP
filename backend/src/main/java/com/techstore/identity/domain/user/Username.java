package com.techstore.identity.domain.user;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Con lo que la persona entra. En minúsculas, único aunque la cuenta esté de baja, y no cambia (FR-015).
 *
 * @param value de 3 a 30 letras sin tilde, números, puntos o guiones
 */
public record Username(String value) {

    private static final Pattern FORMAT = Pattern.compile("^[a-z0-9.-]{3,30}$");

    public Username {
        if (value == null || !FORMAT.matcher(value).matches()) {
            throw BusinessException.invalid(List.of(new FieldError(
                    "username", "INVALID_FORMAT", "De 3 a 30 letras sin tilde, números, puntos o guiones.")));
        }
    }

    /** «JRamos» y «jramos» son el mismo usuario (CU-19-E21). */
    public static Username of(String raw) {
        return new Username(raw == null ? null : raw.toLowerCase(Locale.ROOT));
    }
}
