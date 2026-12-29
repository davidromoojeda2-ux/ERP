package com.techstore.catalog.domain.warranty;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Stream;

/** El producto, la marca o la categoría a la que se aplica una garantía. */
public record WarrantyTarget(WarrantyScope scope, UUID id) {

    public WarrantyTarget {
        Objects.requireNonNull(scope);
        Objects.requireNonNull(id);
    }

    /**
     * Dónde buscar la garantía de un producto, de lo más propio a lo más general (FR-018).
     *
     * @param parentCategoryId la categoría donde está la suya, o {@code null} si es principal
     */
    public static List<WarrantyTarget> inOrder(UUID productId, UUID brandId, UUID categoryId, UUID parentCategoryId) {
        Stream<WarrantyTarget> own = Stream.of(
                new WarrantyTarget(WarrantyScope.PRODUCT, productId),
                new WarrantyTarget(WarrantyScope.BRAND, brandId),
                new WarrantyTarget(WarrantyScope.CATEGORY, categoryId));
        Stream<WarrantyTarget> parent =
                Stream.ofNullable(parentCategoryId).map(id -> new WarrantyTarget(WarrantyScope.CATEGORY, id));
        return Stream.concat(own, parent).toList();
    }
}
