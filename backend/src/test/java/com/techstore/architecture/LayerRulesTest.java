package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.Dependency;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import java.util.Optional;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;

/** Quién puede usar a quién dentro de un módulo (docs/02 §2.2). */
class LayerRulesTest {

    @Test
    void layersOnlyUseWhatTheyMay() {
        assertThat(violations(ArchitectureClasses.production(), ArchitectureClasses.ROOT))
                .isEmpty();
    }

    @Test
    void detectsEachForbiddenDependency() {
        assertThat(violations(ArchitectureClasses.fixture("layers"), ArchitectureClasses.fixtureRoot("layers")))
                .containsExactlyInAnyOrder(
                        "ApiUsesDomain -> Pure",
                        "DomainUsesSpring -> StringUtils",
                        "DomainUsesOtherModule -> OtherApi",
                        "ServiceUsesHttp -> RestClient",
                        "ServiceUsesJpa -> EntityManager",
                        "ServiceUsesPersistence -> Repository",
                        "SharedUsesSpring -> StringUtils",
                        "ListenerUsesPersistence -> Repository",
                        "JobUsesOutPort -> OutPort",
                        "ControllerUsesPersistence -> Repository",
                        "ControllerUsesService -> GoodService");
    }

    private static TreeSet<String> violations(JavaClasses classes, String root) {
        TreeSet<String> found = new TreeSet<>();
        for (JavaClass type : classes) {
            Optional<CodeLocation> origin = CodeLocation.of(type, root);
            if (origin.isEmpty() || type.getSimpleName().equals("package-info")) {
                continue;
            }
            type.getDirectDependenciesFromSelf().stream()
                    .map(Dependency::getTargetClass)
                    .map(JavaClass::getBaseComponentType)
                    .filter(target -> !target.isPrimitive())
                    .filter(target -> !allowed(origin.get(), target, CodeLocation.of(target, root)))
                    .forEach(target -> found.add(type.getSimpleName() + " -> " + target.getSimpleName()));
        }
        return found;
    }

    private static boolean allowed(CodeLocation origin, JavaClass target, Optional<CodeLocation> ours) {
        if (origin.module().equals("shared")) {
            return ours.map(t -> t.module().equals("shared")).orElseGet(() -> isPlainJava(target));
        }
        return switch (origin.layer()) {
            case "domain", "api" ->
                ours.map(t -> t.module().equals("shared") || sameLayer(origin, t))
                        .orElseGet(() -> isPlainJava(target));
            case "application" ->
                ours.map(t -> applicationMayUse(origin, t)).orElseGet(() -> applicationMayUse(target.getName()));
            case "infrastructure" ->
                ours.map(t -> infrastructureMayUse(origin, t)).orElse(true);
            default -> true;
        };
    }

    private static boolean sameLayer(CodeLocation origin, CodeLocation target) {
        return target.module().equals(origin.module()) && target.in(origin.layer());
    }

    private static boolean isPlainJava(JavaClass target) {
        String name = target.getName();
        boolean java = name.startsWith("java.") && !name.startsWith("java.sql.") && !name.startsWith("java.net.http.");
        return java || name.startsWith("org.jspecify.");
    }

    private static boolean applicationMayUse(CodeLocation origin, CodeLocation target) {
        if (target.module().equals("shared") || target.in("api")) {
            return true;
        }
        return target.module().equals(origin.module()) && !target.in("infrastructure");
    }

    /** Spring en application: solo lo que acepta ADR-001. */
    private static boolean applicationMayUse(String name) {
        if (name.startsWith("org.springframework.")) {
            return name.equals("org.springframework.stereotype.Service")
                    || name.equals("org.springframework.context.ApplicationEventPublisher")
                    || name.startsWith("org.springframework.transaction.annotation.")
                    || name.equals("org.springframework.security.access.prepost.PreAuthorize");
        }
        if (name.startsWith("jakarta.")) {
            return name.startsWith("jakarta.validation.");
        }
        return !name.startsWith("org.hibernate.")
                && !name.startsWith("java.sql.")
                && !name.startsWith("java.net.http.")
                && !name.startsWith("contract.");
    }

    private static boolean infrastructureMayUse(CodeLocation origin, CodeLocation target) {
        if (!target.module().equals(origin.module())) {
            return true; // Los límites entre módulos los revisa ModularityTest
        }
        boolean entry = origin.restIn("web", "event", "scheduling", "startup");
        if (target.in("application")) {
            return target.restIn(entry ? "port.in" : "port");
        }
        return !(entry && target.in("infrastructure") && target.restIn("persistence"));
    }
}
