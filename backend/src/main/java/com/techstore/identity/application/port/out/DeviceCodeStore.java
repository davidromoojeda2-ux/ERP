package com.techstore.identity.application.port.out;

import com.techstore.identity.application.port.in.ListDeviceOwnersUseCase.DeviceOwner;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.device.DeviceCode;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Códigos de registro y lo que hace falta para generarlos. */
public interface DeviceCodeStore {

    /** Hasta que termine la transacción, nadie más genera un código en esa sucursal (data-model.md, «Concurrencia»). */
    Optional<Branch> lockBranch(UUID branchId);

    /** La persona, si está activa y tiene un perfil activo en esa sucursal. */
    Optional<DeviceOwner> findOwner(UUID userId, UUID branchId);

    /** Por nombre. @param text parte del nombre como {@code SearchKey}, o {@code null} */
    List<DeviceOwner> owners(UUID branchId, String text, int max);

    /**
     * Anula el de ese nombre que no se usó ni se anuló, también si ya venció. Espera a un equipo que lo esté usando.
     *
     * @return como estaba antes de anularlo
     */
    Optional<DeviceCode> cancelOpen(UUID branchId, String nameKey, UUID by, Instant now);

    /** @param seal de {@link CodeSeal} */
    void insert(DeviceCode code, byte[] seal);

    Optional<DeviceCode> lock(UUID codeId);

    /** El que no se usó ni se anuló, si su sucursal sigue abierta. */
    Optional<DeviceCode> lockBySeal(byte[] seal);

    void cancel(UUID codeId, UUID by, Instant now);

    void markUsed(UUID codeId, Instant now);
}
