package com.techstore.identity.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class AppModuleDefinitionTest {

    private static final PermissionDefinition VIEW =
            permission("sale:view", PermissionAction.VIEW, InitialProfile.CAJERO);

    @Test
    void RN_24_viewIsNeededForTheRest() {
        PermissionDefinition create = permission("sale:create", PermissionAction.CREATE, InitialProfile.CAJERO);

        assertThat(module(VIEW, create).view()).isEqualTo(VIEW);
        assertThatIllegalArgumentException().isThrownBy(() -> module(create));
        assertThatIllegalArgumentException()
                .isThrownBy(
                        () -> module(VIEW, permission("sale:print", PermissionAction.PRINT, InitialProfile.CONTADOR)));
    }

    @Test
    void rejectsWrongCodes() {
        assertThatIllegalArgumentException().isThrownBy(() -> module(VIEW, VIEW));
        assertThatIllegalArgumentException()
                .isThrownBy(() -> module(
                        VIEW,
                        permission("sale:create", PermissionAction.CREATE),
                        permission("sale:create", PermissionAction.OWN)));
        assertThatIllegalArgumentException().isThrownBy(() -> permission("Ventas", PermissionAction.VIEW));
        assertThatIllegalArgumentException()
                .as("más largo no cabe en el registro de cambios")
                .isThrownBy(() -> permission("sale:" + "v".repeat(56), PermissionAction.VIEW));
    }

    @Test
    void administratorOnlyPermissionReachesNobodyElse() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> new PermissionDefinition(
                        "profile:delegate",
                        PermissionAction.OWN,
                        "Designar a otros",
                        true,
                        true,
                        Set.of(InitialProfile.GERENTE)));
    }

    private static PermissionDefinition permission(
            String code, PermissionAction action, InitialProfile... initialProfiles) {
        return new PermissionDefinition(code, action, code, false, false, Set.of(initialProfiles));
    }

    private static AppModuleDefinition module(PermissionDefinition... permissions) {
        return new AppModuleDefinition(
                "sales", "Ventas", PackageCode.BASIC, null, 40, List.of(permissions), Set.of(), List.of());
    }
}
