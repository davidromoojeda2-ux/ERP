package com.techstore.identity.application.port.out;

import java.util.Optional;
import java.util.UUID;

/** Cuenta de Keycloak de la solicitud actual. */
public interface CurrentAccount {

    /** El {@code sub} autenticado, o vacío si no hay una sesión válida. */
    Optional<UUID> keycloakSub();
}
