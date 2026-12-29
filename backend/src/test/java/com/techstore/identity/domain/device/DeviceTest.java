package com.techstore.identity.domain.device;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.EnumSource.Mode;

/** Los pasos de un equipo y cuándo se ve «Sin conexión» (T018, FR-006, FR-007, data-model.md «Estados»). */
class DeviceTest {

    private static final Instant NOW = Instant.parse("2027-02-22T15:20:00Z");
    private static final UUID ELENA = UUID.randomUUID();

    @Test
    void CU08_E4_approvingLeavesItInUse() {
        Device approved = device(DeviceStatus.POR_APROBAR).approve(ELENA, NOW).orElseThrow();

        assertThat(approved.status()).isEqualTo(DeviceStatus.ACTIVO);
        assertThat(approved.decidedBy()).isEqualTo(ELENA);
        assertThat(approved.decidedAt()).isEqualTo(NOW);
        assertThat(approved.status().isFinal()).isFalse();
    }

    @Test
    void CU08_E5_rejectingLeavesItWithoutAccess() {
        Device rejected = device(DeviceStatus.POR_APROBAR).reject(ELENA, NOW).orElseThrow();

        assertThat(rejected.status()).isEqualTo(DeviceStatus.RECHAZADO);
        assertThat(rejected.decidedBy()).isEqualTo(ELENA);
        assertThat(rejected.status().isFinal()).isTrue();
    }

    @ParameterizedTest
    @EnumSource(value = DeviceStatus.class, names = "POR_APROBAR", mode = Mode.EXCLUDE)
    void FR_006_aDeviceIsDecidedOnlyOnce(DeviceStatus decided) {
        assertThat(device(decided).approve(ELENA, NOW)).isEmpty();
        assertThat(device(decided).reject(ELENA, NOW)).isEmpty();
    }

    @Test
    void FR_007_anActiveDeviceIsOfflineAfterTwentyFourHours() {
        Instant limit = NOW.minus(Duration.ofHours(24));

        assertThat(DevicePresence.isOffline(DeviceStatus.ACTIVO, limit, NOW)).isFalse();
        assertThat(DevicePresence.isOffline(DeviceStatus.ACTIVO, limit.minusMillis(1), NOW))
                .isTrue();
        assertThat(DevicePresence.isOffline(DeviceStatus.ACTIVO, null, NOW)).isTrue();
    }

    @ParameterizedTest
    @EnumSource(value = DeviceStatus.class, names = "ACTIVO", mode = Mode.EXCLUDE)
    void FR_007_onlyAnActiveDeviceCanBeOffline(DeviceStatus status) {
        assertThat(DevicePresence.isOffline(status, null, NOW)).isFalse();
    }

    private static Device device(DeviceStatus status) {
        DeviceAssignment assignment =
                new DeviceAssignment(UUID.randomUUID(), "Centro", DeviceUse.CAJA, DeviceName.of("Caja 3"), null);
        boolean pending = status == DeviceStatus.POR_APROBAR;
        return new Device(
                UUID.randomUUID(),
                assignment,
                "Motorola Moto G84",
                DeviceKey.of(SignatureExample.load().publicKey()),
                status,
                ELENA,
                NOW,
                NOW,
                pending ? null : ELENA,
                pending ? null : NOW);
    }
}
