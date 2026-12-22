package com.techstore.identity.application;

import com.techstore.identity.api.events.Actor;
import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.api.events.UserAccountChanged;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.application.port.out.UserPhoneStore;
import com.techstore.identity.domain.user.TemporaryPassword;
import com.techstore.shared.id.Uuid7;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Guarda la recuperación de un Administrador y su registro en la misma transacción, sin la contraseña (FR-021). */
@Service
class AdministratorRecoveryWriter {

    private final UserAccountStore accounts;
    private final UserPhoneStore phones;
    private final AccessChange accessChange;
    private final ApplicationEventPublisher events;

    AdministratorRecoveryWriter(
            UserAccountStore accounts,
            UserPhoneStore phones,
            AccessChange accessChange,
            ApplicationEventPublisher events) {
        this.accounts = accounts;
        this.phones = phones;
        this.accessChange = accessChange;
        this.events = events;
    }

    @Transactional
    void record(Account administrator, TemporaryPassword password) {
        accessChange.lockAsTechnicalTeam();
        Instant now = Instant.now();
        accounts.saveTemporaryPassword(administrator.id(), password.issuedAt(), password.expiresAt());
        phones.clearPhoneAndCloseSessions(administrator.id(), null, now);
        List<FieldChange> changes = new ArrayList<>();
        changes.add(new FieldChange("Contraseña", null, "Temporal"));
        if (administrator.phoneConnected()) {
            changes.add(new FieldChange("Celular", "Conectado", null));
        }
        events.publishEvent(new UserAccountChanged(
                Uuid7.next(),
                now,
                Actor.technicalTeam(),
                administrator.id(),
                administrator.data().displayName(),
                UserAccountChanged.Kind.RECOVERED,
                null,
                changes));
    }
}
