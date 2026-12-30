package com.techstore.identity.domain.account;

import java.time.Instant;
import java.util.UUID;

/** Un celular que da códigos, como lo guarda Keycloak. */
public record ConnectedPhone(UUID id, Instant connectedAt) {}
