package com.techstore.identity.application.port.in;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Los perfiles de una persona, sucursal por sucursal (FR-017, CU-19-E23, CU-19-E24). */
public interface UserProfilesUseCase {

    /** @param expectedVersion la que vio quien guarda (FR-030) */
    record ReplaceUserProfilesCommand(
            UUID userId, long expectedVersion, List<AssignmentInput> assignments, String reason) {

        public ReplaceUserProfilesCommand {
            assignments = List.copyOf(assignments);
        }
    }

    /**
     * Lo que cambiaría, sin guardar.
     *
     * @param newModules a los que entrará y hoy no entra
     * @param needsCode tendrá accesos delicados y no conectó su celular
     */
    record ProfilesPreview(List<MenuModule> newModules, boolean needsCode) {

        public ProfilesPreview {
            newModules = List.copyOf(newModules);
        }
    }

    @PreAuthorize("hasPermission(null, 'profile:assign')")
    ProfilesPreview preview(UUID userId, List<AssignmentInput> assignments);

    @PreAuthorize("hasPermission(null, 'profile:assign')")
    UserSummary replace(ReplaceUserProfilesCommand command);
}
