package com.techstore.catalog.domain.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.nio.file.Path;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Los mismos códigos que revisa la web ({@code contracts/examples/ean13.json}). */
class BarcodeTest {

    private static final Path EXAMPLES = Path.of("../contracts/examples/ean13.json");

    static Stream<JsonNode> examples() {
        return new JsonMapper().readTree(EXAMPLES).valueStream();
    }

    @ParameterizedTest
    @MethodSource("examples")
    void RFCAT_E17_onlyAcceptsCodesWithTheRightCheckDigit(JsonNode example) {
        String input = example.get("input").asString();
        if (example.get("valid").asBoolean()) {
            assertThat(Barcode.of(input).value())
                    .isEqualTo(example.get("stored").asString());
        } else {
            assertThatExceptionOfType(BusinessException.class).isThrownBy(() -> Barcode.of(input));
        }
    }

    @Test
    void RFCAT_E17_theErrorPointsToTheField() {
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(() -> Barcode.of("7501234567894"))
                .satisfies(error -> assertThat(error.errors())
                        .containsExactly(new FieldError("barcode", "BARCODE_INVALID", "Revisa los números.")));
    }
}
