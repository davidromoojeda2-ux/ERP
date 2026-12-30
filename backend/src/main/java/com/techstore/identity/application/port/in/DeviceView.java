package com.techstore.identity.application.port.in;

import com.techstore.identity.domain.device.DeviceUse;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Ficha de un equipo (FR-007).
 *
 * @param owner de quién es el celular, o {@code null}
 * @param words solo mientras espera aprobación; si no, {@code null}
 * @param decided quién lo aprobó o rechazó, o {@code null}
 * @param removed quién lo quitó, o {@code null}
 * @param allowedActions lo que quien mira puede hacer ahora
 */
public record DeviceView(
        UUID id,
        String name,
        Named branch,
        DeviceUse use,
        State state,
        String model,
        Named owner,
        List<String> words,
        Instant lastSeenAt,
        Step codeCreated,
        Instant registeredAt,
        Step decided,
        Step removed,
        String removalReason,
        List<Action> allowedActions) {

    public record Named(UUID id, String name) {}

    /** Quién dio un paso y cuándo. */
    public record Step(String by, Instant at) {}

    /** El guardado, más {@code OFFLINE}, que se calcula al leer. */
    public enum State {
        PENDING,
        ACTIVE,
        OFFLINE,
        REJECTED,
        REMOVED
    }

    public enum Action {
        APPROVE,
        REJECT
    }

    public DeviceView {
        words = words == null ? null : List.copyOf(words);
        allowedActions = List.copyOf(allowedActions);
    }

    /** Sin las palabras (FR-032). */
    @Override
    public String toString() {
        return "DeviceView[" + id + "]";
    }
}
