package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.in.DeviceView;
import com.techstore.identity.application.port.in.ViewDevicesUseCase;
import com.techstore.identity.application.port.out.DeviceStore;
import com.techstore.identity.application.port.out.DeviceStore.StoredDevice;
import com.techstore.identity.domain.device.Device;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** Cada quien ve solo los equipos de las sucursales donde tiene el permiso (CU-08-E10). */
@Service
class ViewDevices implements ViewDevicesUseCase {

    private final CurrentAuthorization current;
    private final DeviceStore devices;
    private final DeviceViews views;

    ViewDevices(CurrentAuthorization current, DeviceStore devices, DeviceViews views) {
        this.current = current;
        this.devices = devices;
        this.views = views;
    }

    @Override
    public DevicePage list(int page, int size) {
        Set<UUID> branches = current.get().branchesWith(IdentityPermissions.DEVICE_VIEW);
        Instant now = Instant.now();
        List<DeviceRow> rows = devices.page(branches, page, size).stream()
                .map(stored -> row(stored, now))
                .toList();
        return new DevicePage(rows, page, size, devices.count(branches));
    }

    @Override
    public DeviceView get(UUID deviceId) {
        AuthorizationContext context = current.get();
        return devices.find(deviceId)
                .filter(stored ->
                        context.allowsIn(stored.device().assignment().branchId(), IdentityPermissions.DEVICE_VIEW))
                .map(stored -> views.detail(stored, context))
                .orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "DEVICE_NOT_FOUND"));
    }

    private static DeviceRow row(StoredDevice stored, Instant now) {
        Device device = stored.device();
        return new DeviceRow(
                device.id(),
                device.assignment().name().value(),
                DeviceViews.branch(device),
                device.assignment().use(),
                DeviceViews.state(stored, now),
                stored.ownerName(),
                stored.lastSeenAt());
    }
}
