package com.techstore.identity.application.port.in;

import com.techstore.identity.application.port.in.DeviceView.Named;
import com.techstore.identity.application.port.in.DeviceView.State;
import com.techstore.identity.domain.device.DeviceUse;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Lista y ficha de los equipos de sus sucursales (FR-007, CU-08-E10). */
public interface ViewDevicesUseCase {

    /** @param ownerName de quién es el celular, o {@code null} */
    record DeviceRow(
            UUID id, String name, Named branch, DeviceUse use, State state, String ownerName, Instant lastSeenAt) {}

    record DevicePage(List<DeviceRow> items, int page, int size, int total) {

        public DevicePage {
            items = List.copyOf(items);
        }
    }

    /** Primero los que esperan aprobación y al final los que no tienen acceso. */
    @PreAuthorize("hasPermission(null, 'device:view')")
    DevicePage list(int page, int size);

    @PreAuthorize("hasPermission(null, 'device:view')")
    DeviceView get(UUID deviceId);
}
