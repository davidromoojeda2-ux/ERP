package com.techstore.identity.infrastructure.web;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/** Reglas de {@code listUsers} y de las listas de equipos del contrato: el servidor las revisa aunque la pantalla también lo haga (RNF-29). */
final class UserSearchParams {

    private static final Pattern NO_CONTROL = Pattern.compile("^[^\\x00-\\x1F\\x7F]*$");
    private static final int TEXT_MAX = 80;
    private static final int SIZE_MAX = 100;

    private UserSearchParams() {}

    static void check(String q, int page, int size) {
        List<FieldError> errors = new ArrayList<>(text(q));
        if (page < 0) {
            errors.add(new FieldError("page", "OUT_OF_RANGE", "Desde 0."));
        }
        if (size < 1 || size > SIZE_MAX) {
            errors.add(new FieldError("size", "OUT_OF_RANGE", "Entre 1 y 100."));
        }
        reject(errors);
    }

    static void checkText(String q) {
        reject(text(q));
    }

    private static List<FieldError> text(String q) {
        return q != null && (q.length() > TEXT_MAX || !NO_CONTROL.matcher(q).matches())
                ? List.of(new FieldError("q", "INVALID", "Hasta 80 caracteres."))
                : List.of();
    }

    private static void reject(List<FieldError> errors) {
        if (!errors.isEmpty()) {
            throw BusinessException.invalid(errors);
        }
    }
}
