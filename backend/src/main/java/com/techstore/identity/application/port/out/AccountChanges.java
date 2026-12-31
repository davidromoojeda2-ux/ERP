package com.techstore.identity.application.port.out;

import com.techstore.identity.application.port.out.AccountProvider.CredentialChange;
import com.techstore.identity.domain.account.AccountChangeResult;
import com.techstore.identity.domain.account.PhoneChange;
import com.techstore.identity.domain.account.SessionCutoff;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Lo que cada persona cambió en su cuenta y el permiso para conectar un celular (specs/009, R19, R20 y R22). */
public interface AccountChanges {

    record Person(UUID id, String displayName, SessionCutoff cutoff) {}

    /**
     * Un cambio decidido al que le falta terminar en Keycloak.
     *
     * @param closesAll si además hay que cerrar todas sus sesiones
     */
    record Pending(UUID eventId, UUID keycloakSub, List<UUID> phonesToRemove, boolean closesAll) {

        public Pending {
            phonesToRemove = List.copyOf(phonesToRemove);
        }
    }

    /** De estos avisos, los que ya se decidieron. */
    Set<UUID> decided(Collection<UUID> eventIds);

    /** Dentro de una transacción: otro cambio de la misma persona espera a que termine. */
    Optional<Person> lock(UUID keycloakSub);

    /**
     * @param phonesToRemove los que falta borrar en Keycloak
     * @param appliedAt {@code null} si falta algo en Keycloak
     * @return {@code false} si otro lo decidió antes
     */
    boolean save(
            CredentialChange change,
            UUID userId,
            AccountChangeResult result,
            List<UUID> phonesToRemove,
            Instant appliedAt);

    /** Lo que falta de todos, del más antiguo al más nuevo. */
    List<Pending> pending();

    List<Pending> pending(UUID keycloakSub);

    void markApplied(UUID eventId, Instant now);

    /** Lo que cambió esa persona desde entonces, del más antiguo al más nuevo. */
    List<AccountChangeResult> since(UUID userId, Instant from);

    /** Si el último celular que conectó fue en esa sesión de Keycloak. */
    boolean connectedPhone(UUID userId, String sessionId);

    void saveCutoff(UUID userId, SessionCutoff cutoff);

    /** @param connectedAt {@code null} si se quedó sin celular */
    void savePhone(UUID userId, Instant connectedAt);

    /** Se queda sin celular porque apagó el código: sus ingresos hasta ahora ya no cuentan como hechos con él. */
    void turnOffCode(UUID userId, Instant now);

    Optional<PhoneChange> permit(UUID userId);

    /** Reemplaza el que tuviera. */
    void grant(UUID userId, PhoneChange permit);

    void forgetPermit(UUID userId);
}
