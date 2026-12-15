package com.techstore.identity.application.port.out;

import com.techstore.identity.domain.AppUser;
import java.util.Optional;
import java.util.UUID;

public interface AppUsers {

    Optional<AppUser> findByKeycloakSub(UUID keycloakSub);
}
