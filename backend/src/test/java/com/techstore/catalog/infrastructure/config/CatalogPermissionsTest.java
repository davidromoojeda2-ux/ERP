package com.techstore.catalog.infrastructure.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.InitialProfile;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.api.PermissionDefinition;
import com.techstore.pricing.api.PricingPermissions;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Quién recibe de fábrica cada acción del catálogo (docs/02 §3.2, FR-026 y FR-027). */
class CatalogPermissionsTest {

    private static final AppModuleDefinition MODULE = CatalogModule.definition();

    @Test
    void FR_026_theAdministratorGetsThemAll() {
        assertThat(heldBy(InitialProfile.ADMIN))
                .containsExactly(
                        "product:view",
                        "product:create",
                        "product:edit",
                        "product:delete",
                        "product:export",
                        "price:edit",
                        "product_cost:view",
                        "warranty_policy:edit");
        assertThat(MODULE.permissions())
                .extracting(PermissionDefinition::code)
                .containsExactlyElementsOf(heldBy(InitialProfile.ADMIN));
    }

    @Test
    void FR_026_theBuyerSeesCreatesEditsAndExports() {
        assertThat(heldBy(InitialProfile.COMPRADOR))
                .containsExactly("product:view", "product:create", "product:edit", "product:export");
    }

    @Test
    void FR_026_nobodyElseGetsAny() {
        assertThat(MODULE.permissions())
                .flatExtracting(PermissionDefinition::initialProfiles)
                .containsOnly(InitialProfile.ADMIN, InitialProfile.COMPRADOR);
    }

    @Test
    void theyComeInTheBasicPackageAndNeedNoPhoneCode() {
        assertThat(MODULE.packageCode()).isEqualTo(PackageCode.BASIC);
        assertThat(MODULE.view().code()).isEqualTo("product:view");
        assertThat(MODULE.permissions()).noneMatch(PermissionDefinition::sensitive);
        assertThat(MODULE.permissions()).extracting(PermissionDefinition::code).contains(PricingPermissions.PRICE_EDIT);
    }

    private static List<String> heldBy(InitialProfile profile) {
        return MODULE.permissions().stream()
                .filter(permission -> permission.initialProfiles().contains(profile))
                .map(PermissionDefinition::code)
                .toList();
    }
}
