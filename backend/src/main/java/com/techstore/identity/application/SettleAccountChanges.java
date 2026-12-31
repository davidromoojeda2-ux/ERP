package com.techstore.identity.application;

import com.techstore.identity.api.OpenSessions;
import com.techstore.identity.api.OpenSessions.OpenSession;
import com.techstore.identity.application.port.in.system.SettleAccountChangesUseCase;
import com.techstore.identity.application.port.out.AccountChanges;
import com.techstore.identity.application.port.out.AccountChanges.Pending;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.AccountProvider.CredentialChange;
import com.techstore.identity.application.port.out.AccountProvider.CredentialKind;
import com.techstore.identity.domain.account.ConnectedPhone;
import com.techstore.shared.error.BusinessException;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Lleva al ERP lo que cada persona cambió en la página de ingreso (specs/009, R19). Lo llaman el regreso a Mi cuenta,
 * todo ingreso y un trabajo: gana el primero y los demás no repiten nada. Lo que falte en Keycloak se termina antes de
 * mirar el cambio siguiente, que se decide con los celulares que hay en ese momento.
 */
@Service
class SettleAccountChanges implements SettleAccountChangesUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(SettleAccountChanges.class);

    /** Lo que Keycloak recuerda un cambio. */
    private static final Duration REMEMBERED = Duration.ofHours(24);

    private final AccountProvider accounts;
    private final AccountChanges changes;
    private final AccountChangeWriter writer;
    private final OpenSessions webSessions;

    SettleAccountChanges(
            AccountProvider accounts, AccountChanges changes, AccountChangeWriter writer, OpenSessions webSessions) {
        this.accounts = accounts;
        this.changes = changes;
        this.writer = writer;
        this.webSessions = webSessions;
    }

    @Override
    public void settleAll() {
        List<CredentialChange> fresh;
        try {
            fresh = undecided(accounts.credentialChanges(oldest()));
        } catch (BusinessException unavailable) {
            LOG.warn("Keycloak no respondió: los cambios de cuenta se aplican en la vuelta siguiente");
            return;
        }
        Set<UUID> people = Stream.concat(
                        changes.pending().stream().map(Pending::keycloakSub),
                        fresh.stream().map(CredentialChange::keycloakSub))
                .collect(Collectors.toCollection(LinkedHashSet::new));
        for (UUID person : people) {
            try {
                settle(
                        person,
                        fresh.stream()
                                .filter(change -> change.keycloakSub().equals(person))
                                .toList());
            } catch (RuntimeException failure) {
                // Queda para la vuelta siguiente; una cuenta con problemas no detiene a las demás
                LOG.warn("Falta terminar un cambio de la cuenta {}: se reintenta", person, failure);
            }
        }
    }

    /**
     * Los de una persona, antes de responderle.
     *
     * @throws BusinessException {@code IDENTITY_PROVIDER_UNAVAILABLE} si algo queda por terminar
     */
    void settle(UUID keycloakSub) {
        settle(keycloakSub, undecided(accounts.credentialChanges(keycloakSub, oldest())));
    }

    private void settle(UUID keycloakSub, List<CredentialChange> fresh) {
        finishPending(keycloakSub);
        for (CredentialChange change : fresh) {
            List<ConnectedPhone> phones =
                    change.kind() == CredentialKind.PHONE ? accounts.phones(keycloakSub) : List.of();
            writer.decide(change, phones, clientOf(change));
            // También si lo decidió otro: el siguiente necesita que este haya terminado
            finishPending(keycloakSub);
        }
    }

    private void finishPending(UUID keycloakSub) {
        for (Pending pending : changes.pending(keycloakSub)) {
            if (pending.closesAll()) {
                accounts.closeSessions(keycloakSub);
            }
            pending.phonesToRemove().forEach(phone -> accounts.removePhone(keycloakSub, phone));
            changes.markApplied(pending.eventId(), Instant.now());
        }
    }

    private List<CredentialChange> undecided(List<CredentialChange> found) {
        if (found.isEmpty()) {
            return found;
        }
        Set<UUID> decided =
                changes.decided(found.stream().map(CredentialChange::eventId).toList());
        return found.stream()
                .filter(change -> !decided.contains(change.eventId()))
                .toList();
    }

    /** El navegador, si esa sesión todavía está abierta (R30). Es solo para el historial: sin él, el cambio se aplica. */
    private String clientOf(CredentialChange change) {
        if (change.fromApp()) {
            return "App";
        }
        List<OpenSession> open;
        try {
            open = webSessions.of(change.keycloakSub());
        } catch (RuntimeException unavailable) {
            LOG.warn("No se pudo leer desde qué navegador cambió su cuenta {}", change.keycloakSub(), unavailable);
            return null;
        }
        return open.stream()
                .filter(session ->
                        session.sessionId() != null && session.sessionId().equals(change.sessionId()))
                .map(OpenSession::client)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);
    }

    private static Instant oldest() {
        return Instant.now().minus(REMEMBERED);
    }
}
