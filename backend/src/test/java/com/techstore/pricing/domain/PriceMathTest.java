package com.techstore.pricing.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import java.math.BigDecimal;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Los 1 000 casos de {@code contracts/examples/price-math.json}, calculados aparte con Python (SC-003). La ganancia solo
 * la calcula la web: el servidor nunca la envía (RF-CAT-E54).
 */
class PriceMathTest {

    private static final Path CASES = Path.of("../contracts/examples/price-math.json");
    private static final LocalDate TODAY = LocalDate.of(2027, 2, 22);
    private static final PriceList WHOLESALE = new PriceList(Currency.USD, false);

    static Stream<JsonNode> cases() {
        return new JsonMapper().readTree(CASES).valueStream();
    }

    @ParameterizedTest
    @MethodSource("cases")
    void SC_003_matchesTheIndependentCalculation(JsonNode example) {
        Price price = new Price(decimal(example.get("amount")));
        PriceList list = new PriceList(
                Currency.valueOf(example.get("currency").asString()),
                example.get("taxIncluded").asBoolean());
        boolean taxed = example.get("taxAffectation").asString().equals("GRAVADO");
        ExchangeRate rate = example.get("exchangeRate").isNull()
                ? null
                : new ExchangeRate(TODAY, decimal(example.get("exchangeRate")));
        JsonNode expected = example.get("expected");

        assertThat(PriceMath.customerPays(price, list, taxed, rate)).isEqualTo(decimal(expected.get("customerPays")));
        assertThat(PriceMath.withoutTax(price, list, taxed, rate)).isEqualTo(decimal(expected.get("withoutTax")));
        JsonNode adjustment = example.get("adjustment");
        if (!adjustment.isNull()) {
            BigDecimal percent = decimal(adjustment.get("percent"));
            boolean down = adjustment.get("direction").asString().equals("DOWN");
            assertThat(PriceMath.adjusted(
                            price,
                            down ? percent.negate() : percent,
                            adjustment.get("toWhole").asBoolean()))
                    .isEqualTo(decimal(expected.get("adjusted")));
        }
    }

    @Test
    void RFCAT_E22_theWholesalePriceInDollarsIsShownInSolesWithTax() {
        assertThat(PriceMath.customerPays(
                        new Price(new BigDecimal("760.00")),
                        WHOLESALE,
                        true,
                        new ExchangeRate(TODAY, new BigDecimal("3.742"))))
                .isEqualTo(new BigDecimal("3355.83"));
    }

    @Test
    void RFCAT_E23_withoutTodaysRateThereIsNoAmountInSoles() {
        Price price = new Price(new BigDecimal("760.00"));

        assertThatExceptionOfType(NullPointerException.class)
                .isThrownBy(() -> PriceMath.customerPays(price, WHOLESALE, true, null))
                .withMessageContaining("tipo de cambio");
    }

    private static BigDecimal decimal(JsonNode text) {
        return new BigDecimal(text.asString());
    }
}
