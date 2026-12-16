package com.techstore.audit.api;

import java.util.UUID;

/**
 * Algo que una persona intentó sin poder.
 *
 * @param actorId {@code null} si su cuenta no está en el ERP
 * @param channel {@code WEB} o {@code APP}
 * @param client navegador o equipo, o {@code null}
 * @param action el permiso que le faltó, o la acción que una regla le impidió
 * @param entityType {@code PROFILE}, {@code USER} o {@code BRANCH}, o {@code null} si no apuntaba a nada
 * @param code código del rechazo, como en la respuesta
 */
public record DeniedAttempt(
        UUID actorId,
        String actorName,
        String channel,
        String client,
        String action,
        String entityType,
        UUID entityId,
        String code) {}
