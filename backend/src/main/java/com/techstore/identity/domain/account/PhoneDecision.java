package com.techstore.identity.domain.account;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Qué se hace con un celular recién conectado. Se decide una vez: después solo se cumple (R22).
 *
 * @param connected el que queda, o vacío si se quitó el nuevo
 * @param closesSessions si se cierran las demás; al quitar uno sin permiso, todas
 */
public record PhoneDecision(
        AccountChangeResult result, Optional<ConnectedPhone> connected, List<UUID> toRemove, boolean closesSessions) {

    public PhoneDecision {
        toRemove = List.copyOf(toRemove);
    }

    /**
     * Keycloak avisa que se conectó un celular, pero no dice cuál: es el último creado hasta ese momento. Los de después
     * tienen su propio aviso.
     *
     * @param mustUseTheCode quien está obligado conecta el primero al ingresar, sin pasar por Mi cuenta
     * @param phones los que tiene ahora
     * @param at cuándo se conectó
     */
    public static PhoneDecision of(
            Optional<PhoneChange> permit,
            boolean mustUseTheCode,
            List<ConnectedPhone> phones,
            String sessionId,
            Instant at) {
        List<ConnectedPhone> known = phones.stream()
                .filter(phone -> !phone.connectedAt().isAfter(at))
                .sorted(Comparator.comparing(ConnectedPhone::connectedAt))
                .toList();
        Optional<ConnectedPhone> fresh = known.isEmpty()
                ? Optional.empty()
                : Optional.of(known.getLast()).filter(phone -> isFresh(phone, at));
        List<UUID> previous = known.stream()
                .filter(phone -> !fresh.equals(Optional.of(phone)))
                .map(ConnectedPhone::id)
                .toList();
        boolean allowed =
                permit.filter(granted -> granted.covers(sessionId, at)).isPresent()
                        || mustUseTheCode && previous.isEmpty();
        if (fresh.isEmpty() || !allowed) {
            return new PhoneDecision(
                    AccountChangeResult.PHONE_DISCARDED,
                    Optional.empty(),
                    fresh.map(ConnectedPhone::id).stream().toList(),
                    !previous.isEmpty());
        }
        return new PhoneDecision(
                previous.isEmpty() ? AccountChangeResult.PHONE_CONNECTED : AccountChangeResult.PHONE_CHANGED,
                fresh,
                previous,
                !previous.isEmpty());
    }

    /** Keycloak lo crea milisegundos antes de avisar (medido: 9 y 32). */
    private static boolean isFresh(ConnectedPhone phone, Instant at) {
        return phone.connectedAt().isAfter(at.minusSeconds(5));
    }
}
