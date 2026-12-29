package com.techstore.catalog.domain.warranty;

import java.util.Objects;

/** La garantía de un producto, una marca o una categoría. */
public record WarrantyPolicy(WarrantyTarget target, WarrantyTerms terms) {

    public WarrantyPolicy {
        Objects.requireNonNull(target);
        Objects.requireNonNull(terms);
    }
}
