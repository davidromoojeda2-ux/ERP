package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.shared.web.Calls;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.domain.JavaMethod;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;
import org.springframework.asm.Type;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Cada operación indica en {@link Calls} el primer puerto de entrada que llama: con otro, el servidor revisaría un
 * permiso distinto antes de leer la solicitud (docs/02 §3.2).
 */
class PermissionFirstArchTest {

    @Test
    void everyOperationNamesTheFirstPortItCalls() {
        JavaClasses production = ArchitectureClasses.production();

        assertThat(production.stream().flatMap(type -> operations(type).stream()))
                .isNotEmpty();
        assertThat(violations(production, ArchitectureClasses.ROOT)).isEmpty();
    }

    @Test
    void detectsEachViolation() {
        assertThat(violations(ArchitectureClasses.fixture("calls"), ArchitectureClasses.fixtureRoot("calls")))
                .containsExactlyInAnyOrder(
                        "SampleOperations.withoutCalls",
                        "SampleOperations.namesTheSecond",
                        "SampleOperations.namesTheOuterOfTwo",
                        "SampleOperations.hidesTheFirstInAnotherClass",
                        "SampleOperations.hidesTheFirstInItsParent",
                        "SampleOperations.namesAnotherMethod",
                        "SampleOperations.callsNothing");
    }

    private static TreeSet<String> violations(JavaClasses classes, String root) {
        TreeSet<String> found = new TreeSet<>();
        for (JavaClass type : classes) {
            operations(type).stream()
                    .filter(operation -> !namesItsFirstPort(operation, root))
                    .forEach(operation -> found.add(type.getSimpleName() + "." + operation.getName()));
        }
        return found;
    }

    /** En cualquier paquete, para que un controlador fuera de {@code web} tampoco se escape. */
    private static List<JavaMethod> operations(JavaClass type) {
        return type.isAssignableTo(ErrorController.class)
                ? List.of()
                : type.getMethods().stream()
                        .filter(method -> AnnotatedElementUtils.hasAnnotation(method.reflect(), RequestMapping.class))
                        .toList();
    }

    private static boolean namesItsFirstPort(JavaMethod operation, String root) {
        Calls calls = operation.reflect().getAnnotation(Calls.class);
        return calls != null
                && firstPort(MethodCalls.Call.to(operation.reflect()), root, new HashSet<>())
                        .filter(call -> call.owner().equals(Type.getInternalName(calls.value())))
                        .filter(call ->
                                calls.method().isEmpty() || calls.method().equals(call.name()))
                        .isPresent();
    }

    /** Sigue también los métodos auxiliares, propios o de otra clase de la infraestructura. */
    private static Optional<MethodCalls.Call> firstPort(
            MethodCalls.Call method, String root, Set<MethodCalls.Call> seen) {
        if (!seen.add(method)) {
            return Optional.empty();
        }
        for (MethodCalls.Call call : MethodCalls.inOrder(method)) {
            Optional<MethodCalls.Call> found = isPort(call, root)
                    ? Optional.of(call)
                    : isInfrastructure(call, root) ? firstPort(call, root, seen) : Optional.empty();
            if (found.isPresent()) {
                return found;
            }
        }
        return Optional.empty();
    }

    private static boolean isPort(MethodCalls.Call call, String root) {
        return call.onInterface() && in(call, root, "/application/port/in/");
    }

    private static boolean isInfrastructure(MethodCalls.Call call, String root) {
        return in(call, root, "/infrastructure/") || in(call, root, "/channels/");
    }

    private static boolean in(MethodCalls.Call call, String root, String layer) {
        String prefix = root.replace('.', '/') + "/";
        return call.owner().startsWith(prefix)
                && call.owner().substring(prefix.length() - 1).contains(layer);
    }
}
