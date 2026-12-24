package com.techstore.licensing.infrastructure.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

import com.techstore.identity.api.ContractedPackages;
import com.techstore.identity.api.PackageCode;
import java.util.Arrays;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

/** Cómo se leen los paquetes de la instalación (RF-LIC-02). */
class ConfiguredPackagesTest {

    @ParameterizedTest
    @ValueSource(strings = {"", "  ", ",", "BASIC"})
    void RFLIC01_E6_withoutPackagesOnlyTheBasicOneIsContracted(String value) {
        assertContracted(value, PackageCode.BASIC);
    }

    @ParameterizedTest
    @ValueSource(strings = {"PURCHASING,REPORTS", " PURCHASING , REPORTS ", "REPORTS,PURCHASING,REPORTS,"})
    void RFLIC01_E7_onlyTheListedOnesAreContracted(String value) {
        assertContracted(value, PackageCode.BASIC, PackageCode.PURCHASING, PackageCode.REPORTS);
    }

    @Test
    void RFLIC01_E8_anUnknownPackageStopsTheServerAndSaysWhichAreValid() {
        assertThatIllegalStateException()
                .isThrownBy(() -> new ConfiguredPackages("PURCHASING,COMPRAS"))
                .withMessageContainingAll("COMPRAS", "TECHSTORE_PACKAGES", "WARRANTY_SERVICE", "FINANCE_PAYROLL");
    }

    /** Con el application.yml real: una clave mal escrita dejaría a todos solo con el Básico. */
    @Test
    void RFLIC01_E7_E8_theEnvironmentVariableReachesTheServer() {
        ApplicationContextRunner server = new ApplicationContextRunner()
                .withInitializer(new ConfigDataApplicationContextInitializer())
                .withBean(ConfiguredPackages.class);

        server.withSystemProperties("TECHSTORE_PACKAGES=PURCHASING")
                .run(context -> assertThat(
                                context.getBean(ContractedPackages.class).includes(PackageCode.PURCHASING))
                        .isTrue());
        server.withSystemProperties("TECHSTORE_PACKAGES=COMPRAS")
                .run(context -> assertThat(context).hasFailed());
    }

    private static void assertContracted(String value, PackageCode... expected) {
        ConfiguredPackages packages = new ConfiguredPackages(value);
        assertThat(Arrays.stream(PackageCode.values()).filter(packages::includes))
                .containsExactly(expected);
    }
}
