package com.techstore.pricing.api.events;

import com.techstore.pricing.api.CurrencyCode;
import com.techstore.pricing.api.ListCode;
import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Cambiaron precios, una lista o el tipo de cambio ({@code contracts/events/pricing-changed.json}). Un cambio masivo se
 * parte en varios eventos con el mismo {@code changeSetId}.
 *
 * @param listCode la lista que cambió, solo en {@code LIST}
 * @param day el día del tipo de cambio, solo en {@code EXCHANGE_RATE}
 * @param reason motivo, o {@code null}
 * @param changes en {@code LIST} y {@code EXCHANGE_RATE}, con nombres legibles
 * @param prices solo en {@code PRICES}
 */
public record PricingChanged(
        UUID eventId,
        Instant occurredAt,
        Actor actor,
        UUID changeSetId,
        Kind kind,
        ListCode listCode,
        LocalDate day,
        String reason,
        List<FieldChange> changes,
        List<PriceChange> prices) {

    /** Más precios van en otro evento. */
    public static final int MAX_PRICES = 500;

    public PricingChanged {
        changes = List.copyOf(changes);
        prices = List.copyOf(prices);
        if (prices.size() > MAX_PRICES) {
            throw new IllegalArgumentException("Un evento lleva hasta " + MAX_PRICES + " precios");
        }
    }

    /** Qué cambió. */
    public enum Kind {
        PRICES,
        LIST,
        EXCHANGE_RATE
    }

    /** Montos con dos decimales, como {@code "3599.00"}. {@code before} es {@code null} si no tenía precio. */
    public record PriceChange(UUID variantId, ListCode listCode, String before, String after, CurrencyCode currency) {}
}
