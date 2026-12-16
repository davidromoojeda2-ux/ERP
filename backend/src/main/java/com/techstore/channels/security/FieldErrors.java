package com.techstore.channels.security;

import com.techstore.shared.error.FieldError;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.ElementKind;
import jakarta.validation.Path;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Stream;
import java.util.stream.StreamSupport;
import org.springframework.validation.Errors;
import org.springframework.validation.method.MethodValidationResult;
import org.springframework.validation.method.ParameterErrors;
import org.springframework.validation.method.ParameterValidationResult;

/** Convierte los errores de Bean Validation en los {@code errors[]} del contrato (RNF-29). */
final class FieldErrors {

    private static final String REQUIRED = "REQUIRED";

    private record Found(String field, ConstraintViolation<?> violation) {}

    private FieldErrors() {}

    /** Del cuerpo de la solicitud. */
    static List<FieldError> of(Errors errors) {
        return toList(fromBody(errors));
    }

    /** De los parámetros y cabeceras, cuando los revisa Spring MVC. */
    static List<FieldError> of(MethodValidationResult result) {
        return toList(result.getParameterValidationResults().stream().flatMap(FieldErrors::fromParameter));
    }

    /** De los parámetros de un controlador con {@code @Validated}, como los que genera el contrato. */
    static List<FieldError> of(ConstraintViolationException error) {
        return toList(error.getConstraintViolations().stream().map(v -> new Found(field(v.getPropertyPath()), v)));
    }

    private static Stream<Found> fromBody(Errors errors) {
        return errors.getFieldErrors().stream()
                .map(error -> new Found(error.getField(), error.unwrap(ConstraintViolation.class)));
    }

    private static Stream<Found> fromParameter(ParameterValidationResult result) {
        if (result instanceof ParameterErrors body) {
            return fromBody(body);
        }
        String name = result.getMethodParameter().getParameterName();
        return result.getResolvableErrors().stream()
                .map(error -> new Found(name, result.unwrap(error, ConstraintViolation.class)));
    }

    /** {@code metodo.parametro} o {@code metodo.cuerpo.campo}: solo interesa lo último. */
    private static String field(Path path) {
        List<Path.Node> nodes = StreamSupport.stream(path.spliterator(), false).toList();
        List<String> properties = nodes.stream()
                .filter(node -> node.getKind() == ElementKind.PROPERTY)
                .map(Path.Node::toString)
                .toList();
        return properties.isEmpty() ? nodes.getLast().getName() : String.join(".", properties);
    }

    /** Uno por campo, en orden; si falta el dato, sobra decir que además está mal escrito. */
    private static List<FieldError> toList(Stream<Found> found) {
        Map<String, FieldError> first = new TreeMap<>();
        found.map(FieldErrors::translate)
                .sorted(Comparator.comparing((FieldError error) -> !REQUIRED.equals(error.code()))
                        .thenComparing(FieldError::code))
                .forEach(error -> first.putIfAbsent(error.field(), error));
        return List.copyOf(first.values());
    }

    private static FieldError translate(Found found) {
        // El elemento de una lista sin orden no tiene posición que mostrar
        String field = found.field().replace("[]", "").replaceAll("\\.?<[^>]*>", "");
        Object value = found.violation().getInvalidValue();
        if (isMissing(value)) {
            return new FieldError(field, REQUIRED, "Completa este dato.");
        }
        Map<String, Object> rule = found.violation().getConstraintDescriptor().getAttributes();
        String name = found.violation()
                .getConstraintDescriptor()
                .getAnnotation()
                .annotationType()
                .getSimpleName();
        return switch (name) {
            case "Min" -> new FieldError(field, "OUT_OF_RANGE", "Como mínimo " + rule.get("value") + ".");
            case "Max" -> new FieldError(field, "OUT_OF_RANGE", "Como máximo " + rule.get("value") + ".");
            case "Size" -> size(field, value, (int) rule.get("min"), (int) rule.get("max"));
            default -> new FieldError(field, "INVALID_FORMAT", "Revisa cómo está escrito.");
        };
    }

    private static boolean isMissing(Object value) {
        return value == null
                || value instanceof CharSequence text && text.toString().isBlank()
                || value instanceof Collection<?> list && list.isEmpty();
    }

    private static FieldError size(String field, Object value, int min, int max) {
        boolean text = value instanceof CharSequence;
        int length = text ? ((CharSequence) value).length() : value instanceof Collection<?> list ? list.size() : 0;
        String unit = text ? " caracteres." : " elementos.";
        return length > max
                ? new FieldError(field, "TOO_LONG", "Como máximo " + max + unit)
                : new FieldError(field, "TOO_SHORT", "Como mínimo " + min + unit);
    }
}
