package com.techstore.identity.application;

import com.techstore.identity.application.port.in.CreateUserUseCase.CreateUserCommand;
import com.techstore.identity.domain.user.PersonData;
import com.techstore.identity.domain.user.UserCreation;
import com.techstore.identity.domain.user.Username;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

/** Revisa todos los datos de una vez: la pantalla muestra cada error junto a su campo (FR-039). */
final class UserInput {

    private UserInput() {}

    static UserCreation creation(CreateUserCommand command) {
        List<FieldError> errors = new ArrayList<>();
        Username username = parse(() -> Username.of(command.username()), errors);
        PersonData data = parse(() -> PersonData.of(command.displayName(), command.email()), errors);
        if (!errors.isEmpty()) {
            throw BusinessException.invalid(errors);
        }
        return new UserCreation(username, data, UserAccountWriter.toDomain(command.assignment()));
    }

    static PersonData data(String displayName, String email) {
        return PersonData.of(displayName, email);
    }

    /** Motivo de hasta 300 caracteres, sin contar los espacios a los lados (FR-036). */
    static String reason(String reason) {
        String trimmed = reason == null ? "" : reason.trim();
        if (trimmed.isEmpty() || trimmed.length() > 300) {
            throw BusinessException.invalid(
                    List.of(new FieldError("reason", "REQUIRED", "Escribe el motivo, hasta 300 caracteres.")));
        }
        return trimmed;
    }

    private static <T> T parse(Supplier<T> parser, List<FieldError> errors) {
        try {
            return parser.get();
        } catch (BusinessException invalid) {
            if (invalid.kind() != ErrorKind.INVALID) {
                throw invalid;
            }
            errors.addAll(invalid.errors());
            return null;
        }
    }
}
