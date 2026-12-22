package com.techstore.identity.application;

import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.CurrentAuthorization.Person;
import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.out.CurrentAccount;
import com.techstore.identity.application.port.out.UserPhoneStore;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Persiste el retiro del celular y publica el evento de auditoría en la misma transacción (R8, R9). */
@Service
class PhoneRemovalWriter {

    private final UserPhoneStore store;
    private final CurrentAuthorization current;
    private final CurrentAccount account;
    private final ApplicationEventPublisher events;

    PhoneRemovalWriter(
            UserPhoneStore store,
            CurrentAuthorization current,
            CurrentAccount account,
            ApplicationEventPublisher events) {
        this.store = store;
        this.current = current;
        this.account = account;
        this.events = events;
    }

    @Transactional
    UserSummary record(UUID userId, UUID actorId, String reason) {
        Instant now = Instant.now();
        UserSummary updated = store.clearPhoneAndCloseSessions(userId, actorId, now);
        String actorName = current.person().map(Person::name).orElse("Administrador");
        events.publishEvent(new UserAccountChanged(
                Uuid7.next(),
                now,
                new Actor(actorId, actorName, Actor.Channel.WEB, account.client()),
                updated.id(),
                updated.displayName(),
                UserAccountChanged.Kind.PHONE_REMOVED,
                reason,
                List.of(new FieldChange("Celular", "Conectado", null))));
        return updated;
    }
}
