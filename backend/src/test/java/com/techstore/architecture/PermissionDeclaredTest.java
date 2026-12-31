package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.catalog.infrastructure.config.CatalogModule;
import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.api.PermissionDefinition;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.domain.JavaMethod;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.prepost.PreAuthorize;

/**
 * Todo método de un puerto de entrada declara un permiso recurso:acción que existe en el catálogo (RNF-22, ADR-014,
 * SC-003). Los de {@code port.in.system} no tienen una persona detrás: {@link AccessRulesArchTest} revisa quién los usa.
 */
class PermissionDeclaredTest {

    private static final Pattern PERMISSION = Pattern.compile("'([a-z][a-z_]*(?::[a-z][a-z_]*)+)'");
    private static final Pattern PROFILE = Pattern.compile("hasRole|hasAnyRole|permitAll|ROLE_");

    /** Los que no se dan en un perfil: los de todo usuario activo y el del equipo que se registra. */
    private static final Set<String> BASE = Set.of(
            IdentityPermissions.SELF_VIEW,
            IdentityPermissions.SELF_EDIT,
            IdentityPermissions.SESSION_CLOSE,
            IdentityPermissions.DEVICE_ENROLL);

    /** Cada módulo nuevo agrega aquí los suyos. */
    private static final List<AppModuleDefinition> MODULES = Stream.concat(
                    IdentityPermissions.modules().stream(), Stream.of(CatalogModule.definition()))
            .toList();

    @Test
    void everyInputPortDeclaresItsPermission() {
        Set<String> known = Stream.concat(
                        BASE.stream(),
                        MODULES.stream()
                                .flatMap(module -> module.permissions().stream())
                                .map(PermissionDefinition::code))
                .collect(Collectors.toSet());

        assertThat(violations(ArchitectureClasses.production(), known)).isEmpty();
    }

    @Test
    void detectsMissingPermission() {
        assertThat(violations(ArchitectureClasses.fixture("permission"), Set.of("commission:read:self", "sale:create")))
                .containsExactlyInAnyOrder(
                        "BadPort.byProfile", "BadPort.open", "BadPort.undeclared", "BadPort.notInTheCatalog");
    }

    private static TreeSet<String> violations(JavaClasses classes, Set<String> known) {
        TreeSet<String> found = new TreeSet<>();
        for (JavaClass type : classes) {
            String location = type.getPackageName() + ".";
            if (type.isInterface()
                    && location.contains(".application.port.in.")
                    && !location.contains(".application.port.in.system.")) {
                type.getMethods().stream()
                        .filter(method -> !declaresPermission(method, known))
                        .forEach(method -> found.add(type.getSimpleName() + "." + method.getName()));
            }
        }
        return found;
    }

    private static boolean declaresPermission(JavaMethod method, Set<String> known) {
        return method.tryGetAnnotationOfType(PreAuthorize.class)
                .map(PreAuthorize::value)
                .filter(value -> !PROFILE.matcher(value).find())
                .filter(value -> {
                    List<String> codes = permissionsIn(value);
                    return !codes.isEmpty() && known.containsAll(codes);
                })
                .isPresent();
    }

    private static List<String> permissionsIn(String expression) {
        return PERMISSION
                .matcher(expression)
                .results()
                .map((MatchResult result) -> result.group(1))
                .toList();
    }
}
