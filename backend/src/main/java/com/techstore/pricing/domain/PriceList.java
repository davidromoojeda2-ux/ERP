package com.techstore.pricing.domain;

import java.util.Objects;

/** Cómo se escriben los montos de una lista: su moneda y si ya incluyen el IGV (FR-010). */
public record PriceList(Currency currency, boolean taxIncluded) {

    public PriceList {
        Objects.requireNonNull(currency);
    }
}
