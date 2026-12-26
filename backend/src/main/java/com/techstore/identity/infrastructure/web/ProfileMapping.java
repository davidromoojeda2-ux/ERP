package com.techstore.identity.infrastructure.web;

import com.techstore.identity.application.port.in.ViewProfileUseCase.PersonRef;
import com.techstore.identity.application.port.in.ViewProfileUseCase.ProfileView;
import com.techstore.identity.domain.access.LimitKind;
import com.techstore.identity.domain.access.Limits;
import com.techstore.identity.domain.access.PermissionCatalog.Action;
import com.techstore.identity.domain.access.PermissionCatalog.CatalogModule;
import com.techstore.identity.domain.profile.ProfileContent;
import com.techstore.identity.domain.profile.ProfileDiff.LimitChange;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.FieldError;
import contract.admin.model.BlockedAction;
import contract.admin.model.Change;
import contract.admin.model.LimitName;
import contract.admin.model.NamedRef;
import contract.admin.model.PermissionCatalog;
import contract.admin.model.PermissionCatalogIncompatiblePairsInner;
import contract.admin.model.PermissionCatalogModulesInner;
import contract.admin.model.PermissionCatalogModulesInnerPermissionsInner;
import contract.admin.model.ProfileDetail;
import contract.admin.model.ProfilePreview;
import java.util.List;
import java.util.Set;

/** Perfiles y catálogo, entre los casos de uso y el contrato. */
final class ProfileMapping {

    private ProfileMapping() {}

    static ProfileDetail detail(ProfileView view) {
        return new ProfileDetail(
                        view.id(),
                        view.name(),
                        view.initial(),
                        view.administrator(),
                        view.active(),
                        view.permissions(),
                        limits(view.limits()),
                        people(view.people()),
                        view.blocked().stream()
                                .map(blocked -> new BlockedAction(
                                        BlockedAction.ActionEnum.fromValue(
                                                blocked.operation().name()),
                                        blocked.code()))
                                .toList(),
                        view.grantable(),
                        limits(view.grantableLimits()))
                .lastChange(
                        view.lastChange() == null
                                ? null
                                : new Change(
                                        view.lastChange().byName(),
                                        UserMapping.time(view.lastChange().at())));
    }

    static ProfilePreview preview(
            com.techstore.identity.application.port.in.EditProfileUseCase.ProfilePreview preview) {
        return new ProfilePreview(
                codes(preview.diff().gained()),
                codes(preview.diff().lost()),
                preview.diff().limits().stream().map(ProfileMapping::change).toList(),
                preview.menu().stream().map(UserMapping::module).toList(),
                people(preview.affected()),
                people(preview.needingCode()),
                preview.warnings());
    }

    static PermissionCatalog catalog(com.techstore.identity.domain.access.PermissionCatalog catalog) {
        return new PermissionCatalog(
                catalog.modules().stream().map(ProfileMapping::module).toList(),
                catalog.pairs().stream()
                        .map(pair ->
                                new PermissionCatalogIncompatiblePairsInner(pair.first(), pair.second(), pair.label()))
                        .toList());
    }

    /** El contrato no acepta {@code null} dentro de la lista ni en un límite; lo que falta vale 0 (FR-010). */
    static ProfileContent content(Set<String> permissions, contract.admin.model.Limits limits) {
        if (permissions.stream().anyMatch(code -> code == null)) {
            throw invalid("permissions");
        }
        return new ProfileContent(
                permissions,
                new Limits(
                        amount(LimitKind.DISCOUNT_PCT, limits.getDiscountPct()),
                        amount(LimitKind.VOID_AMOUNT, limits.getVoidAmount()),
                        amount(LimitKind.RETURN_AMOUNT, limits.getReturnAmount()),
                        amount(LimitKind.PO_APPROVAL_AMOUNT, limits.getPoApprovalAmount())));
    }

    static contract.admin.model.Limits limits(Limits limits) {
        return new contract.admin.model.Limits()
                .discountPct(limits.discountPct())
                .voidAmount(limits.voidAmount())
                .returnAmount(limits.returnAmount())
                .poApprovalAmount(limits.poApprovalAmount());
    }

    private static int amount(LimitKind limit, Integer value) {
        if (value == null) {
            throw invalid("limits." + limit.field());
        }
        return value;
    }

    private static BusinessException invalid(String field) {
        return BusinessException.invalid(List.of(new FieldError(field, "INVALID_FORMAT", "Revisa cómo está escrito.")));
    }

    private static PermissionCatalogModulesInner module(CatalogModule module) {
        return new PermissionCatalogModulesInner(
                        module.code(),
                        module.name(),
                        module.actions().stream().map(ProfileMapping::action).toList(),
                        module.limits().stream().map(ProfileMapping::name).toList())
                .group(module.group());
    }

    private static PermissionCatalogModulesInnerPermissionsInner action(Action action) {
        return new PermissionCatalogModulesInnerPermissionsInner(
                action.code(),
                PermissionCatalogModulesInnerPermissionsInner.ActionEnum.fromValue(action.kind()),
                action.label(),
                action.sensitive(),
                action.administratorOnly());
    }

    private static contract.admin.model.LimitChange change(LimitChange change) {
        return new contract.admin.model.LimitChange(name(change.limit()), change.before(), change.after());
    }

    private static LimitName name(LimitKind limit) {
        return LimitName.fromValue(limit.field());
    }

    private static List<String> codes(List<Action> actions) {
        return actions.stream().map(Action::code).toList();
    }

    private static List<NamedRef> people(List<PersonRef> people) {
        return people.stream()
                .map(person -> new NamedRef(person.id(), person.name()))
                .toList();
    }
}
