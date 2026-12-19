package com.techstore.identity.application.port.out;

import java.util.Optional;
import java.util.UUID;

/** Cuenta de Keycloak de la solicitud actual. */
public interface CurrentAccount {

    /** El {@code sub} autenticado, o vacío si no hay una sesión válida. */
    Optional<UUID> keycloakSub();

    /** Si entró con contraseña y código del celular. Sin él no funcionan los accesos delicados (FR-025). */
    boolean strongLogin();

    /** Navegador o equipo, como «Chrome en Windows», o {@code null} si no se reconoce (FR-037). */
    String client();
}
