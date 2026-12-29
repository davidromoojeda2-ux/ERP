package com.techstore.pricing.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;

/**
 * Cuentas de precios (research R9). Cada monto se redondea una sola vez, al final, al céntimo y con la mitad hacia
 * arriba. La web hace las mismas cuentas y las dos se prueban con {@code contracts/examples/price-math.json}. La
 * ganancia no se calcula aquí: el servidor nunca la envía (RF-CAT-E54).
 */
public final class PriceMath {

    private static final BigDecimal WITH_TAX = new BigDecimal("1.18");
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private PriceMath() {}

    /**
     * Lo que paga el cliente: en soles y con IGV.
     *
     * @param taxed si el producto paga IGV
     * @param rate el tipo de cambio de hoy; solo hace falta si la lista está en dólares
     */
    public static BigDecimal customerPays(Price price, PriceList list, boolean taxed, ExchangeRate rate) {
        BigDecimal soles = inSoles(price, list, rate);
        return cents(taxed && !list.taxIncluded() ? soles.multiply(WITH_TAX) : soles);
    }

    /** Lo que queda para la tienda: en soles y sin IGV. */
    public static BigDecimal withoutTax(Price price, PriceList list, boolean taxed, ExchangeRate rate) {
        BigDecimal soles = inSoles(price, list, rate);
        return taxed && list.taxIncluded()
                ? soles.divide(WITH_TAX, Price.DECIMALS, RoundingMode.HALF_UP)
                : cents(soles);
    }

    /**
     * Sube o baja un precio. El resultado puede ser 0, que no es un precio válido: quien lo guarda lo rechaza.
     *
     * @param percent negativo para bajar
     * @param toWhole si se redondea a un monto sin céntimos
     */
    public static BigDecimal adjusted(Price price, BigDecimal percent, boolean toWhole) {
        BigDecimal adjusted =
                cents(price.amount().multiply(HUNDRED.add(percent)).divide(HUNDRED));
        return toWhole
                ? adjusted.setScale(0, RoundingMode.HALF_UP).setScale(Price.DECIMALS, RoundingMode.UNNECESSARY)
                : adjusted;
    }

    private static BigDecimal inSoles(Price price, PriceList list, ExchangeRate rate) {
        if (list.currency() == Currency.PEN) {
            return price.amount();
        }
        return price.amount()
                .multiply(Objects.requireNonNull(rate, "falta el tipo de cambio de hoy")
                        .rate());
    }

    private static BigDecimal cents(BigDecimal amount) {
        return amount.setScale(Price.DECIMALS, RoundingMode.HALF_UP);
    }
}
