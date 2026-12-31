package com.techstore.identity.infrastructure.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.BranchGrants;
import com.techstore.identity.api.CurrentAuthorization.Person;
import com.techstore.identity.api.LimitType;
import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import com.techstore.identity.domain.access.GrantedPermission;
import com.techstore.identity.domain.access.Limits;
import com.techstore.identity.domain.access.ProfileAssignment;
import com.techstore.shared.error.BusinessException;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Los accesos se leen una vez por solicitud y nunca pasan a otra (research R2). */
class RequestAccessTest {

    private static final Branch MIRAFLORES = new Branch(UUID.randomUUID(), "Miraflores", Status.ACTIVO);
    private static final AppUser JORGE = new AppUser(UUID.randomUUID(), "Jorge Ramos", Status.ACTIVO, false, null);

    private final TestAccess stored = new TestAccess(
            List.of(new ProfileAssignment(
                    null,
                    Status.ACTIVO,
                    MIRAFLORES.id(),
                    Set.of(new GrantedPermission("purchase:view", false)),
                    new Limits(1, 2, 3, 4))),
            List.of(MIRAFLORES));

    private RequestAccess access(UUID sub, AppUser user) {
        return new RequestAccess(new TestAccount(sub), known -> Optional.ofNullable(user), stored);
    }

    private static void newRequest() {
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(new MockHttpServletRequest()));
    }

    @AfterEach
    void clear() {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void otherModulesGetPermissionsAndLimitsByBranch() {
        AuthorizationContext context = access(UUID.randomUUID(), JORGE).get();

        assertThat(context)
                .isEqualTo(new AuthorizationContext(
                        JORGE.id(),
                        false,
                        Map.of(
                                MIRAFLORES.id(),
                                new BranchGrants(
                                        Set.of("purchase:view"),
                                        Map.of(
                                                LimitType.DISCOUNT_PCT, 1,
                                                LimitType.VOID_AMOUNT, 2,
                                                LimitType.RETURN_AMOUNT, 3,
                                                LimitType.PO_APPROVAL_AMOUNT, 4))),
                        false));
        assertThat(context.branchesWith("purchase:view")).containsExactly(MIRAFLORES.id());
        assertThat(context.branchesWith("sale:void")).isEmpty();
        assertThat(context.limit(MIRAFLORES.id(), LimitType.VOID_AMOUNT)).isEqualTo(2);
        assertThat(context.limit(UUID.randomUUID(), LimitType.VOID_AMOUNT)).isZero();
    }

    @Test
    void R2_itIsReadOncePerRequest() {
        RequestAccess access = access(UUID.randomUUID(), JORGE);
        newRequest();
        access.get();
        access.current();
        access.get();

        assertThat(stored.reads()).hasValue(1);

        newRequest();
        access.get();
        assertThat(stored.reads()).hasValue(2);
    }

    @Test
    void R2_outsideARequestNothingIsKept() {
        RequestAccess access = access(UUID.randomUUID(), JORGE);
        access.get();
        access.get();

        assertThat(stored.reads()).hasValue(2);
    }

    @Test
    void R2_whatWasReadForOnePersonIsNotUsedForAnother() {
        AppUser marco = new AppUser(UUID.randomUUID(), "Marco Huamán", Status.ACTIVO, false, null);
        newRequest();
        access(UUID.randomUUID(), JORGE).get();

        assertThat(access(UUID.randomUUID(), marco).get().userId()).isEqualTo(marco.id());
    }

    @Test
    void H1_E20_whoIsNotActiveHasNoAccessButCanBeNamed() {
        AppUser pedro = new AppUser(UUID.randomUUID(), "Pedro Díaz", Status.INACTIVO, false, null);
        RequestAccess inactive = access(UUID.randomUUID(), pedro);
        RequestAccess unknown = access(UUID.randomUUID(), null);

        for (RequestAccess access : List.of(inactive, unknown, access(null, JORGE))) {
            assertThatExceptionOfType(BusinessException.class)
                    .isThrownBy(access::get)
                    .satisfies(error -> assertThat(error.code()).isEqualTo("NO_ACCESS"));
        }
        assertThat(stored.reads()).hasValue(0);
        assertThat(inactive.person()).contains(new Person(pedro.id(), "Pedro Díaz"));
        assertThat(unknown.person()).isEmpty();
        assertThat(access(null, JORGE).person()).isEmpty();
    }
}
