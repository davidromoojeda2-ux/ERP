package com.techstore.catalog.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.dao.DuplicateKeyException;

/** Un código que otra persona guardó justo antes también se señala en su campo (RF-CAT-E16, research R4). */
class UniqueFieldsTest {

    @ParameterizedTest
    @CsvSource({
        "variant_sku_key, variants[1].sku, SKU_EXISTS",
        "variant_barcode_key, variants[1].barcode, BARCODE_EXISTS",
    })
    void RFCAT_E16_aTakenCodePointsToItsField(String constraint, String field, String code) {
        RuntimeException error = UniqueFields.translate(violation(constraint), "variants[1]");

        assertThat(error).isInstanceOfSatisfying(BusinessException.class, invalid -> {
            assertThat(invalid.kind()).isEqualTo(ErrorKind.INVALID);
            assertThat(invalid.errors()).extracting(FieldError::field).containsExactly(field);
            assertThat(invalid.errors()).extracting(FieldError::code).containsExactly(code);
        });
    }

    @Test
    void anythingElseIsNotHidden() {
        DuplicateKeyException other = violation("product_creation_key");

        assertThat(UniqueFields.translate(other, "variants[0]")).isSameAs(other);
        assertThat(UniqueFields.translate(new DuplicateKeyException(null), "variants[0]"))
                .isInstanceOf(DuplicateKeyException.class);
    }

    private static DuplicateKeyException violation(String constraint) {
        return new DuplicateKeyException(
                "ERROR: duplicate key value violates unique constraint \"" + constraint + "\"");
    }
}
