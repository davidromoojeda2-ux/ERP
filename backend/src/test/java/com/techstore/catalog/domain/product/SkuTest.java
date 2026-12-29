package com.techstore.catalog.domain.product;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

class SkuTest {

    @ParameterizedTest
    @ValueSource(strings = {"IP15-128-NG", "a", "LG.24_MR/400", "1234567890123456789012345678901234567890"})
    void FR_007_acceptsLettersNumbersAndFourSigns(String code) {
        assertThat(new Sku(code).value()).isEqualTo(code);
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(
            strings = {"", " ", "IP15 128", "IP15-Ñ", "IP15#1", "IP15\n", "12345678901234567890123456789012345678901"})
    void FR_007_rejectsAnythingElse(String code) {
        assertThatExceptionOfType(BusinessException.class).isThrownBy(() -> new Sku(code));
    }

    @Test
    void theErrorPointsToTheField() {
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(() -> new Sku(""))
                .satisfies(error -> assertThat(error.errors())
                        .extracting(FieldError::field, FieldError::code)
                        .containsExactly(org.assertj.core.groups.Tuple.tuple("sku", "INVALID")));
    }
}
