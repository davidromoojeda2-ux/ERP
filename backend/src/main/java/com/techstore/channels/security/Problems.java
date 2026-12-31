package com.techstore.channels.security;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** Arma el error {@code Problem} del contrato. */
final class Problems {

    /** Los códigos que dicen algo más que su estado. */
    private static final Map<String, String> TITLES = Map.ofEntries(
            Map.entry("NO_ACCESS", "No tienes acceso al ERP"),
            Map.entry("SESSION_EXPIRED", "Tu sesión venció"),
            Map.entry("CSRF_INVALID", "No se pudo validar la solicitud"),
            Map.entry("VALIDATION_FAILED", "Revisa los datos"),
            Map.entry("IDENTITY_PROVIDER_UNAVAILABLE", "El servicio de ingreso no responde"),
            Map.entry("DEVICE_REMOVED", "Este equipo ya no tiene acceso"),
            Map.entry("DEVICE_CODE_INVALID", "El código no sirve"),
            Map.entry("DEVICE_CODE_WAIT", "Espera para volver a intentar"),
            Map.entry("ACCOUNT_LOCKED", "Cuenta bloqueada por un rato"),
            Map.entry("CODE_CHECK_WAIT", "Espera para volver a intentar"));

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
                retryAfter(error),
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

    /** En segundos completos: antes de esa hora volvería a fallar. */
    private static HttpHeaders retryAfter(BusinessException error) {
        if (error.waitFor() == null) {
            return HttpHeaders.EMPTY;
        }
        HttpHeaders headers = new HttpHeaders();
        long seconds = error.waitFor().plusSeconds(1).minusNanos(1).toSeconds();
        headers.set(HttpHeaders.RETRY_AFTER, String.valueOf(seconds));
        return headers;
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
        String title = TITLES.get(code);
        return title == null ? title(status) : title;
    }

    private static String title(HttpStatusCode status) {
        return switch (status.value()) {
            case 401 -> "Debes ingresar";
            case 403 -> "No tienes permiso";
            case 404 -> "No se encontró";
            case 500 -> "Ocurrió un error inesperado";
            default -> "No se pudo procesar la solicitud";
        };
    }
}
