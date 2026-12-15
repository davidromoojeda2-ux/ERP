package com.techstore.channels.security;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** Arma el error {@code Problem} del contrato. */
final class Problems {

    /** Solo los campos del contrato: sin detalle ni dirección, que repetirían lo que envió la persona. */
    record Problem(URI type, String title, int status, String code, String traceId) {}

    private static final URI TYPE = URI.create("about:blank");

    private Problems() {}

    static ResponseEntity<Object> of(HttpServletRequest request, HttpStatusCode status) {
        return of(request, status, defaultCode(status), HttpHeaders.EMPTY);
    }

    static ResponseEntity<Object> of(
            HttpServletRequest request, HttpStatusCode status, String code, HttpHeaders headers) {
        String traceId = (String) request.getAttribute(TraceIdFilter.TRACE_ID);
        return ResponseEntity.status(status)
                .headers(headers)
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(new Problem(TYPE, title(status, code), status.value(), code, traceId));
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
