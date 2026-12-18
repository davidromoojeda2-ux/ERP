package com.techstore.identity.api;

import java.util.Optional;
import java.util.UUID;

/** Quién hace la solicitud y qué puede hacer ahora. Se lee de la base una vez por solicitud. */
public interface CurrentAuthorization {

    /** @throws com.techstore.shared.error.BusinessException {@code NO_ACCESS} si no es un usuario activo */
    AuthorizationContext get();

    /** También a quien está de baja. Vacío si no hay sesión o su cuenta no está en el ERP. */
    Optional<Person> person();

    record Person(UUID id, String name) {}
}
