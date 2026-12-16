package com.techstore.channels.mobileapi;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.techstore.TechstoreApplication;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

/** La app entra sin la firma de su dispositivo solo en local y staging (ADR-004, excepción de H1). */
class DeviceSignatureGuardTest {

    /** Arranca el servidor completo: así también se prueba que el bloqueo está conectado y actúa antes que la base. */
    @ParameterizedTest
    @ValueSource(strings = {"prod", "staging,prod"})
    void theServerDoesNotStartInProductionWithoutTheDeviceSignature(String profiles) {
        SpringApplicationBuilder server = new SpringApplicationBuilder(TechstoreApplication.class)
                .web(WebApplicationType.NONE)
                .profiles(profiles.split(","));

        assertThatThrownBy(server::run).hasMessageContaining("firma del dispositivo");
    }

    @ParameterizedTest
    @ValueSource(strings = {"local", "staging"})
    void theOtherEnvironmentsStart(String profile) {
        new ApplicationContextRunner()
                .withUserConfiguration(DeviceSignatureGuard.class)
                .withPropertyValues("spring.profiles.active=" + profile)
                .run(context -> assertThat(context).hasNotFailed());
    }
}
