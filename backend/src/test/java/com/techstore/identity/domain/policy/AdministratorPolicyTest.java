package com.techstore.identity.domain.policy;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.identity.domain.access.PermissionCatalog.Action;
import com.techstore.identity.domain.access.PermissionCatalog.CatalogModule;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/** Siempre queda alguien que administre los accesos (T063, FR-027, RN-25). */
class AdministratorPolicyTest {

    private static final UUID ELENA = UUID.randomUUID();
    private static final UUID BEATRIZ = UUID.randomUUID();

    private static final PermissionCatalog CATALOG = new PermissionCatalog(
            List.of(
                    module("sales", action("sale:view", "VIEW")),
                    module("users", action("user:view", "VIEW"), action("user:edit", "EDIT")),
                    module("profiles", action("profile:view", "VIEW"), action("profile:edit", "EDIT"))),
            List.of());

    @Test
    void CU19_E27_theOnlyActiveAdministratorDoesNotLoseTheProfileWhoeverTries() {
        assertThatThrownBy(() -> AdministratorPolicy.checkLoss(ELENA, ELENA, false))
                .satisfies(rejected(ErrorKind.CONFLICT, "LAST_ADMINISTRATOR"));
        assertThatThrownBy(() -> AdministratorPolicy.checkLoss(BEATRIZ, ELENA, false))
                .satisfies(rejected(ErrorKind.CONFLICT, "LAST_ADMINISTRATOR"));
    }

    @Test
    void CU19_E28_withTwoAdministratorsOnlyTheOtherOneMayTakeItAway() {
        assertThatThrownBy(() -> AdministratorPolicy.checkLoss(ELENA, ELENA, true))
                .satisfies(rejected(ErrorKind.FORBIDDEN, "OWN_ACCOUNT"));
        assertThatCode(() -> AdministratorPolicy.checkLoss(BEATRIZ, ELENA, true))
                .doesNotThrowAnyException();
    }

    @Test
    void CU19_E29_theProfileKeepsEveryActionOfUsersAndProfiles() {
        Set<String> all = Set.of("sale:view", "user:view", "user:edit", "profile:view", "profile:edit");

        for (String kept : List.of("user:view", "user:edit", "profile:view", "profile:edit")) {
            assertThatThrownBy(() -> AdministratorPolicy.checkContent(without(all, kept), CATALOG))
                    .as(kept)
                    .satisfies(rejected(ErrorKind.CONFLICT, "ADMINISTRATOR_PROFILE_PROTECTED"));
        }
        assertThatCode(() -> AdministratorPolicy.checkContent(without(all, "sale:view"), CATALOG))
                .doesNotThrowAnyException();
    }

    private static Set<String> without(Set<String> permissions, String gone) {
        return permissions.stream()
                .filter(permission -> !permission.equals(gone))
                .collect(Collectors.toSet());
    }

    private static CatalogModule module(String code, Action... actions) {
        return new CatalogModule(code, code, null, List.of(actions), List.of());
    }

    private static Action action(String code, String kind) {
        return new Action(code, kind, code, false, false);
    }

    private static Consumer<Throwable> rejected(ErrorKind kind, String code) {
        return error -> assertThat(error).isInstanceOfSatisfying(BusinessException.class, rejected -> {
            assertThat(rejected.kind()).isEqualTo(kind);
            assertThat(rejected.code()).isEqualTo(code);
        });
    }
}
