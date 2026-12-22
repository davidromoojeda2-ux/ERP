package com.techstore.identity.domain.user;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.ArrayList;
import java.util.List;

/**
 * Nombre y correo de una persona; se pueden corregir con motivo (FR-015, FR-016).
 *
 * @param email {@code null} si no tiene; se puede repetir entre personas (research R12)
 */
public record PersonData(String displayName, String email) {

    private static final int NAME_MAX = 80;
    private static final int EMAIL_MAX = 254;

    public PersonData {
        List<FieldError> errors = new ArrayList<>();
        if (displayName == null || displayName.isBlank() || displayName.length() > NAME_MAX) {
            errors.add(new FieldError("displayName", "INVALID", "Escribe su nombre y apellido, hasta 80 caracteres."));
        }
        if (email != null && (email.length() > EMAIL_MAX || !email.matches("^[^@\\s]+@[^@\\s]+$"))) {
            errors.add(new FieldError("email", "INVALID_FORMAT", "Revisa el correo."));
        }
        if (!errors.isEmpty()) {
            throw BusinessException.invalid(errors);
        }
    }

    /** Sin espacios a los lados; un correo vacío es no tener correo. */
    public static PersonData of(String displayName, String email) {
        String trimmedEmail = email == null || email.isBlank() ? null : email.trim();
        return new PersonData(displayName == null ? null : displayName.trim(), trimmedEmail);
    }
}
