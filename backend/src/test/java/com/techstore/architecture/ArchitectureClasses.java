package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;

/** Código real y clases de ejemplo que incumplen cada regla. */
final class ArchitectureClasses {

    static final String ROOT = "com.techstore";

    private ArchitectureClasses() {}

    static JavaClasses production() {
        JavaClasses classes = new ClassFileImporter()
                .withImportOption(new ImportOption.DoNotIncludeTests())
                .importPackages(ROOT);
        assertThat(classes).isNotEmpty();
        return classes;
    }

    static String fixtureRoot(String rule) {
        return ArchitectureClasses.class.getPackageName() + ".fixtures." + rule;
    }

    static JavaClasses fixture(String rule) {
        JavaClasses classes = new ClassFileImporter().importPackages(fixtureRoot(rule));
        assertThat(classes).isNotEmpty();
        return classes;
    }
}
