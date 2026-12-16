package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.AppUsers;
import com.techstore.identity.domain.AppUser;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
class JpaAppUsers implements AppUsers {

    private final AppUserRepository users;
    private final BranchRepository branches;

    JpaAppUsers(AppUserRepository users, BranchRepository branches) {
        this.users = users;
        this.branches = branches;
    }

    @Override
    public Optional<AppUser> findByKeycloakSub(UUID keycloakSub) {
        return users.findByKeycloakSub(keycloakSub)
                .map(user -> user.toDomain(branches.findByUser(user.id()).stream()
                        .map(BranchEntity::toDomain)
                        .toList()));
    }
}
