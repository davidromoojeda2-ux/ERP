package com.techstore.identity.application;

import com.techstore.identity.application.port.in.AssignmentInput;
import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.in.UserProfilesUseCase;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.application.port.out.UserAccountStore.ProfilesAccess;
import com.techstore.identity.domain.user.AssignmentPlan;
import com.techstore.identity.domain.user.AssignmentPlan.Row;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * Cambia los perfiles de una persona sucursal por sucursal y muestra antes qué cambia (FR-017). El cambio rige en la
 * solicitud siguiente: los accesos se leen de la base en cada una (research R2, CU-19-E24).
 */
@Service
class UserProfiles implements UserProfilesUseCase {

    private final AccessChange accessChange;
    private final UserAccountStore store;
    private final UserAccountWriter writer;
    private final Actors actors;

    UserProfiles(AccessChange accessChange, UserAccountStore store, UserAccountWriter writer, Actors actors) {
        this.accessChange = accessChange;
        this.store = store;
        this.writer = writer;
        this.actors = actors;
    }

    @Override
    public ProfilesPreview preview(UUID userId, List<AssignmentInput> assignments) {
        accessChange.requireAdministrator();
        Account target =
                store.find(userId).orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "USER_NOT_FOUND"));
        Set<Row> current = store.rowsOf(userId);
        AssignmentPlan plan = plan(assignments, current);

        ProfilesAccess before = store.accessOf(profiles(current));
        ProfilesAccess after = store.accessOf(profiles(plan.rows()));
        Set<String> known = before.modules().stream().map(MenuModule::code).collect(Collectors.toSet());
        List<MenuModule> added = after.modules().stream()
                .filter(module -> !known.contains(module.code()))
                .toList();
        return new ProfilesPreview(added, after.sensitive() && !target.phoneConnected());
    }

    @Override
    public UserSummary replace(ReplaceUserProfilesCommand command) {
        accessChange.requireAdministrator();
        String reason = UserInput.reason(command.reason());
        return writer.replaceProfiles(
                command.userId(), command.expectedVersion(), command.assignments(), reason, actors.person());
    }

    /** En la vista previa un perfil inactivo es un dato que corregir: todavía no se guarda nada. */
    private AssignmentPlan plan(List<AssignmentInput> assignments, Set<Row> current) {
        try {
            return AssignmentPlan.of(
                    assignments.stream().map(UserAccountWriter::toDomain).toList(),
                    store.assignableProfiles(),
                    store.branchIds(),
                    current);
        } catch (BusinessException error) {
            if (!"PROFILE_INACTIVE".equals(error.code())) {
                throw error;
            }
            throw BusinessException.invalid(
                    List.of(new FieldError("assignments", "PROFILE_INACTIVE", "Ese perfil está desactivado.")));
        }
    }

    private static Set<UUID> profiles(Set<Row> rows) {
        return rows.stream().map(Row::profileId).collect(Collectors.toSet());
    }
}
