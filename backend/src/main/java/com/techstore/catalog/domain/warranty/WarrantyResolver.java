package com.techstore.catalog.domain.warranty;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Cuál garantía vale para un producto: la primera que exista; si no hay, no tiene garantía de tienda (FR-018). */
public final class WarrantyResolver {

    private WarrantyResolver() {}

    /** @param order de {@link WarrantyTarget#inOrder} */
    public static Optional<WarrantyPolicy> resolve(List<WarrantyTarget> order, Collection<WarrantyPolicy> policies) {
        return order.stream()
                .flatMap(target ->
                        policies.stream().filter(policy -> policy.target().equals(target)))
                .findFirst();
    }
}
