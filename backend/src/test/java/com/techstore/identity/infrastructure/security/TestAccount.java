package com.techstore.identity.infrastructure.security;

import com.techstore.identity.application.port.out.CurrentAccount;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Sesión sin código del celular, o sin sesión si {@code sub} es {@code null}. */
record TestAccount(UUID sub) implements CurrentAccount {

    @Override
    public Optional<UUID> keycloakSub() {
        return Optional.ofNullable(sub);
    }

    @Override
    public boolean strongLogin() {
        return false;
    }

    @Override
    public String client() {
        return null;
    }

    @Override
    public Instant loginAt() {
        return null;
    }

    @Override
    public String sessionId() {
        return null;
    }
}
