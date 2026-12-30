package com.techstore.channels.security;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.ServletRequestBindingException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Traduce los errores de los controladores al {@code Problem} del contrato. */
@RestControllerAdvice
class ProblemDetailHandler extends ResponseEntityExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(ProblemDetailHandler.class);

    private final DeniedAttempts denied;

    ProblemDetailHandler(DeniedAttempts denied) {
        this.denied = denied;
    }

    @ExceptionHandler
    ResponseEntity<Object> business(BusinessException error, HttpServletRequest request) {
        if (error.kind() == ErrorKind.FORBIDDEN) {
            denied.record(request, error, error.code());
        }
        return Problems.of(request, status(error.kind()), error);
    }

    @ExceptionHandler
    ResponseEntity<Object> denied(AccessDeniedException error, HttpServletRequest request) {
        denied.record(request, error, Problems.defaultCode(HttpStatus.FORBIDDEN));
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

    /** Un valor de otro tipo es un error de su campo; si el cuerpo no se entiende, no hay campo que señalar (RNF-29). */
    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException error, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<FieldError> errors = FieldErrors.of(error);
        return errors.isEmpty()
                ? handleExceptionInternal(error, null, headers, status, request)
                : Problems.invalid(servlet(request), errors);
    }

    /** Una dirección con un código mal formado no nombra nada; en lo demás, es un error de ese dato. */
    @Override
    protected ResponseEntity<Object> handleTypeMismatch(
            TypeMismatchException error, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        if (!(error instanceof MethodArgumentTypeMismatchException argument)) {
            return handleExceptionInternal(error, null, headers, status, request);
        }
        return argument.getParameter().hasParameterAnnotation(PathVariable.class)
                ? Problems.of(servlet(request), HttpStatus.NOT_FOUND)
                : Problems.invalid(servlet(request), FieldErrors.of(argument));
    }

    @Override
    protected ResponseEntity<Object> handleMissingServletRequestParameter(
            MissingServletRequestParameterException error,
            HttpHeaders headers,
            HttpStatusCode status,
            WebRequest request) {
        return Problems.invalid(
                servlet(request), List.of(new FieldError(error.getParameterName(), "REQUIRED", "Completa este dato.")));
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
            case UNAUTHENTICATED -> HttpStatus.UNAUTHORIZED;
            case FORBIDDEN -> HttpStatus.FORBIDDEN;
            case NOT_FOUND -> HttpStatus.NOT_FOUND;
            case CONFLICT -> HttpStatus.CONFLICT;
            case INVALID -> HttpStatus.UNPROCESSABLE_CONTENT;
            case TOO_MANY -> HttpStatus.TOO_MANY_REQUESTS;
            case UNAVAILABLE -> HttpStatus.SERVICE_UNAVAILABLE;
        };
    }
}
