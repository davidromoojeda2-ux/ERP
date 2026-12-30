package com.techstore.identity.application.port.out;

import com.techstore.identity.application.port.in.DeviceView.Step;
import com.techstore.identity.domain.device.Device;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Equipos registrados. Nunca se borran (RN-27). */
public interface DeviceStore {

    /**
     * Un equipo con los nombres de las personas en este momento.
     *
     * @param ownerName {@code null} si no es el celular de una persona
     * @param decidedByName {@code null} mientras espera
     * @param removed {@code null} si no se quitó
     */
    record StoredDevice(
            Device device,
            Instant lastSeenAt,
            String ownerName,
            String createdByName,
            String decidedByName,
            Step removed,
            String removalReason) {}

    /** Por la huella de su clave. */
    Optional<StoredDevice> findByKeyId(String keyId);

    Optional<StoredDevice> find(UUID deviceId);

    /** Primero los que esperan aprobación, luego los que tienen acceso y al final los demás; cada grupo, por nombre. */
    List<StoredDevice> page(Collection<UUID> branchIds, int page, int size);

    int count(Collection<UUID> branchIds);

    /** Si lo tiene un equipo de esa sucursal que espera o que tiene acceso. */
    boolean isNameTaken(UUID branchId, String nameKey);

    void insert(Device device);

    /** @return {@code false} si otra persona decidió antes: no cambia nada */
    boolean saveDecision(Device decided);

    void markSeen(UUID deviceId, Instant now);
}
