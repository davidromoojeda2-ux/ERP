package com.techstore.channels.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.techstore.shared.web.Calls;
import java.io.Serializable;
import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.access.PermissionEvaluator;
import org.springframework.security.access.expression.method.DefaultMethodSecurityExpressionHandler;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.TestingAuthenticationToken;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/** El permiso del puerto se decide antes de leer la solicitud (docs/02 §3.2). */
class PermissionFirstTest {

    record Sale(UUID branchId) {}

    interface Ports {
        @PreAuthorize("hasPermission(null, 'user:create') and hasPermission(null, 'profile:assign')")
        void both();

        @PreAuthorize("hasPermission(null, 'user:view') or hasPermission(null, 'profile:assign')")
        void either();

        @PreAuthorize("hasPermission(#sale.branchId(), 'Branch', 'sale:create')")
        void inABranch(Sale sale);

        @PreAuthorize("hasPermission(#sale, 'Sale', 'sale:create')")
        void onItsData(Sale sale);

        void withoutPermission();

        @PreAuthorize("NOT hasPermission(#sale.branchId(), 'Branch', 'sale:create')")
        void negated(Sale sale);
    }

    @SuppressWarnings("unused")
    static class Operations {
        @Calls(value = Ports.class, method = "both")
        public void both() {}

        @Calls(value = Ports.class, method = "either")
        public void either() {}

        @Calls(value = Ports.class, method = "inABranch")
        public void inABranch(String unreadable) {}

        @Calls(value = Ports.class, method = "onItsData")
        public void onItsData() {}

        @Calls(value = Ports.class, method = "withoutPermission")
        public void withoutPermission() {}

        @Calls(value = Ports.class, method = "missing")
        public void missingPort() {}

        @Calls(Ports.class)
        public void ambiguousPort() {}

        public void withoutCalls() {}

        @Calls(value = Ports.class, method = "negated")
        public void negated() {}
    }

    private final Operations operations = new Operations();

    @BeforeEach
    void enter() {
        SecurityContextHolder.getContext().setAuthentication(new TestingAuthenticationToken("persona", null));
    }

    @AfterEach
    void leave() {
        SecurityContextHolder.clearContext();
    }

    /** Solo decide en «alguna sucursal»: preguntar por una antes de leer la solicitud sería un error. */
    private static PermissionEvaluator holding(Set<String> held) {
        return new PermissionEvaluator() {
            @Override
            public boolean hasPermission(Authentication who, Object target, Object permission) {
                return target == null && held.contains(String.valueOf(permission));
            }

            @Override
            public boolean hasPermission(Authentication who, Serializable id, String type, Object permission) {
                throw new AssertionError("Todavía no se conoce la sucursal");
            }
        };
    }

    private static Method method(String name) {
        return Arrays.stream(Operations.class.getDeclaredMethods())
                .filter(method -> method.getName().equals(name))
                .findFirst()
                .orElseThrow();
    }

    private PermissionFirst starting(String operation, String... held) {
        return starting(RequestMappingInfo.paths("/ejemplo"), operation, held);
    }

    private PermissionFirst starting(RequestMappingInfo.Builder address, String operation, String... held) {
        DefaultMethodSecurityExpressionHandler expressions = new DefaultMethodSecurityExpressionHandler();
        expressions.setPermissionEvaluator(holding(Set.of(held)));
        RequestMappingHandlerMapping mapping = new RequestMappingHandlerMapping();
        mapping.registerMapping(address.build(), operations, method(operation));
        StaticListableBeanFactory beans = new StaticListableBeanFactory();
        beans.addBean("requestMappingHandlerMapping", mapping);
        PermissionFirst first =
                new PermissionFirst(expressions, beans.getBeanProvider(RequestMappingHandlerMapping.class));
        first.afterSingletonsInstantiated();
        return first;
    }

    private boolean request(PermissionFirst first, String operation) {
        return first.preHandle(
                new MockHttpServletRequest(),
                new MockHttpServletResponse(),
                new HandlerMethod(operations, method(operation)));
    }

    @ParameterizedTest
    @CsvSource({
        "both, user:create, false",
        "both, user:create profile:assign, true",
        "either, stock:view, false",
        "either, profile:assign, true",
        "inABranch, sale:view, false",
        "inABranch, sale:create, true"
    })
    void asksForWhatThePortDeclares(String operation, String held, boolean allowed) {
        PermissionFirst first = starting(operation, held.split(" "));

        if (allowed) {
            assertThat(request(first, operation)).isTrue();
        } else {
            assertThatThrownBy(() -> request(first, operation)).isInstanceOf(AuthorizationDeniedException.class);
        }
    }

    @ParameterizedTest
    @ValueSource(
            strings = {"withoutCalls", "withoutPermission", "missingPort", "ambiguousPort", "onItsData", "negated"})
    void theServerDoesNotStartIfItCannotCheckAnOperationFirst(String operation) {
        assertThatIllegalStateException().isThrownBy(() -> starting(operation));
    }

    @Test
    void theServerDoesNotStartIfSpringWouldAnswerBeforeThePermission() {
        assertThatIllegalStateException()
                .isThrownBy(() -> starting(RequestMappingInfo.paths("/ejemplo").consumes("application/json"), "both"));
        assertThatIllegalStateException()
                .isThrownBy(() -> starting(RequestMappingInfo.paths("/ejemplo").produces("application/json"), "both"));
    }

    @Test
    void anOperationThatWasNotThereAtStartupDoesNotRun() {
        PermissionFirst first = starting("both", "user:create", "profile:assign", "user:view");

        assertThatIllegalStateException().isThrownBy(() -> request(first, "either"));
    }

    @Test
    void whatIsNotAnOperationPasses() {
        assertThat(starting("both").preHandle(new MockHttpServletRequest(), new MockHttpServletResponse(), "archivo"))
                .isTrue();
    }
}
