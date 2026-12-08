package com.techstore.identity.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.Status;
import com.techstore.shared.error.BusinessException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** Permisos base de H1 (research R3). */
class IdentityPermissionEvaluatorTest {

    private static final UUID SUB = UUID.randomUUID();

    private static boolean allows(UUID sub, Status status, String permission) {
        Optional<AppUser> user =
                Optional.ofNullable(status).map(s -> new AppUser(UUID.randomUUID(), "Persona", s, List.of()));
        return new IdentityPermissionEvaluator(() -> Optional.ofNullable(sub), s -> user)
                .hasPermission(null, null, permission);
    }

    @ParameterizedTest
    @ValueSource(strings = {"self:view", "session:close"})
    void FR_005_activeUsersHaveTheBasePermissions(String permission) {
        assertThat(allows(SUB, Status.ACTIVO, permission)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"sale:create", "self:edit", "self", ""})
    void FR_005_anyOtherPermissionIsDenied(String permission) {
        assertThat(allows(SUB, Status.ACTIVO, permission)).isFalse();
    }

    @Test
    void H1_E20_inactiveOrUnknownUsersCanOnlyCloseTheirSession() {
        for (Status status : new Status[] {Status.INACTIVO, null}) {
            assertThat(allows(SUB, status, "session:close")).isTrue();
            assertThatExceptionOfType(BusinessException.class)
                    .isThrownBy(() -> allows(SUB, status, "self:view"))
                    .satisfies(error -> assertThat(error.code()).isEqualTo("NO_ACCESS"));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"self:view", "session:close"})
    void FR_005_withoutSessionEverythingIsDenied(String permission) {
        assertThat(allows(null, Status.ACTIVO, permission)).isFalse();
    }
}
