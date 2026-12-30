package com.techstore.identity.application;

import com.techstore.identity.api.AppDevice;
import com.techstore.identity.api.events.DeviceChanged.Kind;
import com.techstore.identity.application.port.in.RegisterDeviceUseCase;
import com.techstore.identity.application.port.out.CodeSeal;
import com.techstore.identity.application.port.out.CurrentDevice;
import com.techstore.identity.application.port.out.DeviceCodeAttempts;
import com.techstore.identity.application.port.out.DeviceCodeStore;
import com.techstore.identity.application.port.out.DeviceStore;
import com.techstore.identity.application.port.out.DeviceStore.StoredDevice;
import com.techstore.identity.domain.device.CodeBrake;
import com.techstore.identity.domain.device.CodeText;
import com.techstore.identity.domain.device.Device;
import com.techstore.identity.domain.device.DeviceKey;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Registra el equipo que usa un código.
 *
 * <p>Se bloquea siempre en el mismo orden (el freno del equipo, el código y el freno de todos): así, muchos intentos a
 * la vez pasan de a uno y no se traban entre sí. El intento incorrecto se guarda aunque la respuesta sea un error.
 */
@Service
class RegisterDevice implements RegisterDeviceUseCase {

    private static final Logger LOG = LoggerFactory.getLogger(RegisterDevice.class);

    private final CurrentDevice current;
    private final DeviceCodeAttempts attempts;
    private final DeviceCodeStore codes;
    private final DeviceStore devices;
    private final CodeSeal seal;
    private final DeviceViews views;
    private final DeviceEvents events;

    RegisterDevice(
            CurrentDevice current,
            DeviceCodeAttempts attempts,
            DeviceCodeStore codes,
            DeviceStore devices,
            CodeSeal seal,
            DeviceViews views,
            DeviceEvents events) {
        this.current = current;
        this.attempts = attempts;
        this.codes = codes;
        this.devices = devices;
        this.seal = seal;
        this.views = views;
        this.events = events;
    }

    @Override
    @Transactional(noRollbackFor = BusinessException.class)
    public Registration execute(RegisterDeviceCommand command) {
        AppDevice caller = current.get().orElseThrow();
        if (caller.id() == null) {
            // Antes de guardar nada: con el freno puesto, crear claves no llena la tabla
            requireNoWait(attempts.find(caller.keyId()));
        }
        CodeBrake brake = attempts.lock(caller.keyId(), Instant.now());
        Optional<StoredDevice> known = devices.findByKeyId(caller.keyId());
        if (known.isPresent()) {
            attempts.forget(caller.keyId());
            return new Registration(views.mine(known.get().device()), false);
        }
        requireNoWait(Optional.of(brake));

        Device device = CodeText.normalize(command.code())
                .flatMap(code -> codes.lockBySeal(seal.of(code)))
                // La hora se toma con el código ya bloqueado: pudo vencer mientras se esperaba
                .flatMap(code -> code.use(DeviceKey.of(caller.publicKey()), command.model(), Instant.now()))
                .orElseThrow(() -> wrongCode(caller.keyId(), brake));
        devices.insert(device);
        codes.markUsed(device.id(), device.registeredAt());
        attempts.forget(caller.keyId());
        events.publish(
                Kind.REGISTERED,
                device.id(),
                device.assignment(),
                new Actor(null, "Equipo por registrar", Actor.Channel.APP, device.model()),
                device.registeredAt(),
                List.of(new FieldChange("Estado", null, device.status().label())));
        return new Registration(views.mine(device), true);
    }

    /** Este intento no se cuenta: ni siquiera se mira el código. */
    private void requireNoWait(Optional<CodeBrake> mine) {
        Instant now = Instant.now();
        Optional<Duration> wait = Stream.concat(mine.stream(), attempts.find(DeviceCodeAttempts.EVERYONE).stream())
                .flatMap(brake -> brake.waitAt(now).stream())
                .max(Comparator.naturalOrder());
        if (wait.isPresent()) {
            throw BusinessException.tooMany("DEVICE_CODE_WAIT", wait.get());
        }
    }

    /** La misma respuesta para toda causa: no se ayuda a quien prueba códigos (CU-08-E6). */
    private BusinessException wrongCode(String keyId, CodeBrake mine) {
        Instant now = Instant.now();
        attempts.save(keyId, mine.wrongFromDevice(now));
        CodeBrake before = attempts.lock(DeviceCodeAttempts.EVERYONE, now);
        CodeBrake after = before.wrongFromAnyone(now);
        attempts.save(DeviceCodeAttempts.EVERYONE, after);
        if (after.reachesWarning()) {
            LOG.warn(
                    "Van {} códigos incorrectos en 15 minutos: alguien puede estar probando códigos", after.failures());
        }
        if (before.waitAt(now).isEmpty() && after.waitAt(now).isPresent()) {
            LOG.warn(
                    "Van {} códigos incorrectos en 15 minutos: no se registran equipos hasta {}",
                    after.failures(),
                    after.blockedUntil());
        }
        return new BusinessException(ErrorKind.CONFLICT, "DEVICE_CODE_INVALID");
    }
}
