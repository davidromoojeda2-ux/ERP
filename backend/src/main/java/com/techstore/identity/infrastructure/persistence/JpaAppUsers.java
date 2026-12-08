package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.AppUsers;
import com.techstore.identity.domain.AppUser;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
class JpaAppUsers implements AppUsers {

    private final AppUserRepository repository;

    JpaAppUsers(AppUserRepository repository) {
        this.repository = repository;
    }

    @Override
    public Optional<AppUser> findByKeycloakSub(UUID keycloakSub) {
        return repository.findByKeycloakSub(keycloakSub).map(AppUserEntity::toDomain);
    }
}
