package com.techstore.identity.domain.device;

import com.techstore.shared.id.Uuid7;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/**
 * Permiso para registrar un equipo, y solo uno (FR-002). El texto del código no está aquí: se muestra una vez y no se
 * guarda.
 *
 * @param usedAt {@code null} si ningún equipo lo usó
 * @param cancelledAt {@code null} si no se anuló, a mano o por generar otro igual
 */
public record DeviceCode(
        UUID id,
        DeviceAssignment assignment,
        UUID createdBy,
        Instant createdAt,
        Instant expiresAt,
        Instant usedAt,
        Instant cancelledAt) {

    private static final Duration LIFE = Duration.ofMinutes(15);

    public static DeviceCode create(DeviceAssignment assignment, UUID createdBy, Instant now) {
        return new DeviceCode(Uuid7.next(), assignment, createdBy, now, now.plus(LIFE), null, null);
    }

    public boolean isValid(Instant now) {
        return usedAt == null && cancelledAt == null && now.isBefore(expiresAt);
    }

    /**
     * El equipo que nace de este código, por aprobar y con su mismo id (research R5).
     *
     * @param model lo que el equipo dice que es: solo para mostrar
     * @return vacío si el código ya no sirve
     */
    public Optional<Device> use(DeviceKey key, String model, Instant now) {
        return isValid(now)
                ? Optional.of(new Device(
                        id,
                        assignment,
                        model.strip(),
                        key,
                        DeviceStatus.POR_APROBAR,
                        createdBy,
                        createdAt,
                        now,
                        null,
                        null))
                : Optional.empty();
    }
}
