package com.techstore.identity.domain.profile;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import com.techstore.identity.domain.access.LimitKind;
import com.techstore.identity.domain.access.Limits;
import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.identity.domain.access.PermissionCatalog.Action;
import com.techstore.identity.domain.access.PermissionCatalog.CatalogModule;
import com.techstore.identity.domain.access.PermissionCatalog.Pair;
import com.techstore.identity.domain.profile.ProfileDiff.LimitChange;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import com.techstore.shared.error.FieldError;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import org.junit.jupiter.api.Test;

/** Reglas de un perfil: nombre, acciones, límites, copia y qué cambia (specs/007 US2, FR-007, FR-008, FR-010). */
class ProfileTest {

    private static final Limits NONE = new Limits(0, 0, 0, 0);

    /** Compras y Ventas como en el prototipo; Finanzas no está: es lo que pasa con lo no contratado. */
    private static final PermissionCatalog CATALOG = new PermissionCatalog(
            List.of(
                    new CatalogModule(
                            "purchasing",
                            "Compras",
                            null,
                            List.of(
                                    action("purchase:view", "VIEW", "Ver"),
                                    action("purchase:create", "CREATE", "Crear"),
                                    action("purchase:approve", "APPROVE", "Aprobar")),
                            List.of()),
                    new CatalogModule(
                            "sales",
                            "Ventas",
                            null,
                            List.of(action("sale:view", "VIEW", "Ver"), action("sale:void", "VOID", "Anular")),
                            List.of(LimitKind.DISCOUNT_PCT, LimitKind.VOID_AMOUNT)),
                    new CatalogModule(
                            "profiles",
                            "Perfiles y permisos",
                            "Administración",
                            List.of(
                                    new Action("profile:view", "VIEW", "Ver", true, false),
                                    new Action("profile:edit", "EDIT", "Editar", true, false),
                                    new Action("profile:delegate", "OWN", "Designar a otros", true, true)),
                            List.of())),
            List.of(new Pair("purchase:create", "purchase:approve", "crear y aprobar órdenes de compra")));

    private static final Profile CASHIER = profile(false, Set.of("sale:view", "sale:void"), new Limits(15, 3000, 0, 0));
    private static final Profile ADMINISTRATOR = profile(
            true, Set.of("sale:view", "profile:view", "profile:edit", "profile:delegate"), new Limits(0, 0, 0, 0));

    @Test
    void CU19_E10_theSameNameWithOtherAccentsCaseOrSpacesIsTheSameName() {
        ProfileName name = ProfileName.of("  Técnico  de Tienda ");

        assertThat(name.value()).isEqualTo("Técnico de Tienda");
        assertThat(name.key()).isEqualTo(ProfileName.of("TECNICO DE TIENDA").key());
    }

    @Test
    void FR_007_aNameHasOneToSixtyCharacters() {
        assertThat(ProfileName.of("a".repeat(60)).value()).hasSize(60);
        for (String wrong : new String[] {null, "", "   ", "a".repeat(61)}) {
            assertThatThrownBy(() -> ProfileName.of(wrong)).satisfies(invalid("name", "INVALID"));
        }
    }

    /** Sus letras se separan al quitar tildes; la columna guarda 60. */
    @Test
    void FR_007_aNameInAnotherAlphabetAlsoFits() {
        assertThat(ProfileName.of("한".repeat(60)).key()).hasSize(60);
    }

    @Test
    void CU19_E11_noActionStaysOnWithoutSeeingItsModule() {
        ProfileContent withoutView = new ProfileContent(Set.of("sale:view", "purchase:create"), NONE);

        assertThatThrownBy(() -> CASHIER.edit(CASHIER.name(), withoutView, CATALOG))
                .satisfies(invalid("permissions", "VIEW_REQUIRED"));

        ProfileContent withView = new ProfileContent(Set.of("sale:view", "purchase:view", "purchase:create"), NONE);
        assertThat(CASHIER.edit(CASHIER.name(), withView, CATALOG).content()).isEqualTo(withView);
    }

    @Test
    void CU19_E16_limitsGoFromZeroToTheirMaximum() {
        assertThat(edited(new Limits(0, 0, 0, 0)).content().limits().discountPct())
                .isZero();
        assertThat(edited(new Limits(100, 999_999, 0, 0)).content().limits().voidAmount())
                .isEqualTo(999_999);

        assertThatThrownBy(() -> edited(new Limits(101, 0, 0, 0)))
                .satisfies(invalid("limits.discountPct", "OUT_OF_RANGE"));
        assertThatThrownBy(() -> edited(new Limits(0, 1_000_000, 0, 0)))
                .satisfies(invalid("limits.voidAmount", "OUT_OF_RANGE"));
        assertThatThrownBy(() -> edited(new Limits(-1, 0, 0, 0)))
                .satisfies(invalid("limits.discountPct", "OUT_OF_RANGE"));
    }

    @Test
    void RFLIC01_E15_whatIsNotInTheCatalogGetsTheSameAnswerAsWhatDoesNotExist() {
        for (String unknown : List.of("finance:view", "invented:view")) {
            ProfileContent content = new ProfileContent(Set.of("sale:view", unknown), NONE);
            assertThatThrownBy(() -> CASHIER.edit(CASHIER.name(), content, CATALOG))
                    .satisfies(invalid("permissions", "INVALID"));
        }
        assertThatThrownBy(() -> edited(new Limits(0, 0, 0, 500)))
                .satisfies(invalid("limits.poApprovalAmount", "INVALID"));
    }

    @Test
    void R7_onlyTheAdministratorMayDesignateOthers() {
        ProfileContent content = new ProfileContent(Set.of("profile:view", "profile:delegate"), NONE);

        assertThatThrownBy(() -> CASHIER.edit(CASHIER.name(), content, CATALOG))
                .satisfies(invalid("permissions", "ONLY_ADMINISTRATOR"));
    }

    @Test
    void RN25_theAdministratorKeepsEverythingAboutProfilesAndStaysActive() {
        ProfileContent withoutEdit = new ProfileContent(Set.of("profile:view", "profile:delegate"), NONE);
        ProfileContent withoutSales =
                new ProfileContent(Set.of("profile:view", "profile:edit", "profile:delegate"), NONE);

        assertThatThrownBy(() -> ADMINISTRATOR.edit(ADMINISTRATOR.name(), withoutEdit, CATALOG))
                .satisfies(conflict("ADMINISTRATOR_PROFILE_PROTECTED"));
        assertThatThrownBy(ADMINISTRATOR::deactivate).satisfies(conflict("ADMINISTRATOR_PROFILE_PROTECTED"));
        assertThat(ADMINISTRATOR
                        .edit(ADMINISTRATOR.name(), withoutSales, CATALOG)
                        .content())
                .isEqualTo(withoutSales);
    }

    @Test
    void CU19_E9_theCopyHasTheSameAndChangesOnItsOwn() {
        Profile copy = CASHIER.copyAs(UUID.randomUUID(), ProfileName.of("Cajero de campaña"), CATALOG);
        assertThat(copy.content()).isEqualTo(CASHIER.content());
        assertThat(copy.active()).isTrue();

        Profile changed = copy.edit(copy.name(), new ProfileContent(Set.of("sale:view"), NONE), CATALOG);

        assertThat(changed.content().permissions()).containsExactly("sale:view");
        assertThat(CASHIER.content().permissions()).containsExactlyInAnyOrder("sale:view", "sale:void");
        assertThat(CASHIER.content().limits().discountPct()).isEqualTo(15);
    }

    @Test
    void R7_aCopyOfTheAdministratorIsNotAnAdministrator() {
        Profile copy = ADMINISTRATOR.copyAs(UUID.randomUUID(), ProfileName.of("Encargada"), CATALOG);

        assertThat(copy.administrator()).isFalse();
        assertThat(copy.content().permissions()).containsExactlyInAnyOrder("sale:view", "profile:view", "profile:edit");
    }

    @Test
    void CU19_E13_theDifferenceSaysWhatIsGainedLostAndTheLimitBefore() {
        ProfileContent after =
                new ProfileContent(Set.of("sale:view", "purchase:view", "purchase:create"), new Limits(20, 3000, 0, 0));

        ProfileDiff diff = ProfileDiff.between(CASHIER.content(), after, CATALOG);

        assertThat(diff.gained()).extracting(Action::code).containsExactly("purchase:view", "purchase:create");
        assertThat(diff.lost()).extracting(Action::code).containsExactly("sale:void");
        assertThat(diff.limits()).containsExactly(new LimitChange(LimitKind.DISCOUNT_PCT, 15, 20));
        assertThat(diff.isEmpty()).isFalse();
        assertThat(ProfileDiff.between(after, after, CATALOG).isEmpty()).isTrue();
    }

    @Test
    void CU19_E30_creatingAndApprovingTogetherGivesAWarning() {
        assertThat(CATALOG.warnings(Set.of("purchase:view", "purchase:create", "purchase:approve")))
                .containsExactly("crear y aprobar órdenes de compra");
        assertThat(CATALOG.warnings(Set.of("purchase:view", "purchase:create"))).isEmpty();
    }

    @Test
    void RFLIC01_E14_aPairWithSomethingNotContractedIsNotNamed() {
        PermissionCatalog catalog = new PermissionCatalog(
                CATALOG.modules(), List.of(new Pair("purchase:create", "finance:approve", "comprar y pagar")));

        assertThat(catalog.pairs()).isEmpty();
    }

    private static Profile edited(Limits limits) {
        return CASHIER.edit(CASHIER.name(), new ProfileContent(CASHIER.content().permissions(), limits), CATALOG);
    }

    private static Profile profile(boolean administrator, Set<String> permissions, Limits limits) {
        return new Profile(
                UUID.randomUUID(),
                administrator,
                ProfileName.of("Cajero"),
                true,
                new ProfileContent(permissions, limits));
    }

    private static Action action(String code, String kind, String label) {
        return new Action(code, kind, label, false, false);
    }

    private static Consumer<Throwable> invalid(String field, String code) {
        return error -> assertThat(error).isInstanceOfSatisfying(BusinessException.class, business -> {
            assertThat(business.kind()).isEqualTo(ErrorKind.INVALID);
            assertThat(business.errors())
                    .extracting(FieldError::field, FieldError::code)
                    .containsExactly(tuple(field, code));
        });
    }

    private static Consumer<Throwable> conflict(String code) {
        return error -> assertThat(error).isInstanceOfSatisfying(BusinessException.class, business -> {
            assertThat(business.kind()).isEqualTo(ErrorKind.CONFLICT);
            assertThat(business.code()).isEqualTo(code);
        });
    }
}
