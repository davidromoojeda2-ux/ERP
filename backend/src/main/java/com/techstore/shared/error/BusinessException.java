package com.techstore.shared.error;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

/** Error de negocio con el {@code code} estable del contrato. No lleva datos de la persona. */
public final class BusinessException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    private final ErrorKind kind;
    private final String code;
    private final FieldError[] errors;
    private final String changedBy;
    private final Instant changedAt;
    private final Integer limit;

    public BusinessException(ErrorKind kind, String code) {
        this(kind, code, List.of(), null, null, null);
    }

    private BusinessException(
            ErrorKind kind, String code, List<FieldError> errors, String changedBy, Instant changedAt, Integer limit) {
        super(code);
        this.kind = Objects.requireNonNull(kind);
        this.code = Objects.requireNonNull(code);
        this.errors = errors.toArray(FieldError[]::new);
        this.changedBy = changedBy;
        this.changedAt = changedAt;
        this.limit = limit;
    }

    /** Datos mal escritos que solo se notan con la base, por ejemplo un permiso que no existe. */
    public static BusinessException invalid(List<FieldError> errors) {
        return new BusinessException(ErrorKind.INVALID, "VALIDATION_FAILED", errors, null, null, null);
    }

    /** Otra persona guardó antes: dice quién y cuándo (FR-030). */
    public static BusinessException changedByOther(String code, String changedBy, Instant changedAt) {
        return new BusinessException(ErrorKind.CONFLICT, code, List.of(), changedBy, changedAt, null);
    }

    /** Pasa el límite de quien lo intenta: dice cuál es el suyo (CU-19-E47). */
    public static BusinessException beyondLimit(String code, int limit) {
        return new BusinessException(ErrorKind.FORBIDDEN, code, List.of(), null, null, limit);
    }

    public ErrorKind kind() {
        return kind;
    }

    public String code() {
        return code;
    }

    public List<FieldError> errors() {
        return List.of(errors);
    }

    /** Quién lo cambió, o {@code null}. */
    public String changedBy() {
        return changedBy;
    }

    /** Cuándo lo cambió, o {@code null}. */
    public Instant changedAt() {
        return changedAt;
    }

    /** El límite de quien lo intentó, o {@code null}. */
    public Integer limit() {
        return limit;
    }
}
