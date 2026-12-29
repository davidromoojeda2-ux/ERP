package com.techstore.catalog.api.events;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import com.techstore.pricing.api.CurrencyCode;
import com.techstore.pricing.api.ListCode;
import com.techstore.pricing.api.events.PricingChanged;
import com.techstore.pricing.api.events.PricingChanged.PriceChange;
import com.techstore.shared.event.Actor;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Los eventos de catalog y pricing tienen los campos y valores de su contrato, y ninguno para un costo. */
class CatalogEventsContractTest {

    private static final Path CONTRACTS = Path.of("../contracts/events");
    private static final JsonMapper JSON = new JsonMapper();

    @ParameterizedTest
    @CsvSource({
        "product-status-changed.json, com.techstore.catalog.api.events.ProductStatusChanged",
        "catalog-changed.json, com.techstore.catalog.api.events.CatalogChanged",
        "pricing-changed.json, com.techstore.pricing.api.events.PricingChanged",
    })
    void eventIsTheExampleOfItsContract(String file, Class<?> type) {
        JsonNode contract = contract(file);
        JsonNode example = contract.get("examples").get(0);

        JsonNode sent = JSON.valueToTree(JSON.treeToValue(example, type));

        assertThat(sent).isEqualTo(example);
        assertThat(new TreeSet<>(sent.propertyNames()))
                .isEqualTo(new TreeSet<>(contract.get("properties").propertyNames()))
                .noneMatch(name -> name.toLowerCase(Locale.ROOT).contains("cost"));
    }

    @ParameterizedTest
    @CsvSource({
        "catalog-changed.json, /properties/entityType/enum, com.techstore.catalog.api.events.CatalogChanged$EntityType",
        "catalog-changed.json, /properties/kind/enum, com.techstore.catalog.api.events.CatalogChanged$Kind",
        "pricing-changed.json, /properties/kind/enum, com.techstore.pricing.api.events.PricingChanged$Kind",
        "pricing-changed.json, /properties/prices/items/properties/listCode/enum, com.techstore.pricing.api.ListCode",
        "pricing-changed.json, /properties/prices/items/properties/currency/enum, com.techstore.pricing.api.CurrencyCode",
    })
    void valuesAreThoseOfTheContract(String file, String path, Class<? extends Enum<?>> type) {
        Set<String> ours = Stream.of(type.getEnumConstants()).map(Enum::name).collect(Collectors.toSet());

        assertThat(contract(file).at(path).valueStream().map(JsonNode::asString))
                .containsExactlyInAnyOrderElementsOf(ours);
    }

    @Test
    void FR_028_aBulkChangeIsSplitIntoEventsOfFiveHundredPrices() {
        int limit = contract("pricing-changed.json")
                .at("/properties/prices/maxItems")
                .asInt();

        assertThat(withPrices(limit).prices()).hasSize(limit);
        assertThatIllegalArgumentException().isThrownBy(() -> withPrices(limit + 1));
    }

    private static PricingChanged withPrices(int count) {
        PriceChange price = new PriceChange(UUID.randomUUID(), ListCode.WEB, null, "1.00", CurrencyCode.PEN);
        return new PricingChanged(
                UUID.randomUUID(),
                Instant.now(),
                Actor.system(),
                UUID.randomUUID(),
                PricingChanged.Kind.PRICES,
                null,
                null,
                null,
                List.of(),
                Collections.nCopies(count, price));
    }

    private static JsonNode contract(String file) {
        return JSON.readTree(CONTRACTS.resolve(file));
    }
}
