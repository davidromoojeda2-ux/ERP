package com.techstore.catalog.domain.warranty;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

/** Vale la del producto, luego la de la marca, la categoría y la categoría donde está (FR-018). */
class WarrantyResolverTest {

    private static final UUID CHARGER = UUID.randomUUID();
    private static final UUID SAMSUNG = UUID.randomUUID();
    private static final UUID CHARGERS = UUID.randomUUID();
    private static final UUID ACCESSORIES = UUID.randomUUID();

    private static final WarrantyPolicy OF_PRODUCT = policy(WarrantyScope.PRODUCT, CHARGER, 6);
    private static final WarrantyPolicy OF_BRAND = policy(WarrantyScope.BRAND, SAMSUNG, 12);
    private static final WarrantyPolicy OF_CATEGORY = policy(WarrantyScope.CATEGORY, CHARGERS, 4);
    private static final WarrantyPolicy OF_PARENT = policy(WarrantyScope.CATEGORY, ACCESSORIES, 3);

    @Test
    void RFCAT_E27_theProductComesFirst() {
        assertThat(resolve(OF_PARENT, OF_CATEGORY, OF_BRAND, OF_PRODUCT)).contains(OF_PRODUCT);
    }

    @Test
    void RFCAT_E28_theBrandComesBeforeTheCategory() {
        assertThat(resolve(OF_PARENT, OF_CATEGORY, OF_BRAND)).contains(OF_BRAND);
    }

    @Test
    void RFCAT_E29_theCategoryAndThenTheOneItIsIn() {
        assertThat(resolve(OF_PARENT, OF_CATEGORY)).contains(OF_CATEGORY);
        assertThat(resolve(OF_PARENT)).contains(OF_PARENT);
    }

    @Test
    void FR_018_withoutAnyThereIsNoStoreWarranty() {
        assertThat(resolve()).isEmpty();
        assertThat(resolve(policy(WarrantyScope.BRAND, UUID.randomUUID(), 12))).isEmpty();
    }

    @Test
    void aMainCategoryHasNoOther() {
        List<WarrantyTarget> order = WarrantyTarget.inOrder(CHARGER, SAMSUNG, ACCESSORIES, null);

        assertThat(order).hasSize(3);
        assertThat(WarrantyResolver.resolve(order, List.of(OF_PARENT))).contains(OF_PARENT);
    }

    @Test
    void theSameIdInAnotherScopeDoesNotCount() {
        assertThat(resolve(policy(WarrantyScope.CATEGORY, CHARGER, 6))).isEmpty();
    }

    private static java.util.Optional<WarrantyPolicy> resolve(WarrantyPolicy... policies) {
        return WarrantyResolver.resolve(
                WarrantyTarget.inOrder(CHARGER, SAMSUNG, CHARGERS, ACCESSORIES), List.of(policies));
    }

    private static WarrantyPolicy policy(WarrantyScope scope, UUID id, int months) {
        return new WarrantyPolicy(new WarrantyTarget(scope, id), new WarrantyTerms(months, 0, false, 30));
    }
}
