package com.techstore.identity.application;

import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.application.port.out.AccessLock;
import com.techstore.identity.application.port.out.AccountChanges;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.PhoneRequirements;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.domain.account.ConnectedPhone;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.event.FieldChange;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Guarda que la persona apagó el código y lo quita de Keycloak (specs/009, R23). */
@Service
class PhoneDisconnection {

    private final AccessLock lock;
    private final PhoneRequirements requirements;
    private final AccountChanges changes;
    private final AccountProvider accounts;
    private final Actors actors;
    private final ApplicationEventPublisher events;

    PhoneDisconnection(
            AccessLock lock,
            PhoneRequirements requirements,
            AccountChanges changes,
            AccountProvider accounts,
            Actors actors,
            ApplicationEventPublisher events) {
        this.lock = lock;
        this.requirements = requirements;
        this.changes = changes;
        this.accounts = accounts;
        this.actors = actors;
        this.events = events;
    }

    /**
     * Espera el turno de los accesos: mientras tanto, un Administrador pudo darle uno que obliga a usar el código. Es la
     * única llamada a Keycloak dentro de una transacción: va al final y, si no responde, nada queda guardado. Keycloak
     * pudo borrarlo igual: al repetir se llega aquí sin celulares y se guarda lo que faltaba.
     *
     * @param phones los que tiene en Keycloak
     */
    @Transactional
    void apply(Account person, List<ConnectedPhone> phones) {
        lock.acquire();
        requireOptional(requirements, person.id());
        changes.turnOffCode(person.id(), Instant.now());
        changes.forgetPermit(person.id());
        events.publishEvent(new UserAccountChanged(
                Uuid7.next(),
                Instant.now(),
                actors.person(),
                person.id(),
                person.data().displayName(),
                UserAccountChanged.Kind.PHONE_DISCONNECTED,
                null,
                List.of(new FieldChange("Celular", "Conectado", null))));
        phones.forEach(phone -> accounts.removePhone(person.keycloakSub(), phone.id()));
    }

    static void requireOptional(PhoneRequirements requirements, UUID userId) {
        if (requirements
                .ofUser(userId)
                .filter(PhoneRequirements.Target::requiresCode)
                .isPresent()) {
            throw new BusinessException(ErrorKind.CONFLICT, "PHONE_REQUIRED");
        }
    }
}
