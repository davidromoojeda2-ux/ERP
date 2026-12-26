package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.in.ViewProfileUseCase;
import com.techstore.identity.application.port.out.ProfileStore;
import com.techstore.identity.application.port.out.ProfileStore.Holder;
import com.techstore.identity.application.port.out.ProfileStore.StoredProfile;
import com.techstore.identity.domain.access.Limits;
import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.identity.domain.access.PermissionCatalog.Action;
import com.techstore.identity.domain.profile.Profile;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Ficha de un perfil. Quien no es Administrador ve solo a las personas de sus sucursales (CU-19-E5, FR-034). */
@Service
class ViewProfile implements ViewProfileUseCase {

    private final CurrentAuthorization current;
    private final ProfileStore store;
    private final GetPermissionCatalog catalogs;

    ViewProfile(CurrentAuthorization current, ProfileStore store, GetPermissionCatalog catalogs) {
        this.current = current;
        this.store = store;
        this.catalogs = catalogs;
    }

    @Override
    @Transactional(readOnly = true)
    public ProfileView execute(UUID profileId) {
        AuthorizationContext context = current.get();
        StoredProfile stored = store.find(profileId)
                .orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "PROFILE_NOT_FOUND"));
        Profile profile = stored.profile();
        PermissionCatalog catalog = catalogs.execute();
        return new ProfileView(
                profileId,
                profile.name().value(),
                stored.initial(),
                profile.administrator(),
                profile.active(),
                stored.version(),
                codes(catalog, profile.content().permissions()),
                profile.content().limits(),
                holders(context, profileId).stream().map(ViewProfile::person).toList(),
                blocked(context),
                context.administrator() ? grantable(catalog, profile) : List.of(),
                context.administrator() ? Limits.of(limit -> catalog.hasLimit(limit) ? limit.max() : 0) : Limits.NONE,
                stored.changed() ? new LastChange(stored.updatedByName(), stored.updatedAt()) : null);
    }

    static PersonRef person(Holder holder) {
        return new PersonRef(holder.id(), holder.name());
    }

    private List<Holder> holders(AuthorizationContext context, UUID profileId) {
        return context.administrator()
                ? store.holders(profileId)
                : store.holdersIn(profileId, context.branchesWith(IdentityPermissions.PROFILE_VIEW));
    }

    /** Hasta US7 solo el Administrador cambia perfiles (puerta de T036). */
    private static List<Blocked> blocked(AuthorizationContext context) {
        return context.administrator()
                ? List.of()
                : Stream.of(Operation.values())
                        .map(operation -> new Blocked(operation, "ADMINISTRATOR_ONLY"))
                        .toList();
    }

    /** Al Administrador no se le quita lo de Usuarios y Perfiles; a los demás no se les da lo que es solo suyo. */
    private static List<String> grantable(PermissionCatalog catalog, Profile profile) {
        Set<String> fixed = profile.administrator() ? catalog.administratorKeeps() : catalog.administratorOnly();
        return catalog.modules().stream()
                .flatMap(module -> module.actions().stream())
                .map(Action::code)
                .filter(code -> !fixed.contains(code))
                .toList();
    }

    private static List<String> codes(PermissionCatalog catalog, Set<String> permissions) {
        return catalog.actionsIn(permissions).stream().map(Action::code).toList();
    }
}
