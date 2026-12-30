package com.techstore.identity.domain.device;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/**
 * Un equipo registrado y los pasos que puede dar (FR-005, FR-006).
 *
 * @param createdBy quién generó su código
 * @param decidedBy quién lo aprobó o lo rechazó; {@code null} mientras espera
 */
public record Device(
        UUID id,
        DeviceAssignment assignment,
        String model,
        DeviceKey key,
        DeviceStatus status,
        UUID createdBy,
        Instant codeCreatedAt,
        Instant registeredAt,
        UUID decidedBy,
        Instant decidedAt) {

    /** @return vacío si ya se había decidido: vale la primera decisión */
    public Optional<Device> approve(UUID by, Instant now) {
        return decide(DeviceStatus.ACTIVO, by, now);
    }

    /** @return vacío si ya se había decidido: vale la primera decisión */
    public Optional<Device> reject(UUID by, Instant now) {
        return decide(DeviceStatus.RECHAZADO, by, now);
    }

    private Optional<Device> decide(DeviceStatus decision, UUID by, Instant now) {
        return status == DeviceStatus.POR_APROBAR
                ? Optional.of(new Device(
                        id, assignment, model, key, decision, createdBy, codeCreatedAt, registeredAt, by, now))
                : Optional.empty();
    }
}
