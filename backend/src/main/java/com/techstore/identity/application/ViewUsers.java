package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.in.ViewUsersUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.application.port.out.UserAccountStore.SearchQuery;
import com.techstore.identity.application.port.out.UserAccountStore.SearchResult;
import com.techstore.identity.application.port.out.UserAccountStore.Visibility;
import com.techstore.identity.domain.user.SearchKey;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Lista y ficha de personas (FR-019). Cada quien ve solo a quien tiene un perfil en sus sucursales; el Administrador,
 * a todos (CU-19-E5). Quien solo asigna perfiles no ve usuario, estado ni último ingreso (FR-034).
 */
@Service
class ViewUsers implements ViewUsersUseCase {

    private final CurrentAuthorization current;
    private final UserAccountStore store;
    private final AccountProvider accounts;

    ViewUsers(CurrentAuthorization current, UserAccountStore store, AccountProvider accounts) {
        this.current = current;
        this.store = store;
        this.accounts = accounts;
    }

    @Override
    public UserPage list(UserSearch search) {
        AuthorizationContext context = current.get();
        Visibility visibility = visibility(context);
        String text = search.text() == null || search.text().isBlank() ? null : SearchKey.of(search.text());
        Set<UUID> locked = visibility.withAccountData() ? accounts.lockedAccounts() : Set.of();
        SearchResult result = store.search(
                new SearchQuery(text, search.branchId(), visibility, locked, search.page(), search.size()));
        return new UserPage(result.rows(), search.page(), search.size(), result.total());
    }

    @Override
    public UserView get(UUID userId) {
        AuthorizationContext context = current.get();
        Visibility visibility = visibility(context);
        Account target = store.find(userId)
                .filter(account -> store.isVisible(userId, visibility))
                .orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "USER_NOT_FOUND"));
        UserSummary summary = store.summary(userId);
        if (!visibility.withAccountData()) {
            summary = withoutAccountData(summary);
        } else if (target.active() && accounts.lockedAccounts().contains(target.keycloakSub())) {
            summary = withStatus(summary, "LOCKED");
        }
        return new UserView(summary, allowedActions(context, target));
    }

    private static Visibility visibility(AuthorizationContext context) {
        Set<UUID> branches = new HashSet<>(context.branchesWith(IdentityPermissions.USER_VIEW));
        branches.addAll(context.branchesWith(IdentityPermissions.PROFILE_ASSIGN));
        return new Visibility(context.administrator(), branches, context.allows(IdentityPermissions.USER_VIEW));
    }

    /** Hasta US6 y US7 solo el Administrador cambia cuentas (puerta de T036). */
    private static List<Action> allowedActions(AuthorizationContext context, Account target) {
        List<Action> actions = new ArrayList<>();
        if (!context.administrator()) {
            return actions;
        }
        if (context.allows(IdentityPermissions.USER_EDIT)) {
            actions.add(Action.EDIT_DATA);
        }
        if (context.allows(IdentityPermissions.PROFILE_ASSIGN)) {
            actions.add(Action.ASSIGN);
        }
        boolean other = !context.userId().equals(target.id());
        if (other && target.phoneConnected() && context.allows(IdentityPermissions.USER_EDIT)) {
            actions.add(Action.REMOVE_PHONE);
        }
        return actions;
    }

    private static UserSummary withoutAccountData(UserSummary summary) {
        return new UserSummary(
                summary.id(),
                summary.displayName(),
                null,
                null,
                null,
                false,
                null,
                summary.version(),
                summary.profiles(),
                summary.modules());
    }

    private static UserSummary withStatus(UserSummary summary, String status) {
        return new UserSummary(
                summary.id(),
                summary.displayName(),
                summary.username(),
                summary.email(),
                status,
                summary.phoneConnected(),
                summary.lastLoginAt(),
                summary.version(),
                summary.profiles(),
                summary.modules());
    }
}
