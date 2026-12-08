package com.techstore.channels.security;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Traduce los errores de los controladores al {@code Problem} del contrato. */
@RestControllerAdvice
class ProblemDetailHandler extends ResponseEntityExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(ProblemDetailHandler.class);

    @ExceptionHandler
    ResponseEntity<Object> business(BusinessException error, HttpServletRequest request) {
        return Problems.of(request, status(error.kind()), error.code(), HttpHeaders.EMPTY);
    }

    @ExceptionHandler
    ResponseEntity<Object> denied(AccessDeniedException error, HttpServletRequest request) {
        return Problems.of(request, HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler
    ResponseEntity<Object> unauthenticated(AuthenticationException error, HttpServletRequest request) {
        return Problems.of(request, HttpStatus.UNAUTHORIZED);
    }

    @ExceptionHandler
    ResponseEntity<Object> unexpected(Exception error, HttpServletRequest request) {
        SafeStackTrace.log(LOG, error);
        return Problems.of(request, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    /** Errores de Spring MVC: ruta, método, formato o parámetros. */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception error, Object body, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (status.is5xxServerError()) {
            SafeStackTrace.log(LOG, error);
        }
        HttpServletRequest servletRequest = ((ServletWebRequest) request).getRequest();
        return Problems.of(servletRequest, status, Problems.defaultCode(status), headers);
    }

    private static HttpStatus status(ErrorKind kind) {
        return switch (kind) {
            case FORBIDDEN -> HttpStatus.FORBIDDEN;
            case NOT_FOUND -> HttpStatus.NOT_FOUND;
            case CONFLICT -> HttpStatus.CONFLICT;
            case INVALID -> HttpStatus.UNPROCESSABLE_CONTENT;
        };
    }
}
