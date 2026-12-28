package com.techstore.identity.application;

import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.UserPhoneStore;
import com.techstore.identity.domain.policy.AccountAction;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Persiste el retiro del celular y publica el evento de auditoría en la misma transacción (R6, R8, R9). */
@Service
class PhoneRemovalWriter {

    private final UserPhoneStore store;
    private final AccountCare care;
    private final Actors actors;
    private final ApplicationEventPublisher events;

    PhoneRemovalWriter(UserPhoneStore store, AccountCare care, Actors actors, ApplicationEventPublisher events) {
        this.store = store;
        this.care = care;
        this.actors = actors;
        this.events = events;
    }

    @Transactional
    UserSummary record(UUID userId, String reason) {
        Actor actor = actors.person();
        care.lockFor(actor.userId(), userId, AccountAction.REMOVE_PHONE);
        Instant now = Instant.now();
        UserSummary updated = store.clearPhoneAndCloseSessions(userId, actor.userId(), now);
        events.publishEvent(new UserAccountChanged(
                Uuid7.next(),
                now,
                actor,
                updated.id(),
                updated.displayName(),
                UserAccountChanged.Kind.PHONE_REMOVED,
                reason,
                List.of(new FieldChange("Celular", "Conectado", null))));
        return updated;
    }
}
