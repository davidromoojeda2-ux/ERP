package com.techstore.channels.security;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.ServletRequestBindingException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Traduce los errores de los controladores al {@code Problem} del contrato. */
@RestControllerAdvice
class ProblemDetailHandler extends ResponseEntityExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(ProblemDetailHandler.class);

    @ExceptionHandler
    ResponseEntity<Object> business(BusinessException error, HttpServletRequest request) {
        return Problems.of(request, status(error.kind()), error);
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
    ResponseEntity<Object> invalid(ConstraintViolationException error, HttpServletRequest request) {
        return Problems.invalid(request, FieldErrors.of(error));
    }

    @ExceptionHandler
    ResponseEntity<Object> unexpected(Exception error, HttpServletRequest request) {
        SafeStackTrace.log(LOG, error);
        return Problems.of(request, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException error, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return Problems.invalid(servlet(request), FieldErrors.of(error.getBindingResult()));
    }

    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException error, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        return error.isForReturnValue()
                ? handleExceptionInternal(error, null, headers, status, request)
                : Problems.invalid(servlet(request), FieldErrors.of(error));
    }

    /** Sin la versión que vio la persona no se cambia nada (FR-030). */
    @Override
    protected ResponseEntity<Object> handleServletRequestBindingException(
            ServletRequestBindingException error, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (error instanceof MissingRequestHeaderException missing
                && HttpHeaders.IF_MATCH.equalsIgnoreCase(missing.getHeaderName())) {
            return Problems.of(
                    servlet(request), HttpStatus.PRECONDITION_REQUIRED, "IF_MATCH_REQUIRED", HttpHeaders.EMPTY);
        }
        return handleExceptionInternal(error, null, headers, status, request);
    }

    /** Errores de Spring MVC: ruta, método, formato o parámetros. */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception error, Object body, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (status.is5xxServerError()) {
            SafeStackTrace.log(LOG, error);
        }
        return Problems.of(servlet(request), status, Problems.defaultCode(status), headers);
    }

    private static HttpServletRequest servlet(WebRequest request) {
        return ((ServletWebRequest) request).getRequest();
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
