package com.techstore.channels.security;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** Arma el error {@code Problem} del contrato. */
final class Problems {

    /** Solo los campos del contrato: sin detalle ni dirección, que repetirían lo que envió la persona. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Problem(
            URI type,
            String title,
            int status,
            String code,
            String traceId,
            List<FieldError> errors,
            String changedBy,
            Instant changedAt,
            Integer limit) {}

    private static final URI TYPE = URI.create("about:blank");

    private Problems() {}

    static ResponseEntity<Object> of(HttpServletRequest request, HttpStatusCode status) {
        return of(request, status, defaultCode(status), HttpHeaders.EMPTY);
    }

    static ResponseEntity<Object> of(
            HttpServletRequest request, HttpStatusCode status, String code, HttpHeaders headers) {
        return answer(
                headers,
                new Problem(TYPE, title(status, code), status.value(), code, traceId(request), null, null, null, null));
    }

    /** Datos mal escritos, con el error de cada campo (RNF-29). */
    static ResponseEntity<Object> invalid(HttpServletRequest request, List<FieldError> errors) {
        return of(request, HttpStatus.UNPROCESSABLE_CONTENT, BusinessException.invalid(errors));
    }

    static ResponseEntity<Object> of(HttpServletRequest request, HttpStatusCode status, BusinessException error) {
        return answer(
                HttpHeaders.EMPTY,
                new Problem(
                        TYPE,
                        title(status, error.code()),
                        status.value(),
                        error.code(),
                        traceId(request),
                        error.errors().isEmpty() ? null : error.errors(),
                        error.changedBy(),
                        error.changedAt(),
                        error.limit()));
    }

    private static ResponseEntity<Object> answer(HttpHeaders headers, Problem problem) {
        return ResponseEntity.status(problem.status())
                .headers(headers)
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(problem);
    }

    private static String traceId(HttpServletRequest request) {
        return (String) request.getAttribute(TraceIdFilter.TRACE_ID);
    }

    static String defaultCode(HttpStatusCode status) {
        return switch (status.value()) {
            case 401 -> "UNAUTHENTICATED";
            case 500 -> "INTERNAL_ERROR";
            default -> HttpStatus.valueOf(status.value()).name();
        };
    }

    private static String title(HttpStatusCode status, String code) {
        return switch (code) {
            case "NO_ACCESS" -> "No tienes acceso al ERP";
            case "SESSION_EXPIRED" -> "Tu sesión venció";
            case "CSRF_INVALID" -> "No se pudo validar la solicitud";
            case "VALIDATION_FAILED" -> "Revisa los datos";
            case "IDENTITY_PROVIDER_UNAVAILABLE" -> "El servicio de ingreso no responde";
            default ->
                switch (status.value()) {
                    case 401 -> "Debes ingresar";
                    case 403 -> "No tienes permiso";
                    case 404 -> "No se encontró";
                    case 500 -> "Ocurrió un error inesperado";
                    default -> "No se pudo procesar la solicitud";
                };
        };
    }
}
