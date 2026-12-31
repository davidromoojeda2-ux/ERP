package com.techstore.identity.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.identity.api.AppDevice;
import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import com.techstore.identity.domain.access.GrantedPermission;
import com.techstore.identity.domain.access.Limits;
import com.techstore.identity.domain.access.ProfileAssignment;
import com.techstore.shared.error.BusinessException;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.preauth.PreAuthenticatedAuthenticationToken;

/** Permiso en una sucursal y en alguna (specs/007, research R3). */
class IdentityPermissionEvaluatorTest {

    private static final UUID SUB = UUID.randomUUID();
    private static final Branch MIRAFLORES = new Branch(UUID.randomUUID(), "Miraflores", Status.ACTIVO);
    private static final Branch CENTRO = new Branch(UUID.randomUUID(), "Centro", Status.ACTIVO);

    /** Puede anular y ver sueldos en Miraflores; no tiene nada en Centro. */
    private static IdentityPermissionEvaluator evaluator(UUID sub, Status status) {
        Optional<AppUser> user =
                Optional.ofNullable(status).map(known -> new AppUser(UUID.randomUUID(), "Persona", known, false, null));
        ProfileAssignment supervisor = new ProfileAssignment(
                null,
                Status.ACTIVO,
                MIRAFLORES.id(),
                Set.of(new GrantedPermission("sale:void", false), new GrantedPermission("staff:view", true)),
                new Limits(0, 0, 0, 0));
        TestAccount account = new TestAccount(sub);
        return new IdentityPermissionEvaluator(
                account,
                new RequestAccess(
                        account, known -> user, new TestAccess(List.of(supervisor), List.of(MIRAFLORES, CENTRO))));
    }

    private static boolean allows(UUID sub, Status status, String permission) {
        return evaluator(sub, status).hasPermission(null, null, permission);
    }

    private static boolean allowsIn(Object id, String type, String permission) {
        return evaluator(SUB, Status.ACTIVO).hasPermission(null, (java.io.Serializable) id, type, permission);
    }

    @ParameterizedTest
    @ValueSource(strings = {"self:view", "self:edit", "session:close"})
    void FR_005_activeUsersHaveTheBasePermissions(String permission) {
        assertThat(allows(SUB, Status.ACTIVO, permission)).isTrue();
    }

    @ParameterizedTest
    @ValueSource(strings = {"sale:create", "self:delete", "self", ""})
    void FR_001_anyOtherPermissionIsDenied(String permission) {
        assertThat(allows(SUB, Status.ACTIVO, permission)).isFalse();
    }

    @Test
    void CU08_FR_031_onlyADeviceThatProvedItsKeyCanEnroll() {
        Authentication device =
                new PreAuthenticatedAuthenticationToken(new AppDevice(null, "huella", "clave"), null, List.of());
        Authentication person = new PreAuthenticatedAuthenticationToken(SUB.toString(), null, List.of());

        assertThat(evaluator(null, null).hasPermission(device, null, "device:enroll"))
                .isTrue();
        assertThat(evaluator(null, null).hasPermission(device, null, "self:view"))
                .isFalse();
        assertThat(evaluator(null, null).hasPermission(device, null, "session:close"))
                .isFalse();
        assertThat(evaluator(null, null).hasPermission(device, MIRAFLORES, "device:enroll"))
                .isFalse();
        assertThat(evaluator(SUB, Status.ACTIVO).hasPermission(person, null, "device:enroll"))
                .isFalse();
        assertThat(allows(SUB, Status.ACTIVO, "device:enroll")).isFalse();
    }

    @Test
    void CU19_E6_aPermissionIsOnlyValidInItsBranch() {
        assertThat(allows(SUB, Status.ACTIVO, "sale:void")).isTrue();
        assertThat(allowsIn(MIRAFLORES.id(), "Branch", "sale:void")).isTrue();
        assertThat(allowsIn(CENTRO.id(), "Branch", "sale:void")).isFalse();
        assertThat(allowsIn(UUID.randomUUID(), "Branch", "sale:void")).isFalse();
    }

    @Test
    void FR_001_whatIsNotUnderstoodIsDenied() {
        assertThat(allowsIn(null, "Branch", "sale:void")).isFalse();
        assertThat(allowsIn("Miraflores", "Branch", "sale:void")).isFalse();
        assertThat(allowsIn(MIRAFLORES.id(), "Sale", "sale:void")).isFalse();
        assertThat(evaluator(SUB, Status.ACTIVO).hasPermission(null, MIRAFLORES, "sale:void"))
                .as("un objeto en lugar de su sucursal")
                .isFalse();
    }

    @Test
    void FR_025_withoutTheCodeASensitivePermissionIsDenied() {
        assertThat(allows(SUB, Status.ACTIVO, "staff:view")).isFalse();
        assertThat(allowsIn(MIRAFLORES.id(), "Branch", "staff:view")).isFalse();
    }

    @Test
    void H1_E20_inactiveOrUnknownUsersCanOnlyCloseTheirSession() {
        for (Status status : new Status[] {Status.INACTIVO, null}) {
            assertThat(allows(SUB, status, "session:close")).isTrue();
            for (String permission : List.of("self:view", "sale:void")) {
                assertThatExceptionOfType(BusinessException.class)
                        .isThrownBy(() -> allows(SUB, status, permission))
                        .satisfies(error -> assertThat(error.code()).isEqualTo("NO_ACCESS"));
            }
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"self:view", "session:close", "sale:void"})
    void FR_005_withoutSessionEverythingIsDenied(String permission) {
        assertThat(allows(null, Status.ACTIVO, permission)).isFalse();
        assertThat(evaluator(null, Status.ACTIVO).hasPermission(null, MIRAFLORES.id(), "Branch", permission))
                .isFalse();
    }
}
