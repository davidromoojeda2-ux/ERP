package com.techstore.identity.application.port.in;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Quita el celular conectado de una persona y cierra todas sus sesiones (FR-026, CU-19-E36, T036). */
public interface RemoveUserPhoneUseCase {

    record RemoveUserPhoneCommand(UUID userId, boolean identityChecked, String reason) {}

    record AssignedBranch(UUID id, String name) {}

    record AssignedProfile(
            UUID profileId, String name, boolean active, boolean allBranches, List<AssignedBranch> branches) {

        public AssignedProfile {
            branches = List.copyOf(branches);
        }
    }

    record UserSummary(
            UUID id,
            String displayName,
            String username,
            String email,
            String status,
            boolean phoneConnected,
            Instant lastLoginAt,
            long version,
            List<AssignedProfile> profiles,
            List<MenuModule> modules) {

        public UserSummary {
            profiles = List.copyOf(profiles);
            modules = List.copyOf(modules);
        }
    }

    @PreAuthorize("hasPermission(null, 'user:edit')")
    UserSummary execute(RemoveUserPhoneCommand command);
}
