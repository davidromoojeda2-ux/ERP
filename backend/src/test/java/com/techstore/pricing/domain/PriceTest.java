package com.techstore.pricing.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class PriceTest {

    private static final LocalDate TODAY = LocalDate.of(2027, 2, 22);

    @ParameterizedTest
    @ValueSource(strings = {"0", "0.00", "-1.00", "10.005", "10000000000.00"})
    void RFCAT_E24_aPriceIsMoreThanZeroWithTwoDecimals(String amount) {
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(() -> new Price(new BigDecimal(amount)))
                .satisfies(error -> assertThat(error.errors())
                        .containsExactly(new FieldError("amount", "INVALID", "Escribe un precio.")));
    }

    @Test
    void amountsAlwaysHaveTwoDecimals() {
        assertThat(new Price(new BigDecimal("3599")).amount()).isEqualTo(new BigDecimal("3599.00"));
        assertThat(new Price(new BigDecimal("9999999999.99")).amount()).isEqualTo(new BigDecimal("9999999999.99"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"37.42", "0.999", "10", "3.7425", "-3.742"})
    void FR_013_anExchangeRateGoesFromOneToTen(String rate) {
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(() -> new ExchangeRate(TODAY, new BigDecimal(rate)))
                .satisfies(error ->
                        assertThat(error.errors()).extracting(FieldError::field).containsExactly("rate"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"1", "3.7", "3.742", "9.999"})
    void FR_013_andAlwaysHasThreeDecimals(String rate) {
        assertThat(new ExchangeRate(TODAY, new BigDecimal(rate)).rate())
                .isEqualByComparingTo(rate)
                .hasScaleOf(3);
    }
}
