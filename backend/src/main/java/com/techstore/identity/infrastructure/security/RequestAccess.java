package com.techstore.identity.infrastructure.security;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.BranchGrants;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.LimitType;
import com.techstore.identity.application.port.out.AppUsers;
import com.techstore.identity.application.port.out.CurrentAccess;
import com.techstore.identity.application.port.out.CurrentAccount;
import com.techstore.identity.application.port.out.ProfileAssignments;
import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.access.EffectiveAccess;
import com.techstore.identity.domain.access.Grants;
import com.techstore.identity.domain.access.Limits;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

/**
 * Lee los accesos de PostgreSQL una vez por solicitud y no los guarda para la siguiente: así todo cambio rige de
 * inmediato (research R2).
 */
@Component
class RequestAccess implements CurrentAccess, CurrentAuthorization {

    private final CurrentAccount account;
    private final AppUsers users;
    private final ProfileAssignments assignments;

    RequestAccess(CurrentAccount account, AppUsers users, ProfileAssignments assignments) {
        this.account = account;
        this.users = users;
        this.assignments = assignments;
    }

    @Override
    public UserAccess current() {
        Optional<UUID> sub = account.keycloakSub();
        RequestAttributes request = RequestContextHolder.getRequestAttributes();
        if (sub.isEmpty() || request == null) {
            return read(sub);
        }
        // Con la cuenta en el nombre, lo leído para una persona nunca sirve para otra
        String key = RequestAccess.class.getName() + "." + sub.get();
        UserAccess known = (UserAccess) request.getAttribute(key, RequestAttributes.SCOPE_REQUEST);
        if (known == null) {
            known = read(sub);
            request.setAttribute(key, known, RequestAttributes.SCOPE_REQUEST);
        }
        return known;
    }

    private UserAccess read(Optional<UUID> sub) {
        AppUser user = AppUser.requireActive(sub.flatMap(users::findByKeycloakSub));
        return new UserAccess(
                user, EffectiveAccess.of(assignments.of(user.id()), assignments.branches(), strongLogin(user)));
    }

    @Override
    public AuthorizationContext get() {
        UserAccess me = current();
        return new AuthorizationContext(
                me.user().id(),
                me.access().administrator(),
                me.access().grants().entrySet().stream()
                        .collect(Collectors.toMap(entry -> entry.getKey().id(), entry -> branch(entry.getValue()))),
                strongLogin(me.user()));
    }

    /** La sesión recuerda que entró con código, pero pudo apagarlo después (specs/009, R23). */
    private boolean strongLogin(AppUser user) {
        return account.strongLogin() && user.codeStillCounts(account.loginAt());
    }

    @Override
    public Optional<Person> person() {
        return account.keycloakSub()
                .flatMap(users::findByKeycloakSub)
                .map(user -> new Person(user.id(), user.displayName()));
    }

    private static BranchGrants branch(Grants grants) {
        Limits limits = grants.limits();
        return new BranchGrants(
                grants.permissions(),
                Map.of(
                        LimitType.DISCOUNT_PCT, limits.discountPct(),
                        LimitType.VOID_AMOUNT, limits.voidAmount(),
                        LimitType.RETURN_AMOUNT, limits.returnAmount(),
                        LimitType.PO_APPROVAL_AMOUNT, limits.poApprovalAmount()));
    }
}
