package com.techstore.catalog.domain.warranty;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import org.junit.jupiter.api.Test;

class WarrantyTermsTest {

    @Test
    void FR_017_acceptsTheLimits() {
        assertThatCode(() -> new WarrantyTerms(0, 0, false, 1)).doesNotThrowAnyException();
        assertThatCode(() -> new WarrantyTerms(24, 60, true, 90)).doesNotThrowAnyException();
    }

    @Test
    void RFCAT_E31_eachFieldOutOfRangeHasItsError() {
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(() -> new WarrantyTerms(30, 61, true, 0))
                .satisfies(error -> assertThat(error.errors())
                        .extracting(FieldError::field)
                        .containsExactly("storeMonths", "manufacturerMonths", "expiringThresholdDays"));
        assertThatExceptionOfType(BusinessException.class).isThrownBy(() -> new WarrantyTerms(-1, 0, true, 30));
        assertThatExceptionOfType(BusinessException.class).isThrownBy(() -> new WarrantyTerms(0, 0, true, 91));
    }
}
