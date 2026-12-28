package com.techstore.identity.application;

import com.techstore.identity.application.ProfileWriter.Reason;
import com.techstore.identity.application.port.in.CreateProfileUseCase;
import com.techstore.identity.application.port.in.EditProfileUseCase;
import com.techstore.identity.application.port.in.SwitchProfileUseCase;
import com.techstore.identity.application.port.out.MenuModules;
import com.techstore.identity.application.port.out.ProfileStore;
import com.techstore.identity.application.port.out.ProfileStore.Holder;
import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.identity.domain.access.PermissionCatalog.Action;
import com.techstore.identity.domain.profile.Profile;
import com.techstore.identity.domain.profile.ProfileContent;
import com.techstore.identity.domain.profile.ProfileDiff;
import com.techstore.identity.domain.profile.ProfileName;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Crea, edita, apaga y enciende perfiles. El cambio rige en la solicitud siguiente de quien lo usa: los accesos se leen
 * de la base en cada una (research R2, CU-19-E14, CU-19-E17). Hasta US7 solo los cambia el Administrador (T036).
 */
@Service
class ProfileChanges implements CreateProfileUseCase, EditProfileUseCase, SwitchProfileUseCase {

    private final AccessChange accessChange;
    private final ProfileStore store;
    private final GetPermissionCatalog catalogs;
    private final MenuModules menu;
    private final ProfileWriter writer;
    private final Actors actors;

    ProfileChanges(
            AccessChange accessChange,
            ProfileStore store,
            GetPermissionCatalog catalogs,
            MenuModules menu,
            ProfileWriter writer,
            Actors actors) {
        this.accessChange = accessChange;
        this.store = store;
        this.catalogs = catalogs;
        this.menu = menu;
        this.writer = writer;
        this.actors = actors;
    }

    @Override
    public UUID execute(CreateProfileCommand command) {
        accessChange.requireAdministrator();
        return writer.create(ProfileName.of(command.name()), command.copyFromId(), actors.person());
    }

    @Override
    @Transactional(readOnly = true)
    public ProfilePreview preview(UUID profileId, ProfileContent content) {
        accessChange.requireAdministrator();
        Profile profile = store.find(profileId)
                .orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "PROFILE_NOT_FOUND"))
                .profile();
        PermissionCatalog catalog = catalogs.execute();
        check(profile, content, catalog);

        List<Holder> affected =
                store.holders(profileId).stream().filter(Holder::active).toList();
        boolean sensitive = profile.active()
                && catalog.actionsIn(content.permissions()).stream().anyMatch(Action::sensitive);
        return new ProfilePreview(
                ProfileDiff.between(profile.content(), content, catalog),
                menu.openedBy(content.permissions()),
                affected.stream().map(ViewProfile::person).toList(),
                affected.stream()
                        .filter(holder -> sensitive && !holder.phoneConnected())
                        .map(ViewProfile::person)
                        .toList(),
                catalog.warnings(content.permissions()));
    }

    @Override
    public void save(EditProfileCommand command) {
        accessChange.requireAdministrator();
        writer.edit(
                command.profileId(),
                command.expectedVersion(),
                ProfileName.of(command.name()),
                command.content(),
                reason(command.reason()));
    }

    @Override
    public void deactivate(UUID profileId, long expectedVersion, String reason) {
        accessChange.requireAdministrator();
        writer.deactivate(profileId, expectedVersion, reason(reason));
    }

    @Override
    public void activate(UUID profileId, long expectedVersion) {
        accessChange.requireAdministrator();
        writer.activate(profileId, expectedVersion, actors.person());
    }

    /** Las mismas reglas que al guardar; aquí perder lo que el Administrador necesita es un dato que corregir. */
    private static void check(Profile profile, ProfileContent content, PermissionCatalog catalog) {
        try {
            profile.edit(profile.name(), content, catalog);
        } catch (BusinessException error) {
            if (!"ADMINISTRATOR_PROFILE_PROTECTED".equals(error.code())) {
                throw error;
            }
            throw BusinessException.invalid(
                    List.of(new FieldError("permissions", error.code(), "Nadie podría administrar los perfiles.")));
        }
    }

    private Reason reason(String text) {
        return new Reason(UserInput.reason(text), actors.person());
    }
}
