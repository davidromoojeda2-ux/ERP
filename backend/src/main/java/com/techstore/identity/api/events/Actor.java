package com.techstore.identity.api.events;

import java.util.UUID;

/**
 * Quién hizo un cambio y desde dónde.
 *
 * @param userId {@code null} si lo hizo el sistema o el equipo técnico
 * @param name su nombre en ese momento
 * @param client navegador o equipo, como «Chrome en Windows»
 */
public record Actor(UUID userId, String name, Channel channel, String client) {

    /** Por dónde llegó el cambio. */
    public enum Channel {
        WEB,
        APP,
        SYSTEM
    }

    public static Actor system() {
        return new Actor(null, "Sistema", Channel.SYSTEM, null);
    }

    /** Lo hizo el equipo técnico desde el servidor (research R18). */
    public static Actor technicalTeam() {
        return new Actor(null, "Equipo técnico", Channel.SYSTEM, null);
    }
}
