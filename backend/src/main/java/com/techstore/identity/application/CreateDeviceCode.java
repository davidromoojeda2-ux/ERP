package com.techstore.identity.application;

import com.techstore.identity.api.events.DeviceChanged.Kind;
import com.techstore.identity.application.port.in.CreateDeviceCodeUseCase;
import com.techstore.identity.application.port.in.ListDeviceOwnersUseCase.DeviceOwner;
import com.techstore.identity.application.port.out.CodeSeal;
import com.techstore.identity.application.port.out.DeviceCodeStore;
import com.techstore.identity.application.port.out.DeviceStore;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.device.CodeText;
import com.techstore.identity.domain.device.DeviceAssignment;
import com.techstore.identity.domain.device.DeviceCode;
import com.techstore.identity.domain.device.DeviceName;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Genera un código. Bloquear la sucursal deja pasar de a una persona: dos no pueden reservar el mismo nombre a la vez,
 * ni contra un equipo ni contra otro código (data-model.md, «Concurrencia»).
 */
@Service
class CreateDeviceCode implements CreateDeviceCodeUseCase {

    private final DeviceCodeStore codes;
    private final DeviceStore devices;
    private final CodeSeal seal;
    private final DeviceEvents events;
    private final Actors actors;
    private final SecureRandom random = new SecureRandom();

    CreateDeviceCode(DeviceCodeStore codes, DeviceStore devices, CodeSeal seal, DeviceEvents events, Actors actors) {
        this.codes = codes;
        this.devices = devices;
        this.seal = seal;
        this.events = events;
        this.actors = actors;
    }

    @Override
    @Transactional
    public CreatedDeviceCode execute(CreateDeviceCodeCommand command) {
        DeviceName name = DeviceName.of(command.name());
        DeviceAssignment.requireOwnerOnlyForAPhone(command.use(), command.ownerId());
        Branch branch = codes.lockBranch(command.branchId())
                .filter(Branch::isActive)
                .orElseThrow(() -> conflict("BRANCH_INACTIVE"));
        DeviceOwner owner = command.ownerId() == null ? null : owner(command.ownerId(), branch.id());
        DeviceAssignment assignment =
                new DeviceAssignment(branch.id(), branch.name(), command.use(), name, command.ownerId());
        Actor actor = actors.person();
        Instant now = Instant.now();

        // Antes de buscar el nombre: si un equipo está usando el código anterior, aquí se espera a que termine
        cancelPrevious(assignment, actor, now);
        if (devices.isNameTaken(branch.id(), name.key())) {
            throw conflict("DEVICE_NAME_TAKEN");
        }
        DeviceCode code = DeviceCode.create(assignment, actor.userId(), now);
        String text = CodeText.random(random);
        codes.insert(code, seal.of(text));
        events.publish(Kind.CODE_CREATED, code.id(), assignment, actor, now, changes(assignment, owner));
        return new CreatedDeviceCode(code.id(), text, code.expiresAt());
    }

    private DeviceOwner owner(UUID ownerId, UUID branchId) {
        return codes.findOwner(ownerId, branchId).orElseThrow(() -> conflict("DEVICE_OWNER_NOT_ALLOWED"));
    }

    /** Uno que ya venció también se anula, pero no cambió nada para nadie: no va al historial. */
    private void cancelPrevious(DeviceAssignment assignment, Actor actor, Instant now) {
        codes.cancelOpen(assignment.branchId(), assignment.name().key(), actor.userId(), now)
                .filter(previous -> previous.isValid(now))
                .ifPresent(previous -> events.publish(
                        Kind.CODE_CANCELLED, previous.id(), previous.assignment(), actor, now, List.of()));
    }

    private static List<FieldChange> changes(DeviceAssignment assignment, DeviceOwner owner) {
        List<FieldChange> changes = new ArrayList<>();
        changes.add(new FieldChange("Uso", null, assignment.use().label()));
        if (owner != null) {
            changes.add(new FieldChange("Persona", null, owner.name()));
        }
        return changes;
    }

    private static BusinessException conflict(String code) {
        return new BusinessException(ErrorKind.CONFLICT, code);
    }
}
