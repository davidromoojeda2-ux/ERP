package com.techstore.identity.domain.device;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.shared.error.BusinessException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

/** El código de registro: cómo se escribe, cuánto dura y para qué equipo sirve (T018, FR-001 a FR-003, research R5). */
class DeviceCodeTest {

    private static final Instant NOW = Instant.parse("2027-02-22T15:18:00Z");
    private static final UUID ELENA = UUID.randomUUID();
    private static final DeviceKey TABLET = DeviceKey.of(SignatureExample.load().publicKey());

    @Test
    void FR_002_aNewCodeHasEightOfTheTwentyEightLettersAndNumbersThatAreNotConfused() {
        SecureRandom random = new SecureRandom();

        String all = IntStream.range(0, 2_000)
                .mapToObj(n -> CodeText.random(random))
                .peek(code -> assertThat(code).hasSize(8))
                .collect(Collectors.joining());

        assertThat(all.chars().distinct().sorted().toArray())
                .isEqualTo("23456789ACDEFGHJKMNPQRTUVWXY".chars().toArray());
    }

    @ParameterizedTest
    @CsvSource({"K7M492QX", "k7m492qx", "K7M4 92QX", "' k7m4-92qx '", "K 7 M 4 9 2 Q X"})
    void FR_003_theCodeIsReadWithoutCaseSpacesOrHyphens(String typed) {
        assertThat(CodeText.normalize(typed)).contains("K7M492QX");
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"K7M492Q", "K7M492QXX", "K7M492Q0", "K7M492QO", "K7M492QÑ", "K7M492Q\u0131", "--------"})
    void FR_003_whatCannotBeACodeIsNotRead(String typed) {
        assertThat(CodeText.normalize(typed)).isEmpty();
    }

    @Test
    void CU08_E1_theCodeWorksForFifteenMinutes() {
        DeviceCode code = code();

        assertThat(code.expiresAt()).isEqualTo(NOW.plus(Duration.ofMinutes(15)));
        assertThat(code.isValid(NOW)).isTrue();
        assertThat(code.isValid(code.expiresAt().minusMillis(1))).isTrue();
        assertThat(code.isValid(code.expiresAt())).isFalse();
    }

    @Test
    void CU08_E6_aUsedOrCancelledCodeDoesNotWork() {
        DeviceCode code = code();

        assertThat(ended(code, NOW, null).isValid(NOW)).isFalse();
        assertThat(ended(code, null, NOW).isValid(NOW)).isFalse();
        assertThat(ended(code, null, NOW).use(TABLET, "Motorola Moto G84", NOW)).isEmpty();
    }

    @Test
    void CU08_E3_usingTheCodeLeavesTheDeviceWaitingForApproval() {
        DeviceCode code = code();
        Instant later = NOW.plusSeconds(120);

        Device device = code.use(TABLET, " Motorola Moto G84 ", later).orElseThrow();

        assertThat(device.id()).isEqualTo(code.id());
        assertThat(device.assignment()).isEqualTo(code.assignment());
        assertThat(device.status()).isEqualTo(DeviceStatus.POR_APROBAR);
        assertThat(device.model()).isEqualTo("Motorola Moto G84");
        assertThat(device.key()).isEqualTo(TABLET);
        assertThat(device.createdBy()).isEqualTo(ELENA);
        assertThat(device.codeCreatedAt()).isEqualTo(NOW);
        assertThat(device.registeredAt()).isEqualTo(later);
        assertThat(device.decidedBy()).isNull();
    }

    @Test
    void CU08_E2_twoNamesThatReadTheSameAreTheSame() {
        assertThat(DeviceName.of("  Caja   Rápida ").value()).isEqualTo("Caja Rápida");
        assertThat(DeviceName.of("caja rapida").key())
                .isEqualTo(DeviceName.of("CAJA RÁPIDA").key());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "1234567890123456789012345678901234567890123456789012345678901"})
    void FR_001_theNameHasUpToSixtyCharacters(String name) {
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(() -> DeviceName.of(name))
                .satisfies(error -> assertThat(error.errors())
                        .singleElement()
                        .satisfies(field -> assertThat(field.field()).isEqualTo("name")));
    }

    @Test
    void CU08_E9_onlyAPhoneHasAnOwner() {
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(() -> assignment(DeviceUse.CELULAR, null))
                .satisfies(DeviceCodeTest::pointsAtTheOwner);
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(() -> assignment(DeviceUse.CAJA, UUID.randomUUID()))
                .satisfies(DeviceCodeTest::pointsAtTheOwner);
        assertThat(assignment(DeviceUse.CELULAR, ELENA).ownerId()).isEqualTo(ELENA);
        assertThat(assignment(DeviceUse.DEPOSITO, null).label()).isEqualTo("Caja 3, Centro");
    }

    private static void pointsAtTheOwner(BusinessException error) {
        assertThat(error.errors())
                .singleElement()
                .satisfies(field -> assertThat(field.field()).isEqualTo("ownerId"));
    }

    private static DeviceAssignment assignment(DeviceUse use, UUID ownerId) {
        return new DeviceAssignment(UUID.randomUUID(), "Centro", use, DeviceName.of("Caja 3"), ownerId);
    }

    private static DeviceCode code() {
        return DeviceCode.create(assignment(DeviceUse.CAJA, null), ELENA, NOW);
    }

    private static DeviceCode ended(DeviceCode code, Instant usedAt, Instant cancelledAt) {
        return new DeviceCode(
                code.id(),
                code.assignment(),
                code.createdBy(),
                code.createdAt(),
                code.expiresAt(),
                usedAt,
                cancelledAt);
    }
}
