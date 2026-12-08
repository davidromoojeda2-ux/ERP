package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.domain.JavaMethod;
import java.util.TreeSet;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.prepost.PreAuthorize;

/** Todo método de un puerto de entrada declara su permiso recurso:acción (RNF-22, ADR-014). */
class PermissionDeclaredTest {

    private static final Pattern PERMISSION = Pattern.compile("'[a-z][a-z_]*(:[a-z][a-z_]*)+'");
    private static final Pattern PROFILE = Pattern.compile("hasRole|hasAnyRole|permitAll|ROLE_");

    @Test
    void everyInputPortDeclaresItsPermission() {
        assertThat(violations(ArchitectureClasses.production())).isEmpty();
    }

    @Test
    void detectsMissingPermission() {
        assertThat(violations(ArchitectureClasses.fixture("permission")))
                .containsExactlyInAnyOrder("BadPort.byProfile", "BadPort.open", "BadPort.undeclared");
    }

    private static TreeSet<String> violations(JavaClasses classes) {
        TreeSet<String> found = new TreeSet<>();
        for (JavaClass type : classes) {
            if (type.isInterface() && (type.getPackageName() + ".").contains(".application.port.in.")) {
                type.getMethods().stream()
                        .filter(method -> !declaresPermission(method))
                        .forEach(method -> found.add(type.getSimpleName() + "." + method.getName()));
            }
        }
        return found;
    }

    private static boolean declaresPermission(JavaMethod method) {
        return method.tryGetAnnotationOfType(PreAuthorize.class)
                .map(PreAuthorize::value)
                .filter(value -> PERMISSION.matcher(value).find())
                .filter(value -> !PROFILE.matcher(value).find())
                .isPresent();
    }
}
