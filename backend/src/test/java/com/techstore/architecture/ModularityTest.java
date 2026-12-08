package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.TechstoreApplication;
import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

/** Cada módulo usa solo la API pública de otro, y no hay ciclos (docs/02 §2.1). */
class ModularityTest {

    @Test
    void modulesRespectTheirLimits() {
        ApplicationModules modules = ApplicationModules.of(TechstoreApplication.class);

        assertThat(modules.getModuleByName("channels")).isPresent();
        modules.verify();
    }

    @Test
    void detectsCycles() {
        ApplicationModules modules = ApplicationModules.of(ArchitectureClasses.fixtureRoot("cycle"), location -> true);

        assertThat(modules.detectViolations().getMessages()).anyMatch(message -> message.contains("Cycle detected"));
    }
}
