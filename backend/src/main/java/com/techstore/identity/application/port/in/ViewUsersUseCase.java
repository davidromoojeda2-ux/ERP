package com.techstore.identity.application.port.in;

import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.AssignedProfile;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Lista y ficha de personas (FR-019, CU-19-E26). */
public interface ViewUsersUseCase {

    /**
     * @param text nombre, usuario o perfil; {@code null} para todos
     * @param branchId solo quienes trabajan ahí; {@code null} para todas
     */
    record UserSearch(String text, UUID branchId, int page, int size) {}

    /**
     * Una fila de la lista.
     *
     * @param username {@code null} para quien solo asigna perfiles (FR-034)
     * @param status {@code ACTIVE}, {@code LOCKED}, {@code PHONE_PENDING} o {@code INACTIVE}; {@code null} como
     *     {@code username}
     */
    record UserRow(
            UUID id,
            String displayName,
            String username,
            String status,
            Instant lastLoginAt,
            List<AssignedProfile> profiles) {

        public UserRow {
            profiles = List.copyOf(profiles);
        }
    }

    record UserPage(List<UserRow> items, int page, int size, int total) {

        public UserPage {
            items = List.copyOf(items);
        }
    }

    /** Lo que se puede hacer con la persona; lo demás no se muestra. */
    enum Action {
        EDIT_DATA,
        ASSIGN,
        GIVE_PASSWORD,
        REMOVE_PHONE,
        UNLOCK,
        CLOSE_SESSIONS,
        DEACTIVATE,
        REACTIVATE,
        VIEW_HISTORY
    }

    record UserView(UserSummary user, List<Action> allowedActions) {

        public UserView {
            allowedActions = List.copyOf(allowedActions);
        }
    }

    @PreAuthorize("hasPermission(null, 'user:view') or hasPermission(null, 'profile:assign')")
    UserPage list(UserSearch search);

    @PreAuthorize("hasPermission(null, 'user:view') or hasPermission(null, 'profile:assign')")
    UserView get(UUID userId);
}
