package com.techstore.identity.infrastructure.web;

import java.io.IOException;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import org.yaml.snakeyaml.Yaml;
import tools.jackson.databind.JsonNode;

/**
 * Lo justo de OpenAPI 3.1 para revisar una respuesta contra {@code contracts/openapi}: que su código esté documentado y
 * que su cuerpo cumpla el esquema ({@code $ref}, {@code allOf}, {@code oneOf}, tipos con {@code null}, {@code enum},
 * {@code const}, {@code required}, {@code additionalProperties: false}, formatos {@code uuid} y {@code date-time},
 * largos, mínimos y máximos).
 */
final class OpenApiContract {

    private final Map<String, Object> root;

    private OpenApiContract(Map<String, Object> root) {
        this.root = root;
    }

    static OpenApiContract load(String file) throws IOException {
        try (Reader reader = Files.newBufferedReader(Path.of("../contracts/openapi", file), StandardCharsets.UTF_8)) {
            return new OpenApiContract(new Yaml().load(reader));
        }
    }

    /** Los incumplimientos de la respuesta; vacío si cumple. */
    List<String> check(String operationId, int status, String contentType, JsonNode body) {
        Map<String, Object> operation = operation(operationId);
        Map<String, Object> responses = map(operation.get("responses"));
        Object declared = responses.get(String.valueOf(status));
        if (declared == null) {
            return List.of(operationId + " no documenta " + status);
        }
        Map<String, Object> response = resolve(map(declared));
        Map<String, Object> content = map(response.get("content"));
        if (content == null) {
            return body == null || body.isMissingNode()
                    ? List.of()
                    : List.of(operationId + " " + status + " sin cuerpo");
        }
        String type = contentType == null ? "" : contentType.split(";")[0].trim();
        Map<String, Object> media = map(content.get(type));
        if (media == null) {
            return List.of(operationId + " " + status + " no documenta " + type);
        }
        List<String> errors = new ArrayList<>();
        validate(body, map(media.get("schema")), "$", errors);
        return errors;
    }

    private Map<String, Object> operation(String operationId) {
        for (Object item : map(root.get("paths")).values()) {
            for (Object candidate : map(item).values()) {
                if (candidate instanceof Map<?, ?> operation && operationId.equals(operation.get("operationId"))) {
                    return map(operation);
                }
            }
        }
        throw new IllegalArgumentException("No está en el contrato: " + operationId);
    }

    private void validate(JsonNode value, Map<String, Object> raw, String path, List<String> errors) {
        Map<String, Object> schema = resolve(raw);
        validateCombinations(value, schema, path, errors);
        validateFixedValues(value, schema, path, errors);
        List<String> types = typesOf(schema);
        if (types.isEmpty()) {
            return;
        }
        if (value.isNull()) {
            if (!types.contains("null")) {
                errors.add(path + ": no puede ser null");
            }
            return;
        }
        String actual = typeOf(value);
        boolean expected = types.stream()
                .anyMatch(type -> type.equals(actual) || "number".equals(type) && "integer".equals(actual));
        if (!expected) {
            errors.add(path + ": es " + actual + " y debía ser " + types);
            return;
        }
        validateContent(value, actual, schema, path, errors);
    }

    private void validateCombinations(JsonNode value, Map<String, Object> schema, String path, List<String> errors) {
        for (Object part : (Collection<?>) schema.getOrDefault("allOf", List.of())) {
            validate(value, map(part), path, errors);
        }
        Object options = schema.getOrDefault("oneOf", schema.get("anyOf"));
        if (options == null) {
            return;
        }
        boolean matched = ((Collection<?>) options).stream().anyMatch(option -> {
            List<String> attempt = new ArrayList<>();
            validate(value, map(option), path, attempt);
            return attempt.isEmpty();
        });
        if (!matched) {
            errors.add(path + ": no cumple ninguna opción");
        }
    }

    private static void validateFixedValues(
            JsonNode value, Map<String, Object> schema, String path, List<String> errors) {
        if (schema.containsKey("const") && !text(value).equals(String.valueOf(schema.get("const")))) {
            errors.add(path + ": debía ser " + schema.get("const"));
        }
        if (schema.containsKey("enum") && !matchesEnum(value, (Collection<?>) schema.get("enum"))) {
            errors.add(path + ": " + value + " no está en " + schema.get("enum"));
        }
    }

    private static List<String> typesOf(Map<String, Object> schema) {
        Object type = schema.get("type");
        if (type == null) {
            return List.of();
        }
        return type instanceof Collection<?> many
                ? many.stream().map(String::valueOf).toList()
                : List.of(String.valueOf(type));
    }

    private void validateContent(
            JsonNode value, String actual, Map<String, Object> schema, String path, List<String> errors) {
        switch (actual) {
            case "object" -> validateObject(value, schema, path, errors);
            case "array" -> {
                for (int i = 0; i < value.size(); i++) {
                    validate(value.get(i), map(schema.get("items")), path + "[" + i + "]", errors);
                }
            }
            case "string" -> validateString(value.asString(), schema, path, errors);
            default -> validateNumber(value, schema, path, errors);
        }
    }

    private void validateObject(JsonNode value, Map<String, Object> schema, String path, List<String> errors) {
        Map<String, Object> properties = map(schema.getOrDefault("properties", Map.of()));
        for (Object name : (Collection<?>) schema.getOrDefault("required", List.of())) {
            if (!value.has(String.valueOf(name))) {
                errors.add(path + ": falta " + name);
            }
        }
        for (Map.Entry<String, JsonNode> field : value.properties()) {
            Object property = properties.get(field.getKey());
            if (property != null) {
                validate(field.getValue(), map(property), path + "." + field.getKey(), errors);
            } else if (Boolean.FALSE.equals(schema.get("additionalProperties"))) {
                errors.add(path + ": sobra " + field.getKey());
            }
        }
    }

    private static void validateString(String value, Map<String, Object> schema, String path, List<String> errors) {
        if (schema.get("maxLength") instanceof Integer max && value.length() > max) {
            errors.add(path + ": más de " + max + " caracteres");
        }
        if (schema.get("minLength") instanceof Integer min && value.length() < min) {
            errors.add(path + ": menos de " + min + " caracteres");
        }
        if (schema.get("pattern") instanceof String pattern
                && !Pattern.compile(pattern).matcher(value).find()) {
            errors.add(path + ": no cumple " + pattern);
        }
        String format = String.valueOf(schema.get("format"));
        try {
            if ("uuid".equals(format)) {
                UUID.fromString(value);
            } else if ("date-time".equals(format)) {
                OffsetDateTime.parse(value);
            }
        } catch (IllegalArgumentException | DateTimeParseException wrong) {
            errors.add(path + ": no es " + format);
        }
    }

    private static void validateNumber(JsonNode value, Map<String, Object> schema, String path, List<String> errors) {
        if (schema.get("minimum") instanceof Number min && value.asDouble() < min.doubleValue()) {
            errors.add(path + ": menor que " + min);
        }
        if (schema.get("maximum") instanceof Number max && value.asDouble() > max.doubleValue()) {
            errors.add(path + ": mayor que " + max);
        }
    }

    private Map<String, Object> resolve(Map<String, Object> schema) {
        Map<String, Object> current = schema;
        while (current.get("$ref") instanceof String ref) {
            Object target = root;
            for (String part : ref.substring(2).split("/")) {
                target = map(target).get(part);
            }
            if (target == null) {
                throw new IllegalStateException("Referencia rota: " + ref);
            }
            current = map(target);
        }
        return current;
    }

    private static boolean matchesEnum(JsonNode value, Collection<?> options) {
        return options.stream()
                .anyMatch(
                        option -> option == null ? value.isNull() : text(value).equals(String.valueOf(option)));
    }

    private static String text(JsonNode value) {
        return value.isString() ? value.asString() : value.toString();
    }

    private static String typeOf(JsonNode value) {
        if (value.isObject()) {
            return "object";
        }
        if (value.isArray()) {
            return "array";
        }
        if (value.isString()) {
            return "string";
        }
        if (value.isBoolean()) {
            return "boolean";
        }
        return value.isIntegralNumber() ? "integer" : "number";
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object value) {
        return (Map<String, Object>) value;
    }
}
