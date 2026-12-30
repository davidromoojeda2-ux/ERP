package com.techstore.identity.domain.device;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * Cuántos códigos incorrectos van y hasta cuándo hay que esperar (FR-004, research R6).
 *
 * @param failures seguidos, en el de un equipo; los de la ventana, en el de todos
 * @param windowStartedAt en el de un equipo, la hora del último incorrecto
 * @param blockedUntil {@code null} si no hay que esperar
 */
public record CodeBrake(int failures, Instant windowStartedAt, Instant blockedUntil) {

    private static final int MAX_FROM_DEVICE = 5;
    private static final int MAX_FROM_ANYONE = 3_000;
    private static final int WARNING_FROM_ANYONE = 500;
    private static final Duration WAIT = Duration.ofMinutes(15);

    public static CodeBrake start(Instant now) {
        return new CodeBrake(0, now, null);
    }

    /** Cuánto falta, o vacío si ya puede intentarlo. */
    public Optional<Duration> waitAt(Instant now) {
        return blockedUntil != null && now.isBefore(blockedUntil)
                ? Optional.of(Duration.between(now, blockedUntil))
                : Optional.empty();
    }

    /** Si con este incorrecto de cualquiera toca avisar al equipo técnico: una vez por ventana, sin detener a nadie. */
    public boolean reachesWarning() {
        return failures == WARNING_FROM_ANYONE;
    }

    /** Otro incorrecto del mismo equipo. Después de esperar, la cuenta empieza otra vez. */
    public CodeBrake wrongFromDevice(Instant now) {
        int count = blockedUntil == null ? failures + 1 : 1;
        return new CodeBrake(count, now, count >= MAX_FROM_DEVICE ? now.plus(WAIT) : null);
    }

    /** Otro incorrecto de cualquiera. La cuenta empieza otra vez cada 15 minutos. */
    public CodeBrake wrongFromAnyone(Instant now) {
        Instant end = windowStartedAt.plus(WAIT);
        if (!now.isBefore(end)) {
            return new CodeBrake(1, now, null);
        }
        int count = failures + 1;
        return new CodeBrake(count, windowStartedAt, count >= MAX_FROM_ANYONE ? end : null);
    }
}
