package com.techstore.identity.application.port.in;

import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;

/** Corrige el nombre y el correo de una persona, con motivo (FR-016, CU-19-E25). */
public interface UpdateUserDataUseCase {

    /** @param email {@code null} o vacío para quitarlo */
    record UpdateUserDataCommand(UUID userId, long expectedVersion, String displayName, String email, String reason) {}

    @PreAuthorize("hasPermission(null, 'user:edit')")
    UserSummary execute(UpdateUserDataCommand command);
}
