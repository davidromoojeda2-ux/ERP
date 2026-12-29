package com.techstore.catalog.application;

import com.techstore.catalog.api.events.CatalogChanged;
import com.techstore.catalog.api.events.CatalogChanged.Change;
import com.techstore.catalog.api.events.CatalogChanged.EntityType;
import com.techstore.catalog.api.events.CatalogChanged.Kind;
import com.techstore.catalog.application.port.out.ChangeLogStore;
import com.techstore.identity.api.CurrentActor;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Deja cada cambio en el historial y lo avisa, junto con el cambio mismo o nada (FR-028). Auditoría lo escuchará desde
 * T121, antes del primer caso de uso que escribe.
 */
@Service
class ChangeRecorder {

    private final ChangeLogStore changeLog;
    private final CurrentActor actor;
    private final ApplicationEventPublisher events;

    ChangeRecorder(ChangeLogStore changeLog, CurrentActor actor, ApplicationEventPublisher events) {
        this.changeLog = changeLog;
        this.actor = actor;
        this.events = events;
    }

    /**
     * Solo dentro de la transacción del cambio.
     *
     * @param name el nombre de ese momento
     * @param reason motivo, o {@code null}
     */
    @Transactional(propagation = Propagation.MANDATORY)
    void record(EntityType type, UUID id, String name, Kind kind, String reason, List<Change> changes) {
        CatalogChanged change = new CatalogChanged(
                Uuid7.next(), Instant.now(), actor.get(), type, id, name, kind, reason, changes, null);
        changeLog.append(change);
        events.publishEvent(change);
    }
}
