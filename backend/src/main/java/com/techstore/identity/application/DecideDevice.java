package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.api.events.DeviceChanged.Kind;
import com.techstore.identity.application.port.in.DecideDeviceUseCase;
import com.techstore.identity.application.port.in.DeviceView;
import com.techstore.identity.application.port.out.DeviceStore;
import com.techstore.identity.application.port.out.DeviceStore.StoredDevice;
import com.techstore.identity.domain.device.Device;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** De dos decisiones a la vez vale la primera; la segunda recibe quién decidió y cuándo (FR-006). */
@Service
class DecideDevice implements DecideDeviceUseCase {

    /** {@link Device#approve} o {@link Device#reject}. */
    private interface Decision {
        Optional<Device> on(Device device, UUID by, Instant now);
    }

    private final CurrentAuthorization current;
    private final DeviceStore devices;
    private final DeviceViews views;
    private final DeviceEvents events;
    private final Actors actors;

    DecideDevice(
            CurrentAuthorization current, DeviceStore devices, DeviceViews views, DeviceEvents events, Actors actors) {
        this.current = current;
        this.devices = devices;
        this.views = views;
        this.events = events;
        this.actors = actors;
    }

    @Override
    @Transactional
    public DeviceView approve(UUID deviceId) {
        return decide(deviceId, Kind.APPROVED, Device::approve);
    }

    @Override
    @Transactional
    public DeviceView reject(UUID deviceId) {
        return decide(deviceId, Kind.REJECTED, Device::reject);
    }

    private DeviceView decide(UUID deviceId, Kind kind, Decision decision) {
        Device device = find(deviceId).device();
        AuthorizationContext context = current.get();
        if (!context.allowsIn(device.assignment().branchId(), IdentityPermissions.DEVICE_APPROVE)) {
            throw new BusinessException(ErrorKind.FORBIDDEN, "OUTSIDE_BRANCHES");
        }
        Actor actor = actors.person();
        Instant now = Instant.now();
        Device decided = decision.on(device, actor.userId(), now)
                .filter(devices::saveDecision)
                .orElseThrow(() -> alreadyDecided(deviceId));
        events.publish(
                kind,
                deviceId,
                decided.assignment(),
                actor,
                now,
                List.of(new FieldChange(
                        "Estado", device.status().label(), decided.status().label())));
        return views.detail(find(deviceId), context);
    }

    private BusinessException alreadyDecided(UUID deviceId) {
        StoredDevice stored = find(deviceId);
        return BusinessException.changedByOther(
                "DEVICE_ALREADY_DECIDED",
                stored.decidedByName(),
                stored.device().decidedAt());
    }

    private StoredDevice find(UUID deviceId) {
        return devices.find(deviceId).orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "DEVICE_NOT_FOUND"));
    }
}
