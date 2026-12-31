package com.techstore.identity.domain.account;

import java.time.Instant;

/**
 * Desde cuándo valen los ingresos de una persona (specs/009, R20).
 *
 * @param from {@code null} si nunca se cerraron sus sesiones
 * @param keptSession {@code sid} de la que sigue valiendo aunque ingresó antes: la que hizo un cambio propio
 */
public record SessionCutoff(Instant from, String keptSession) {

    public static final SessionCutoff NONE = new SessionCutoff(null, null);

    public SessionCutoff {
        if (from == null && keptSession != null) {
            throw new IllegalArgumentException("Sin corte no hay sesión que conservar");
        }
    }

    /** El de otra persona o del sistema: no conserva ninguna. */
    public static SessionCutoff at(Instant from) {
        return new SessionCutoff(from, null);
    }

    public boolean allows(Instant loginAt, String sessionId) {
        if (from == null || keptSession != null && keptSession.equals(sessionId)) {
            return true;
        }
        return loginAt != null && !loginAt.isBefore(from);
    }

    /**
     * Tras cambiar su contraseña o su celular. Quien hizo el cambio escribió su contraseña o usó un permiso que todo corte
     * ajeno borra, así que conservar su sesión no revive ninguna del ERP que otro cerró. Queda un caso aceptado: un
     * ingreso con la contraseña anterior que se dejó a medias antes del corte (ADR-004, precisión 7).
     */
    public SessionCutoff afterOwnChange(Instant at, String sessionId) {
        if (from == null || !from.isAfter(at)) {
            return new SessionCutoff(at, sessionId);
        }
        return keptSession == null || keptSession.equals(sessionId) ? this : at(from);
    }
}
