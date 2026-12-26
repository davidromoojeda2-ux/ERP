package com.techstore.identity.application.port.in;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.in.ViewProfileUseCase.PersonRef;
import com.techstore.identity.domain.profile.ProfileContent;
import com.techstore.identity.domain.profile.ProfileDiff;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Cambia el nombre, las acciones y los límites de un perfil, y muestra antes qué cambia (FR-008, FR-010, FR-011). */
public interface EditProfileUseCase {

    /** @param expectedVersion la que vio quien guarda (FR-030) */
    record EditProfileCommand(
            UUID profileId, long expectedVersion, String name, ProfileContent content, String reason) {}

    /**
     * Lo que cambiaría, sin guardar.
     *
     * @param menu a qué módulos se entraría con el perfil
     * @param needingCode tendrán un acceso delicado y no conectaron su celular (CU-19-E37)
     * @param warnings acciones que conviene no juntar (FR-012)
     */
    record ProfilePreview(
            ProfileDiff diff,
            List<MenuModule> menu,
            List<PersonRef> affected,
            List<PersonRef> needingCode,
            List<String> warnings) {

        public ProfilePreview {
            menu = List.copyOf(menu);
            affected = List.copyOf(affected);
            needingCode = List.copyOf(needingCode);
            warnings = List.copyOf(warnings);
        }
    }

    @PreAuthorize("hasPermission(null, 'profile:edit')")
    ProfilePreview preview(UUID profileId, ProfileContent content);

    @PreAuthorize("hasPermission(null, 'profile:edit')")
    void save(EditProfileCommand command);
}
