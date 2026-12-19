package com.techstore.identity.application.port.out;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Quién necesita el grupo de código del celular según sus accesos efectivos en PostgreSQL. */
public interface PhoneRequirements {

    record Target(UUID keycloakSub, boolean requiresCode) {}

    Optional<Target> ofUser(UUID userId);

    List<Target> ofProfile(UUID profileId);

    List<Target> ofAllActiveUsers();
}
