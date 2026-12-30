package com.techstore.identity.domain.device;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Lo que se elige al generar el código y el equipo conserva: para cambiarlo se quita y se registra otra vez.
 *
 * @param branchName el de ese momento
 * @param ownerId de quién es; solo con {@link DeviceUse#CELULAR}
 */
public record DeviceAssignment(UUID branchId, String branchName, DeviceUse use, DeviceName name, UUID ownerId) {

    public DeviceAssignment {
        Objects.requireNonNull(branchId);
        Objects.requireNonNull(use);
        Objects.requireNonNull(name);
        requireOwnerOnlyForAPhone(use, ownerId);
    }

    /** Con esto se avisa junto al campo antes de buscar nada en la base (FR-033). */
    public static void requireOwnerOnlyForAPhone(DeviceUse use, UUID ownerId) {
        if (use == DeviceUse.CELULAR && ownerId == null) {
            throw invalidOwner("REQUIRED", "Elige de quién es el celular.");
        }
        if (use != DeviceUse.CELULAR && ownerId != null) {
            throw invalidOwner("NOT_ALLOWED", "Solo el celular de una persona lleva dueño.");
        }
    }

    private static BusinessException invalidOwner(String code, String message) {
        return BusinessException.invalid(List.of(new FieldError("ownerId", code, message)));
    }

    /** «Caja 3, Centro»: así se lee en el historial (FR-012). */
    public String label() {
        return name.value() + ", " + branchName;
    }
}
