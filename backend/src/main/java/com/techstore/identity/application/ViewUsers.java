package com.techstore.identity.application;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.api.OpenSessions;
import com.techstore.identity.application.port.in.RemoveUserPhoneUseCase.UserSummary;
import com.techstore.identity.application.port.in.ViewUsersUseCase;
import com.techstore.identity.application.port.out.AccountProvider;
import com.techstore.identity.application.port.out.AccountProvider.AccountState;
import com.techstore.identity.application.port.out.AccountProvider.AppSession;
import com.techstore.identity.application.port.out.UserAccountStore;
import com.techstore.identity.application.port.out.UserAccountStore.Account;
import com.techstore.identity.application.port.out.UserAccountStore.SearchQuery;
import com.techstore.identity.application.port.out.UserAccountStore.SearchResult;
import com.techstore.identity.application.port.out.UserAccountStore.Visibility;
import com.techstore.identity.application.port.out.UserLogins;
import com.techstore.identity.application.port.out.UserLogins.LoginState;
import com.techstore.identity.domain.account.SessionCutoff;
import com.techstore.identity.domain.policy.AccountAction;
import com.techstore.identity.domain.user.SearchKey;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.stream.Stream;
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
    private final UserLogins logins;
    private final OpenSessions openSessions;
    private final AccountCare care;

    ViewUsers(
            CurrentAuthorization current,
            UserAccountStore store,
            AccountProvider accounts,
            UserLogins logins,
            OpenSessions openSessions,
            AccountCare care) {
        this.current = current;
        this.store = store;
        this.accounts = accounts;
        this.logins = logins;
        this.openSessions = openSessions;
        this.care = care;
    }

    @Override
    public UserPage list(UserSearch search) {
        AuthorizationContext context = current.get();
        Visibility visibility = AccountCare.visibility(context);
        String text = search.text() == null || search.text().isBlank() ? null : SearchKey.of(search.text());
        Set<UUID> locked = visibility.withAccountData() ? accounts.lockedAccounts() : Set.of();
        SearchResult result = store.search(
                new SearchQuery(text, search.branchId(), visibility, locked, search.page(), search.size()));
        return new UserPage(result.rows(), search.page(), search.size(), result.total());
    }

    @Override
    public UserView get(UUID userId) {
        AuthorizationContext context = current.get();
        Visibility visibility = AccountCare.visibility(context);
        Account target = store.find(userId)
                .filter(account -> store.isVisible(userId, visibility))
                .orElseThrow(() -> new BusinessException(ErrorKind.NOT_FOUND, "USER_NOT_FOUND"));
        UserSummary summary = store.summary(userId);
        if (!visibility.withAccountData()) {
            return new UserView(withoutAccountData(summary), null, List.of(), allowedActions(context, target, false));
        }
        // De baja no puede entrar: no hay bloqueo ni sesiones que mostrar
        Optional<AccountState> state = target.active() ? accounts.stateOf(target.keycloakSub()) : Optional.empty();
        AccountProvider.Lock lock = state.map(AccountState::lock).orElse(null);
        if (lock != null) {
            summary = withStatus(summary, "LOCKED");
        }
        return new UserView(
                summary,
                lock == null ? null : new Lock(lock.since(), lock.until()),
                target.active()
                        ? sessions(
                                target.keycloakSub(),
                                state.map(AccountState::appSessions).orElse(List.of()))
                        : List.of(),
                allowedActions(context, target, lock != null));
    }

    /** Las que todavía sirven: el corte del ERP rige antes de que Keycloak termine de cerrarlas (research R14). */
    private List<OpenSession> sessions(UUID keycloakSub, List<AppSession> app) {
        SessionCutoff cutoff =
                logins.findByKeycloakSub(keycloakSub).map(LoginState::cutoff).orElse(SessionCutoff.NONE);
        return Stream.concat(
                        openSessions.of(keycloakSub).stream()
                                .filter(web -> cutoff.allows(web.startedAt(), web.sessionId()))
                                .map(web -> new OpenSession(
                                        Channel.WEB,
                                        Objects.requireNonNullElse(web.client(), "Navegador"),
                                        web.startedAt())),
                        app.stream()
                                .filter(session -> cutoff.allows(session.startedAt(), session.id()))
                                .map(session -> new OpenSession(Channel.APP, "App del celular", session.startedAt())))
                .sorted(Comparator.comparing(OpenSession::startedAt).reversed())
                .toList();
    }

    /** En el orden de {@link Action}. Hasta US7 solo el Administrador asigna perfiles (puerta de T036). */
    private List<Action> allowedActions(AuthorizationContext context, Account target, boolean locked) {
        Predicate<AccountAction> allowed = care.allowedOn(context, target.id());
        Map<Action, Boolean> possible = new EnumMap<>(Action.class);
        possible.put(Action.EDIT_DATA, allowed.test(AccountAction.EDIT_DATA));
        possible.put(Action.ASSIGN, context.administrator() && context.allows(IdentityPermissions.PROFILE_ASSIGN));
        if (target.active()) {
            possible.put(Action.GIVE_PASSWORD, allowed.test(AccountAction.GIVE_PASSWORD));
            possible.put(Action.REMOVE_PHONE, target.phoneConnected() && allowed.test(AccountAction.REMOVE_PHONE));
            possible.put(Action.UNLOCK, locked && allowed.test(AccountAction.UNLOCK));
            possible.put(Action.CLOSE_SESSIONS, allowed.test(AccountAction.CLOSE_SESSIONS));
            possible.put(Action.DEACTIVATE, allowed.test(AccountAction.DEACTIVATE));
        } else {
            possible.put(Action.REACTIVATE, allowed.test(AccountAction.REACTIVATE));
        }
        return possible.entrySet().stream()
                .filter(Map.Entry::getValue)
                .map(Map.Entry::getKey)
                .toList();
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
