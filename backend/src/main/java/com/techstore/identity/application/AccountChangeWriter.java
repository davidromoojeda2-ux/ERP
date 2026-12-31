package com.techstore.identity.application;

import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.api.events.UserAccountChanged.Kind;
import com.techstore.identity.application.port.out.AccountChanges;
import com.techstore.identity.application.port.out.AccountChanges.Person;
import com.techstore.identity.application.port.out.AccountProvider.CredentialChange;
import com.techstore.identity.application.port.out.AccountProvider.CredentialKind;
import com.techstore.identity.application.port.out.PhoneRequirements;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.domain.account.AccountChangeResult;
import com.techstore.identity.domain.account.ConnectedPhone;
import com.techstore.identity.domain.account.PhoneChange;
import com.techstore.identity.domain.account.PhoneDecision;
import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Guarda juntos qué se decidió de un cambio, qué sesiones siguen y su registro en el historial (specs/009,
 * data-model.md, «Concurrencia»). Lo de Keycloak va después, con lo que aquí quedó anotado.
 */
@Service
class AccountChangeWriter {

    private final AccountChanges changes;
    private final UserLogins logins;
    private final PhoneRequirements requirements;
    private final ApplicationEventPublisher events;

    AccountChangeWriter(
            AccountChanges changes,
            UserLogins logins,
            PhoneRequirements requirements,
            ApplicationEventPublisher events) {
        this.changes = changes;
        this.logins = logins;
        this.requirements = requirements;
        this.events = events;
    }

    /**
     * No hace nada si otro ya lo decidió o si esa cuenta no está en el ERP.
     *
     * @param phones los que tiene ahora en Keycloak
     * @param client navegador o equipo donde lo hizo, o {@code null} si ya no se sabe
     */
    @Transactional
    void decide(CredentialChange change, List<ConnectedPhone> phones, String client) {
        Optional<Person> locked = changes.lock(change.keycloakSub());
        if (locked.isEmpty()) {
            return;
        }
        Person person = locked.get();
        if (change.kind() == CredentialKind.PASSWORD) {
            password(change, person, client);
        } else {
            phone(change, person, phones, client);
        }
    }

    private void password(CredentialChange change, Person person, String client) {
        if (!changes.save(change, person.id(), AccountChangeResult.PASSWORD_CHANGED, List.of(), Instant.now())) {
            return;
        }
        // La sesión que lo pidió queda cerrada: conectar un celular no debe revivirla
        changes.permit(person.id())
                .filter(permit -> !permit.sessionId().equals(change.sessionId()))
                .ifPresent(permit -> changes.forgetPermit(person.id()));
        changes.saveCutoff(person.id(), person.cutoff().afterOwnChange(change.occurredAt(), change.sessionId()));
        publish(change, person, own(change, person, client), Kind.PASSWORD_CHANGED, List.of());
    }

    private void phone(CredentialChange change, Person person, List<ConnectedPhone> phones, String client) {
        UUID id = person.id();
        Instant now = Instant.now();
        Optional<PhoneChange> permit = changes.permit(id);
        PhoneDecision decision =
                PhoneDecision.of(permit, mustUseTheCode(id), phones, change.sessionId(), change.occurredAt());
        AccountChangeResult result = decision.result();
        boolean discarded = result == AccountChangeResult.PHONE_DISCARDED;
        Instant applied = discarded || !decision.toRemove().isEmpty() ? null : now;
        if (!changes.save(change, id, result, decision.toRemove(), applied)) {
            return;
        }
        permit.filter(granted -> granted.covers(change.sessionId(), change.occurredAt()))
                .ifPresent(used -> changes.forgetPermit(id));
        if (discarded && decision.closesSessions()) {
            // Alguien más sabe su contraseña: sigue valiendo su celular de antes y todos vuelven a entrar
            logins.closeSessions(id, now);
        } else {
            changes.savePhone(
                    id, decision.connected().map(ConnectedPhone::connectedAt).orElse(null));
            if (decision.closesSessions()) {
                // La hora de ahora y no la del cambio: mientras hubo dos celulares, el anterior también servía (R22)
                changes.saveCutoff(id, person.cutoff().afterOwnChange(now, change.sessionId()));
            }
        }
        if (discarded) {
            publish(
                    change,
                    person,
                    Actor.system(),
                    Kind.PHONE_DISCARDED,
                    decision.toRemove().isEmpty()
                            ? phoneField("Conectado", "Ya no estaba")
                            : phoneField("Conectado sin permiso", "Quitado"));
        } else if (result == AccountChangeResult.PHONE_CHANGED) {
            publish(
                    change,
                    person,
                    own(change, person, client),
                    Kind.PHONE_CHANGED,
                    phoneField("El anterior", "Uno nuevo"));
        } else {
            publish(change, person, own(change, person, client), Kind.PHONE_CONNECTED, phoneField(null, "Conectado"));
        }
    }

    private boolean mustUseTheCode(UUID userId) {
        return requirements
                .ofUser(userId)
                .filter(PhoneRequirements.Target::requiresCode)
                .isPresent();
    }

    private static Actor own(CredentialChange change, Person person, String client) {
        Actor.Channel channel = change.fromApp() ? Actor.Channel.APP : Actor.Channel.WEB;
        return new Actor(person.id(), person.displayName(), channel, client);
    }

    private void publish(CredentialChange change, Person person, Actor actor, Kind kind, List<FieldChange> details) {
        events.publishEvent(new UserAccountChanged(
                Uuid7.next(), change.occurredAt(), actor, person.id(), person.displayName(), kind, null, details));
    }

    private static List<FieldChange> phoneField(String before, String after) {
        return List.of(new FieldChange("Celular", before, after));
    }
}
