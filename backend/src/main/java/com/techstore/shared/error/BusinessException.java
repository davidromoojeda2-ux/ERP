package com.techstore.shared.error;

import java.util.Objects;

/** Error de negocio con el {@code code} estable del contrato. No lleva datos de la persona. */
public final class BusinessException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final ErrorKind kind;
    private final String code;

    public BusinessException(ErrorKind kind, String code) {
        super(code);
        this.kind = Objects.requireNonNull(kind);
        this.code = Objects.requireNonNull(code);
    }

    public ErrorKind kind() {
        return kind;
    }

    public String code() {
        return code;
    }
}
