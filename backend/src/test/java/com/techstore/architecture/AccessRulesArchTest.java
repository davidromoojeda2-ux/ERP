package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.InitialProfile;
import com.tngtech.archunit.core.domain.Dependency;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/** Nadie pregunta por el perfil de una persona ni se salta los permisos (SC-003, ADR-014). */
class AccessRulesArchTest {

    private static final Path MAIN = Path.of("src/main/java/com/techstore");

    /** Reparte los permisos de fábrica: es el único que necesita saber cuál perfil es cuál. */
    private static final Set<String> CATALOG_SYNC =
            Set.of("SyncPermissionCatalog", "PermissionCatalogStore", "JdbcPermissionCatalogStore");

    private static final Pattern PROFILE_CODE = Pattern.compile("[\"'](?:"
            + Arrays.stream(InitialProfile.values()).map(Enum::name).collect(Collectors.joining("|")) + ")[\"']");

    @Test
    void nobodyAsksForAProfile() throws IOException {
        assertThat(profileUses(ArchitectureClasses.production(), ArchitectureClasses.ROOT))
                .isEmpty();
        try (Stream<Path> files = Files.walk(MAIN)) {
            List<Path> withCodes = files.filter(Files::isRegularFile)
                    .filter(file -> !file.startsWith(MAIN.resolve("identity/domain")))
                    .filter(AccessRulesArchTest::namesAProfile)
                    .toList();
            assertThat(withCodes).isEmpty();
        }
    }

    @Test
    void onlyTheSystemUsesItsPorts() {
        assertThat(systemPortUses(ArchitectureClasses.production(), ArchitectureClasses.ROOT))
                .isEmpty();
    }

    @Test
    void auditOnlyUsesThePublicPartOfIdentity() {
        assertThat(ArchitectureClasses.production().stream()
                        .filter(type -> inModule(type, "audit"))
                        .flatMap(type -> targets(type, ArchitectureClasses.ROOT))
                        .filter(target -> target.module().equals("identity"))
                        .map(CodeLocation::layer))
                .containsOnly("api");
    }

    @Test
    void detectsEachViolation() {
        JavaClasses samples = ArchitectureClasses.fixture("access");
        String root = ArchitectureClasses.fixtureRoot("access");

        assertThat(profileUses(samples, root)).containsExactly("RuleByProfile", "RuleInConfig");
        assertThat(systemPortUses(samples, root)).containsExactly("ControllerUsesSystemPort", "UseCaseCallsSystemPort");
        assertThat(PROFILE_CODE.matcher("if (code.equals(\"ADMIN\"))").find()).isTrue();
        assertThat(PROFILE_CODE.matcher("where code = 'GERENTE'").find()).isTrue();
        assertThat(PROFILE_CODE.matcher("\"ADMINISTRADOR\"").find()).isFalse();
    }

    private static TreeSet<String> profileUses(JavaClasses classes, String root) {
        TreeSet<String> found = new TreeSet<>();
        for (JavaClass type : classes) {
            boolean uses = type.getDirectDependenciesFromSelf().stream()
                    .map(Dependency::getTargetClass)
                    .anyMatch(target -> target.isEquivalentTo(InitialProfile.class));
            if (uses && !declaresPermissions(type, root) && !CATALOG_SYNC.contains(type.getSimpleName())) {
                found.add(type.getSimpleName());
            }
        }
        return found;
    }

    /** En {@code api}, o en {@code infrastructure/config} si la clase declara un módulo (docs/02 §2.2). */
    private static boolean declaresPermissions(JavaClass type, String root) {
        return CodeLocation.of(type, root)
                .filter(location -> location.in("api")
                        || (location.in("infrastructure") && location.restIn("config") && declaresAModule(type)))
                .isPresent();
    }

    private static boolean declaresAModule(JavaClass type) {
        return type.getMethods().stream()
                .anyMatch(method -> method.getRawReturnType().isEquivalentTo(AppModuleDefinition.class));
    }

    /** Los llaman listeners, trabajos y el arranque. En la aplicación solo los nombra quien los cumple. */
    private static TreeSet<String> systemPortUses(JavaClasses classes, String root) {
        TreeSet<String> found = new TreeSet<>();
        for (JavaClass type : classes) {
            Optional<CodeLocation> origin = CodeLocation.of(type, root);
            boolean allowed = origin.isEmpty()
                    || origin.get().restIn("port.in.system")
                    || type.getAllRawInterfaces().stream().anyMatch(port -> isSystemPort(port, root))
                    || origin.get().restIn("event", "scheduling", "startup");
            if (!allowed
                    && type.getDirectDependenciesFromSelf().stream()
                            .anyMatch(use -> isSystemPort(use.getTargetClass(), root))) {
                found.add(type.getSimpleName());
            }
        }
        return found;
    }

    private static boolean isSystemPort(JavaClass type, String root) {
        return CodeLocation.of(type, root)
                .filter(location -> location.in("application") && location.restIn("port.in.system"))
                .isPresent();
    }

    private static Stream<CodeLocation> targets(JavaClass type, String root) {
        return type.getDirectDependenciesFromSelf().stream()
                .map(Dependency::getTargetClass)
                .flatMap(target -> CodeLocation.of(target, root).stream());
    }

    private static boolean inModule(JavaClass type, String module) {
        return CodeLocation.of(type, ArchitectureClasses.ROOT)
                .filter(location -> location.module().equals(module))
                .isPresent();
    }

    private static boolean namesAProfile(Path file) {
        try {
            return PROFILE_CODE.matcher(Files.readString(file)).find();
        } catch (IOException e) {
            throw new java.io.UncheckedIOException(e);
        }
    }
}
