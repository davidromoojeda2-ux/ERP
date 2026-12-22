package com.techstore.identity.domain.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.random.RandomGenerator;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/** Datos de una cuenta y sus perfiles al crearla o cambiarla (specs/007 US3, FR-015 a FR-018, FR-021, FR-022). */
class UserAccountTest {

    private static final UUID MIRAFLORES = UUID.fromString("01940000-0000-7000-8000-000000000101");
    private static final UUID SAN_ISIDRO = UUID.fromString("01940000-0000-7000-8000-000000000102");
    private static final UUID CENTRO = UUID.fromString("01940000-0000-7000-8000-000000000104");
    private static final Set<UUID> BRANCHES = Set.of(MIRAFLORES, SAN_ISIDRO, CENTRO);

    private static final AssignableProfile ADMIN =
            new AssignableProfile(UUID.randomUUID(), "Administrador", true, true);
    private static final AssignableProfile CAJERO = new AssignableProfile(UUID.randomUUID(), "Cajero", false, true);
    private static final AssignableProfile RRHH =
            new AssignableProfile(UUID.randomUUID(), "Recursos humanos", false, true);
    private static final AssignableProfile APAGADO =
            new AssignableProfile(UUID.randomUUID(), "Caja vieja", false, false);
    private static final Map<UUID, AssignableProfile> PROFILES = List.of(ADMIN, CAJERO, RRHH, APAGADO).stream()
            .collect(Collectors.toMap(AssignableProfile::id, Function.identity()));

    private static final Instant NOW = Instant.parse("2027-02-04T13:05:00Z");

    @Test
    void FR_015_usernameIsStoredInLowerCaseSoJRamosIsJramos() {
        assertThat(Username.of("JRamos").value()).isEqualTo("jramos");
        assertThat(Username.of("r.salinas-2").value()).isEqualTo("r.salinas-2");
    }

    @Test
    void FR_015_usernameHasThreeToThirtyLettersWithoutAccentsNumbersDotsOrHyphens() {
        for (String wrong : new String[] {"rs", "a".repeat(31), "rocío", "r salinas", "r_salinas", "", null}) {
            assertThatThrownBy(() -> Username.of(wrong)).isInstanceOfSatisfying(BusinessException.class, error -> {
                assertThat(error.kind()).isEqualTo(ErrorKind.INVALID);
                assertThat(error.errors()).extracting(FieldError::field).containsExactly("username");
            });
        }
    }

    @Test
    void FR_015_nameIsTrimmedAndEmptyEmailMeansNoEmail() {
        PersonData data = PersonData.of("  Rocío Salinas ", "  ");

        assertThat(data.displayName()).isEqualTo("Rocío Salinas");
        assertThat(data.email()).isNull();
    }

    @Test
    void FR_015_nameUpToEightyCharactersAndEmailWithAt() {
        assertThatThrownBy(() -> PersonData.of("   ", null)).satisfies(fields("displayName"));
        assertThatThrownBy(() -> PersonData.of("a".repeat(81), null)).satisfies(fields("displayName"));
        assertThatThrownBy(() -> PersonData.of("Rocío", "rocio.example.com")).satisfies(fields("email"));
        assertThat(PersonData.of("a".repeat(80), "Rsalinas@Example.com").email())
                .isEqualTo("Rsalinas@Example.com");
    }

    @Test
    void FR_019_searchKeyIgnoresAccentsAndCase() {
        assertThat(SearchKey.of("Raúl BENAVIDES", "rbenavides")).isEqualTo("raul benavides rbenavides");
        assertThat(SearchKey.of("Ñusta")).isEqualTo("nusta");
    }

    @Test
    void CU19_E18_cashierInSanIsidroIsOneAssignmentInThatBranch() {
        AssignmentPlan plan = AssignmentPlan.of(
                List.of(new Assignment(CAJERO.id(), false, Set.of(SAN_ISIDRO))), PROFILES, BRANCHES, Set.of());

        assertThat(plan.rows()).containsExactly(new AssignmentPlan.Row(CAJERO.id(), SAN_ISIDRO));
    }

    @Test
    void CU19_E23_eachProfileKeepsItsOwnBranches() {
        AssignmentPlan plan = AssignmentPlan.of(
                List.of(
                        new Assignment(CAJERO.id(), false, Set.of(MIRAFLORES, SAN_ISIDRO)),
                        new Assignment(RRHH.id(), false, Set.of(CENTRO))),
                PROFILES,
                BRANCHES,
                Set.of());

        assertThat(plan.rows())
                .containsExactlyInAnyOrder(
                        new AssignmentPlan.Row(CAJERO.id(), MIRAFLORES),
                        new AssignmentPlan.Row(CAJERO.id(), SAN_ISIDRO),
                        new AssignmentPlan.Row(RRHH.id(), CENTRO));
    }

    @Test
    void FR_018_administratorAppliesToAllBranchesWithoutNamingThem() {
        AssignmentPlan plan =
                AssignmentPlan.of(List.of(new Assignment(ADMIN.id(), true, Set.of())), PROFILES, BRANCHES, Set.of());

        assertThat(plan.rows()).containsExactly(new AssignmentPlan.Row(ADMIN.id(), null));
    }

    @Test
    void FR_018_allBranchesOnlyForAdministratorAndOtherProfilesNeedABranch() {
        assertThatThrownBy(() -> AssignmentPlan.of(
                        List.of(new Assignment(CAJERO.id(), true, Set.of())), PROFILES, BRANCHES, Set.of()))
                .satisfies(fields("assignments[0].allBranches"));
        assertThatThrownBy(() -> AssignmentPlan.of(
                        List.of(new Assignment(CAJERO.id(), false, Set.of())), PROFILES, BRANCHES, Set.of()))
                .satisfies(fields("assignments[0].branchIds"));
        assertThatThrownBy(() -> AssignmentPlan.of(
                        List.of(new Assignment(ADMIN.id(), false, Set.of(CENTRO))), PROFILES, BRANCHES, Set.of()))
                .satisfies(fields("assignments[0].allBranches"));
    }

    @Test
    void FR_017_unknownProfileOrBranchAndRepeatedProfileAreRejectedInTheirField() {
        assertThatThrownBy(() -> AssignmentPlan.of(
                        List.of(new Assignment(UUID.randomUUID(), false, Set.of(CENTRO))),
                        PROFILES,
                        BRANCHES,
                        Set.of()))
                .satisfies(fields("assignments[0].profileId"));
        assertThatThrownBy(() -> AssignmentPlan.of(
                        List.of(new Assignment(CAJERO.id(), false, Set.of(UUID.randomUUID()))),
                        PROFILES,
                        BRANCHES,
                        Set.of()))
                .satisfies(fields("assignments[0].branchIds"));
        assertThatThrownBy(() -> AssignmentPlan.of(
                        List.of(
                                new Assignment(CAJERO.id(), false, Set.of(CENTRO)),
                                new Assignment(CAJERO.id(), false, Set.of(MIRAFLORES))),
                        PROFILES,
                        BRANCHES,
                        Set.of()))
                .satisfies(fields("assignments[1].profileId"));
    }

    @Test
    void FR_013_inactiveProfileIsNotAssignedButAnExistingAssignmentIsKept() {
        assertThatThrownBy(() -> AssignmentPlan.of(
                        List.of(new Assignment(APAGADO.id(), false, Set.of(CENTRO))), PROFILES, BRANCHES, Set.of()))
                .isInstanceOfSatisfying(BusinessException.class, error -> {
                    assertThat(error.kind()).isEqualTo(ErrorKind.CONFLICT);
                    assertThat(error.code()).isEqualTo("PROFILE_INACTIVE");
                });

        AssignmentPlan kept = AssignmentPlan.of(
                List.of(new Assignment(APAGADO.id(), false, Set.of(CENTRO))),
                PROFILES,
                BRANCHES,
                Set.of(new AssignmentPlan.Row(APAGADO.id(), CENTRO)));
        assertThat(kept.rows()).containsExactly(new AssignmentPlan.Row(APAGADO.id(), CENTRO));
    }

    @Test
    void FR_013_inactiveProfileCannotBeExtendedToAnotherBranch() {
        assertThatThrownBy(() -> AssignmentPlan.of(
                        List.of(new Assignment(APAGADO.id(), false, Set.of(CENTRO, MIRAFLORES))),
                        PROFILES,
                        BRANCHES,
                        Set.of(new AssignmentPlan.Row(APAGADO.id(), CENTRO))))
                .isInstanceOfSatisfying(
                        BusinessException.class,
                        error -> assertThat(error.code()).isEqualTo("PROFILE_INACTIVE"));
    }

    @Test
    void CU19_E18_temporaryPasswordIsFourWordsAndANumberAndExpiresInTwentyFourHours() {
        TemporaryPassword password = TemporaryPassword.generate(
                PasswordWords.load(), RandomGenerator.of("L64X128MixRandom"), "rsalinas", NOW);

        assertThat(password.value()).matches("^([a-z]{3,8}|[1-9][0-9])(-([a-z]{3,8}|[1-9][0-9])){4}$");
        assertThat(password.value().split("-"))
                .filteredOn(part -> part.matches("[0-9]+"))
                .hasSize(1);
        assertThat(password.issuedAt()).isEqualTo(NOW);
        assertThat(password.expiresAt()).isEqualTo(Instant.parse("2027-02-05T13:05:00Z"));
    }

    @Test
    void CU19_E20_temporaryPasswordNeverIncludesTheUsername() {
        PasswordWords words = new PasswordWords(List.of("mesa", "luna"));

        TemporaryPassword password =
                TemporaryPassword.generate(words, RandomGenerator.of("L64X128MixRandom"), "mesa", NOW);

        assertThat(password.value()).doesNotContain("mesa").hasSizeGreaterThanOrEqualTo(8);
    }

    @Test
    void FR_021_temporaryPasswordDoesNotShowInLogs() {
        TemporaryPassword password = TemporaryPassword.generate(
                PasswordWords.load(), RandomGenerator.of("L64X128MixRandom"), "rsalinas", NOW);

        assertThat(password.toString()).doesNotContain(password.value());
    }

    @Test
    void R13_wordListHas2048DistinctWordsEasyToDictate() {
        List<String> words = PasswordWords.load().words();

        assertThat(words).hasSize(2048).doesNotHaveDuplicates().allMatch(word -> word.matches("[a-z]{3,8}"));
    }

    @Test
    void CU19_E22_sameCreationHasSameFingerprintAndAnyChangeAltersIt() {
        UserCreation creation = new UserCreation(
                Username.of("RSalinas"),
                PersonData.of("Rocío Salinas", null),
                new Assignment(CAJERO.id(), false, Set.of(SAN_ISIDRO, CENTRO)));
        UserCreation sameInOtherOrder = new UserCreation(
                Username.of("rsalinas"),
                PersonData.of("Rocío Salinas ", ""),
                new Assignment(CAJERO.id(), false, Set.of(CENTRO, SAN_ISIDRO)));
        UserCreation otherBranch = new UserCreation(
                Username.of("rsalinas"),
                PersonData.of("Rocío Salinas", null),
                new Assignment(CAJERO.id(), false, Set.of(SAN_ISIDRO)));

        assertThat(creation.fingerprint()).hasSize(64).isEqualTo(sameInOtherOrder.fingerprint());
        assertThat(creation.fingerprint()).isNotEqualTo(otherBranch.fingerprint());
    }

    private static java.util.function.Consumer<Throwable> fields(String field) {
        return error -> assertThat(error).isInstanceOfSatisfying(BusinessException.class, business -> {
            assertThat(business.kind()).isEqualTo(ErrorKind.INVALID);
            assertThat(business.errors()).extracting(FieldError::field).containsExactly(field);
        });
    }
}
