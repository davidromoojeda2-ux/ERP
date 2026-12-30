package com.techstore.identity.application.port.in;

import com.techstore.identity.domain.device.DeviceUse;
import java.util.List;
import java.util.UUID;

/**
 * Lo que un equipo sabe de sí mismo.
 *
 * @param approved si ya puede trabajar
 * @param words las tres para compararlas con la web, o {@code null} si ya se aprobó
 */
public record MyDevice(UUID id, String name, String branchName, DeviceUse use, boolean approved, List<String> words) {

    public MyDevice {
        words = words == null ? null : List.copyOf(words);
    }

    /** Sin las palabras (FR-032). */
    @Override
    public String toString() {
        return "MyDevice[" + id + "]";
    }
}
