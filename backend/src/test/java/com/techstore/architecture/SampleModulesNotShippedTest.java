package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.fixtures.SampleModules;
import com.tngtech.archunit.core.domain.JavaClass;
import org.junit.jupiter.api.Test;

/** Los módulos de ejemplo no llegan al servidor publicado (research R4). */
class SampleModulesNotShippedTest {

    @Test
    void samplesAreOnlyForTests() {
        assertThat(ArchitectureClasses.production())
                .extracting(JavaClass::getPackageName)
                .noneMatch(name -> name.contains(".fixtures"));
        assertThat(SampleModules.class.getProtectionDomain().getCodeSource().getLocation())
                .as("compilado con las pruebas")
                .asString()
                .contains("/test-classes/");
    }
}
