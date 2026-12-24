package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.Dependency;
import com.tngtech.archunit.core.domain.JavaClasses;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;

/** Cada módulo depende solo de los niveles anteriores de docs/02 §2.1. */
class ModuleOrderTest {

    private static final List<List<String>> LEVELS = List.of(
            List.of("shared"),
            List.of("identity"),
            List.of("pricing", "customers", "payments", "licensing"),
            List.of("catalog", "pos"),
            List.of("inventory"),
            List.of("purchasing", "sales"),
            List.of("invoicing"),
            List.of("warranty"),
            List.of("service"),
            List.of("finance", "marketing"),
            List.of("compensation"),
            List.of("reports"),
            List.of("sync"),
            List.of("audit", "notifications"),
            List.of("channels"));

    static boolean isModule(String name) {
        return LEVELS.stream().anyMatch(level -> level.contains(name));
    }

    @Test
    void modulesOnlyDependOnPreviousLevels() {
        assertThat(violations(ArchitectureClasses.production(), ArchitectureClasses.ROOT))
                .isEmpty();
    }

    @Test
    void detectsWrongOrder() {
        assertThat(violations(ArchitectureClasses.fixture("order"), ArchitectureClasses.fixtureRoot("order")))
                .containsExactlyInAnyOrder(
                        "identity usa sales, que no es de un nivel anterior",
                        "pricing usa customers, que no es de un nivel anterior",
                        "unlisted no está en docs/02 §2.1");
    }

    private static TreeSet<String> violations(JavaClasses classes, String root) {
        Map<String, Integer> levels = new HashMap<>();
        for (int i = 0; i < LEVELS.size(); i++) {
            for (String module : LEVELS.get(i)) {
                levels.put(module, i);
            }
        }
        TreeSet<String> found = new TreeSet<>();
        classes.forEach(type -> CodeLocation.of(type, root).ifPresent(origin -> {
            if (!levels.containsKey(origin.module())) {
                found.add(origin.module() + " no está en docs/02 §2.1");
                return;
            }
            type.getDirectDependenciesFromSelf().stream()
                    .map(Dependency::getTargetClass)
                    .flatMap(target -> CodeLocation.of(target, root).stream())
                    .map(CodeLocation::module)
                    .filter(target -> !target.equals(origin.module()))
                    .filter(target -> levels.getOrDefault(target, Integer.MAX_VALUE) >= levels.get(origin.module()))
                    .forEach(target ->
                            found.add(origin.module() + " usa " + target + ", que no es de un nivel anterior"));
        }));
        return found;
    }
}
