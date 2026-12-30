package com.techstore.identity.application;

import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.api.events.DeviceChanged.Kind;
import com.techstore.identity.application.port.in.CancelDeviceCodeUseCase;
import com.techstore.identity.application.port.out.DeviceCodeStore;
import com.techstore.identity.domain.device.DeviceCode;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.event.Actor;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Anula un código. Si ya no servía, no hay nada que hacer; si un equipo lo usó, se decide sobre el equipo. */
@Service
class CancelDeviceCode implements CancelDeviceCodeUseCase {

    private final DeviceCodeStore codes;
    private final CurrentAuthorization current;
    private final DeviceEvents events;
    private final Actors actors;

    CancelDeviceCode(DeviceCodeStore codes, CurrentAuthorization current, DeviceEvents events, Actors actors) {
        this.codes = codes;
        this.current = current;
        this.events = events;
        this.actors = actors;
    }

    @Override
    @Transactional
    public void execute(UUID codeId) {
        DeviceCode code = codes.lock(codeId)
                .orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "DEVICE_CODE_NOT_FOUND"));
        if (!current.get().allowsIn(code.assignment().branchId(), IdentityPermissions.DEVICE_CREATE)) {
            throw new BusinessException(ErrorKind.FORBIDDEN, "OUTSIDE_BRANCHES");
        }
        if (code.usedAt() != null) {
            throw new BusinessException(ErrorKind.CONFLICT, "DEVICE_CODE_USED");
        }
        Instant now = Instant.now();
        if (code.isValid(now)) {
            Actor actor = actors.person();
            codes.cancel(codeId, actor.userId(), now);
            events.publish(Kind.CODE_CANCELLED, codeId, code.assignment(), actor, now, List.of());
        }
    }
}
