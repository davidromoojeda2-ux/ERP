package com.techstore.catalog.api.events;

import com.techstore.shared.event.Actor;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Cambió un producto, una marca, una categoría, un atributo o la garantía que se les aplica
 * ({@code contracts/events/catalog-changed.json}). Nunca lleva costos.
 *
 * @param entityName el nombre de ese momento
 * @param reason motivo, o {@code null}
 * @param importId el archivo de donde vino, o {@code null}
 */
public record CatalogChanged(
        UUID eventId,
        Instant occurredAt,
        Actor actor,
        EntityType entityType,
        UUID entityId,
        String entityName,
        Kind kind,
        String reason,
        List<Change> changes,
        UUID importId) {

    public CatalogChanged {
        changes = List.copyOf(changes);
    }

    /** Qué cambió. Una garantía va con aquello a lo que se aplica. */
    public enum EntityType {
        PRODUCT,
        BRAND,
        CATEGORY,
        ATTRIBUTE
    }

    /** Qué parte cambió. */
    public enum Kind {
        CREATED,
        DATA,
        VARIANTS,
        PHOTOS,
        STATUS,
        WARRANTY,
        DELETED,
        RESTORED
    }

    /**
     * Un dato que cambió, con nombres que una persona entiende.
     *
     * @param subject la variante, como «128 GB negro», o {@code null} si es de todo el producto
     */
    public record Change(String subject, String field, String before, String after) {}
}
