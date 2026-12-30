package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.in.DeviceView;
import com.techstore.identity.application.port.in.DeviceView.Action;
import com.techstore.identity.application.port.in.DeviceView.Named;
import com.techstore.identity.application.port.in.DeviceView.State;
import com.techstore.identity.application.port.in.DeviceView.Step;
import com.techstore.identity.application.port.in.MyDevice;
import com.techstore.identity.application.port.out.DeviceStore.StoredDevice;
import com.techstore.identity.domain.device.Device;
import com.techstore.identity.domain.device.DevicePresence;
import com.techstore.identity.domain.device.DeviceStatus;
import com.techstore.identity.domain.user.PasswordWords;
import java.time.Instant;
import java.util.List;
import org.springframework.stereotype.Service;

/** Cómo se muestra un equipo. Sus tres palabras salen de su clave y solo se ven mientras espera (FR-005). */
@Service
class DeviceViews {

    private final PasswordWords words = PasswordWords.load();

    /** Lo que ve el propio equipo; si ya no tiene acceso, se le dice. */
    MyDevice mine(Device device) {
        if (device.status().isFinal()) {
            throw DeviceDenied.removed();
        }
        return new MyDevice(
                device.id(),
                device.assignment().name().value(),
                device.assignment().branchName(),
                device.assignment().use(),
                device.status() == DeviceStatus.ACTIVO,
                words(device));
    }

    /** @param viewer decide las acciones que se le ofrecen */
    DeviceView detail(StoredDevice stored, AuthorizationContext viewer) {
        Device device = stored.device();
        boolean canDecide = device.status() == DeviceStatus.POR_APROBAR
                && viewer.allowsIn(device.assignment().branchId(), IdentityPermissions.DEVICE_APPROVE);
        return new DeviceView(
                device.id(),
                device.assignment().name().value(),
                branch(device),
                device.assignment().use(),
                state(stored, Instant.now()),
                device.model(),
                stored.ownerName() == null
                        ? null
                        : new Named(device.assignment().ownerId(), stored.ownerName()),
                words(device),
                stored.lastSeenAt(),
                new Step(stored.createdByName(), device.codeCreatedAt()),
                device.registeredAt(),
                device.decidedAt() == null ? null : new Step(stored.decidedByName(), device.decidedAt()),
                stored.removed(),
                stored.removalReason(),
                canDecide ? List.of(Action.APPROVE, Action.REJECT) : List.of());
    }

    static Named branch(Device device) {
        return new Named(device.assignment().branchId(), device.assignment().branchName());
    }

    static State state(StoredDevice stored, Instant now) {
        DeviceStatus status = stored.device().status();
        return switch (status) {
            case POR_APROBAR -> State.PENDING;
            case ACTIVO -> DevicePresence.isOffline(status, stored.lastSeenAt(), now) ? State.OFFLINE : State.ACTIVE;
            case RECHAZADO -> State.REJECTED;
            case QUITADO -> State.REMOVED;
        };
    }

    private List<String> words(Device device) {
        return device.status() == DeviceStatus.POR_APROBAR ? device.key().words(words) : null;
    }
}
