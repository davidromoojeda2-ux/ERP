package com.techstore.identity.domain.access;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/** Qué puede hacer una persona en cada sucursal (RN-23, FR-001, FR-018, FR-025). */
class EffectiveAccessTest {

    private static final Limits NO_LIMITS = new Limits(0, 0, 0, 0);
    private static final Grants NOTHING = new Grants(Set.of(), NO_LIMITS);

    private static final Branch MIRAFLORES = branch("Miraflores", Status.ACTIVO);
    private static final Branch SAN_ISIDRO = branch("San Isidro", Status.ACTIVO);
    private static final Branch CENTRO = branch("Centro", Status.ACTIVO);
    private static final List<Branch> BRANCHES = List.of(MIRAFLORES, SAN_ISIDRO, CENTRO);

    private static Branch branch(String name, Status status) {
        return new Branch(UUID.randomUUID(), name, status);
    }

    private static ProfileAssignment profile(Branch branch, Limits limits, String... permissions) {
        return new ProfileAssignment(null, Status.ACTIVO, branch.id(), normal(permissions), limits);
    }

    private static Set<GrantedPermission> normal(String... codes) {
        return Arrays.stream(codes)
                .map(code -> new GrantedPermission(code, false))
                .collect(Collectors.toSet());
    }

    private static Grants in(EffectiveAccess access, Branch branch) {
        return access.grants().getOrDefault(branch, NOTHING);
    }

    private static EffectiveAccess access(ProfileAssignment... assignments) {
        return EffectiveAccess.of(List.of(assignments), BRANCHES, true);
    }

    @Test
    void CU19_E6_eachPermissionIsOnlyValidInItsBranch() {
        EffectiveAccess access = access(
                profile(MIRAFLORES, new Limits(15, 3000, 3000, 0), "sale:view", "sale:void"),
                profile(SAN_ISIDRO, new Limits(5, 0, 0, 0), "sale:view", "sale:create"));

        assertThat(in(access, MIRAFLORES).permissions()).containsExactlyInAnyOrder("sale:view", "sale:void");
        assertThat(in(access, SAN_ISIDRO).permissions()).containsExactlyInAnyOrder("sale:view", "sale:create");
        assertThat(in(access, SAN_ISIDRO).limits()).isEqualTo(new Limits(5, 0, 0, 0));
        assertThat(in(access, CENTRO)).isEqualTo(NOTHING);
        assertThat(access.branches()).containsExactly(MIRAFLORES, SAN_ISIDRO);
    }

    @Test
    void CU19_E7_twoProfilesInABranchAddTheirActionsAndTheHighestOfEachLimitRules() {
        EffectiveAccess access = access(
                profile(MIRAFLORES, new Limits(5, 900, 0, 70), "sale:view", "sale:create"),
                profile(MIRAFLORES, new Limits(15, 100, 40, 0), "sale:view", "sale:void"));

        assertThat(in(access, MIRAFLORES).permissions())
                .containsExactlyInAnyOrder("sale:view", "sale:create", "sale:void");
        assertThat(in(access, MIRAFLORES).limits()).isEqualTo(new Limits(15, 900, 40, 70));
    }

    @Test
    void FR_001_anInactiveProfileGivesNothing() {
        ProfileAssignment inactive = new ProfileAssignment(
                null, Status.INACTIVO, MIRAFLORES.id(), normal("sale:view"), new Limits(15, 0, 0, 0));

        assertThat(access(inactive).branches()).isEmpty();
        assertThat(in(access(inactive, profile(MIRAFLORES, NO_LIMITS, "stock:view")), MIRAFLORES))
                .isEqualTo(new Grants(Set.of("stock:view"), NO_LIMITS));
        assertThat(access().branches()).isEmpty();
    }

    @Test
    void FR_001_aClosedBranchGivesNothing() {
        Branch closed = branch("Surco", Status.INACTIVO);

        EffectiveAccess access =
                EffectiveAccess.of(List.of(profile(closed, NO_LIMITS, "sale:view")), List.of(closed), true);

        assertThat(access.branches()).isEmpty();
        assertThat(in(access, closed)).isEqualTo(NOTHING);
    }

    @Test
    void FR_002_aProfileWithoutModulesKeepsItsBranch() {
        assertThat(access(profile(CENTRO, NO_LIMITS)).branches()).containsExactly(CENTRO);
    }

    @Test
    void FR_018_theAdministratorWorksInEveryOpenBranchIncludingNewOnes() {
        ProfileAssignment administrator =
                new ProfileAssignment("ADMIN", Status.ACTIVO, null, normal("product:view"), NO_LIMITS);
        Branch recent = branch("Ate", Status.ACTIVO);
        Branch closed = branch("Surco", Status.INACTIVO);

        EffectiveAccess access = EffectiveAccess.of(List.of(administrator), List.of(MIRAFLORES, recent, closed), true);

        assertThat(access.administrator()).isTrue();
        assertThat(access.branches()).containsExactly(recent, MIRAFLORES);
        assertThat(in(access, recent).permissions()).containsExactly("product:view");
        assertThat(access(profile(MIRAFLORES, NO_LIMITS, "product:view")).administrator())
                .isFalse();
    }

    @Test
    void FR_018_anyOtherProfileWithoutABranchGivesNothing() {
        ProfileAssignment broken =
                new ProfileAssignment("GERENTE", Status.ACTIVO, null, normal("product:view"), NO_LIMITS);

        assertThat(access(broken).branches()).isEmpty();
        assertThat(access(broken).administrator()).isFalse();
    }

    @Test
    void FR_025_withoutTheCodeTheSensitivePermissionsAreLeftOut() {
        ProfileAssignment mixed = new ProfileAssignment(
                null,
                Status.ACTIVO,
                CENTRO.id(),
                Set.of(new GrantedPermission("sale:view", false), new GrantedPermission("staff:view", true)),
                NO_LIMITS);

        assertThat(in(EffectiveAccess.of(List.of(mixed), BRANCHES, false), CENTRO)
                        .permissions())
                .containsExactly("sale:view");
        assertThat(in(EffectiveAccess.of(List.of(mixed), BRANCHES, true), CENTRO)
                        .permissions())
                .containsExactlyInAnyOrder("sale:view", "staff:view");
    }

    @Test
    void FR_003_branchesComeInSpanishOrder() {
        List<Branch> unordered = List.of(
                branch("Surco", Status.ACTIVO),
                branch("Ñaña", Status.ACTIVO),
                branch("Óvalo", Status.ACTIVO),
                branch("ate", Status.ACTIVO),
                branch("Nasca", Status.ACTIVO));
        ProfileAssignment administrator = new ProfileAssignment("ADMIN", Status.ACTIVO, null, Set.of(), NO_LIMITS);

        assertThat(EffectiveAccess.of(List.of(administrator), unordered, true).branches())
                .extracting(Branch::name)
                .containsExactly("ate", "Nasca", "Ñaña", "Óvalo", "Surco");
    }
}
