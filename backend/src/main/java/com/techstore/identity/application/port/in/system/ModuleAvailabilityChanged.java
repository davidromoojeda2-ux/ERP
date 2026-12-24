package com.techstore.identity.application.port.in.system;

import java.time.Instant;
import java.util.UUID;

/**
 * La instalación encendió o apagó algún módulo. Interno de identity: no nombra cuál y no sale del módulo
 * (specs/008, research R5).
 */
public record ModuleAvailabilityChanged(UUID eventId, Instant occurredAt) {}
