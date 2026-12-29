package com.techstore.catalog.api.events;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Cambió si estas variantes se pueden vender ({@code contracts/events/product-status-changed.json}).
 *
 * @param active cómo quedaron
 */
public record ProductStatusChanged(
        UUID eventId, Instant occurredAt, UUID productId, boolean active, List<UUID> variantIds) {

    public ProductStatusChanged {
        variantIds = List.copyOf(variantIds);
    }
}
