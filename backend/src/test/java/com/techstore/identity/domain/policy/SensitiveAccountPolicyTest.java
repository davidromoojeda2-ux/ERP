package com.techstore.identity.domain.policy;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.techstore.identity.domain.policy.SensitiveAccountPolicy.Keeper;
import com.techstore.identity.domain.policy.SensitiveAccountPolicy.Person;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.EnumSource.Mode;

/** Quién puede cuidar la cuenta de quién (T071, CU-19-E44, FR-028, FR-029). */
class SensitiveAccountPolicyTest {

    private static final UUID CENTRO = UUID.randomUUID();
    private static final UUID MIRAFLORES = UUID.randomUUID();
    private static final UUID RAUL = UUID.randomUUID();
    private static final UUID ELENA = UUID.randomUUID();
    private static final UUID OTHER = UUID.randomUUID();

    private static final Keeper ADMINISTRATOR = new Keeper(ELENA, true, Set.of(CENTRO, MIRAFLORES));
    private static final Keeper MANAGER = new Keeper(RAUL, false, Set.of(CENTRO));

    @ParameterizedTest
    @EnumSource(AccountAction.class)
    void CU19_E44_onlyTheAdministratorHandlesWhoHasSensitiveAccess(AccountAction action) {
        Person silvia = new Person(OTHER, true, Set.of(CENTRO));

        assertThatThrownBy(() -> SensitiveAccountPolicy.check(action, MANAGER, silvia))
                .satisfies(rejected("SENSITIVE_ACCOUNT"));
        assertThatCode(() -> SensitiveAccountPolicy.check(action, ADMINISTRATOR, silvia))
                .doesNotThrowAnyException();
    }

    @ParameterizedTest
    @EnumSource(AccountAction.class)
    void CU19_E44_theManagerHandlesPeopleWithoutSensitiveAccessOfTheirBranches(AccountAction action) {
        assertThatCode(() -> SensitiveAccountPolicy.check(action, MANAGER, new Person(OTHER, false, Set.of(CENTRO))))
                .doesNotThrowAnyException();
    }

    @ParameterizedTest
    @EnumSource(AccountAction.class)
    void FR_028_everyBranchOfThePersonMustBeTheirs(AccountAction action) {
        Person jorge = new Person(OTHER, false, Set.of(CENTRO, MIRAFLORES));

        assertThatThrownBy(() -> SensitiveAccountPolicy.check(action, MANAGER, jorge))
                .satisfies(rejected("OUTSIDE_BRANCHES"));
    }

    @ParameterizedTest
    @EnumSource(
            value = AccountAction.class,
            names = {"GIVE_PASSWORD", "REMOVE_PHONE", "UNLOCK", "DEACTIVATE", "REACTIVATE"})
    void FR_029_notEvenTheAdministratorDoesItOnTheirOwnAccount(AccountAction action) {
        assertThatThrownBy(() ->
                        SensitiveAccountPolicy.check(action, ADMINISTRATOR, new Person(ELENA, true, Set.of(CENTRO))))
                .satisfies(rejected("OWN_ACCOUNT"));
        assertThatThrownBy(() -> SensitiveAccountPolicy.check(action, MANAGER, new Person(RAUL, true, Set.of(CENTRO))))
                .satisfies(rejected("OWN_ACCOUNT"));
    }

    @ParameterizedTest
    @EnumSource(
            value = AccountAction.class,
            mode = Mode.EXCLUDE,
            names = {"GIVE_PASSWORD", "REMOVE_PHONE", "UNLOCK", "DEACTIVATE", "REACTIVATE"})
    void theAdministratorDoesTheRestOnTheirOwnAccount(AccountAction action) {
        assertThatCode(() ->
                        SensitiveAccountPolicy.check(action, ADMINISTRATOR, new Person(ELENA, true, Set.of(CENTRO))))
                .doesNotThrowAnyException();
    }

    @Test
    void whatIsAllowedIsWhatTheCheckLetsThrough() {
        Person marco = new Person(OTHER, false, Set.of(CENTRO));

        assertThat(SensitiveAccountPolicy.allows(AccountAction.UNLOCK, MANAGER, marco))
                .isTrue();
        assertThat(SensitiveAccountPolicy.allows(
                        AccountAction.UNLOCK, MANAGER, new Person(OTHER, true, Set.of(CENTRO))))
                .isFalse();
    }

    private static Consumer<Throwable> rejected(String code) {
        return error -> assertThat(error).isInstanceOfSatisfying(BusinessException.class, rejected -> {
            assertThat(rejected.kind()).isEqualTo(ErrorKind.FORBIDDEN);
            assertThat(rejected.code()).isEqualTo(code);
        });
    }
}
