package com.techstore.channels.security;

import com.techstore.shared.web.Calls;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.expression.Expression;
import org.springframework.security.access.expression.ExpressionUtils;
import org.springframework.security.access.expression.method.MethodSecurityExpressionHandler;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.security.authorization.ExpressionAuthorizationDecision;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.util.SimpleMethodInvocation;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.mvc.method.RequestMappingInfo;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/**
 * Revisa el permiso antes de leer la dirección, las cabeceras y el cuerpo: así, quien no lo tiene recibe siempre el
 * mismo 403, el intento queda en el registro y ningún error nombra los campos de un módulo no contratado (CU-19 FR-037,
 * RF-LIC-01 FR-003 y FR-009). El permiso es el {@code @PreAuthorize} del puerto que indica {@link Calls}, y el puerto
 * lo vuelve a decidir.
 *
 * <p>Todavía no se conoce la sucursal: si el permiso es de una, aquí se pide tenerlo en alguna y el puerto decide en
 * cuál.
 */
@Component
class PermissionFirst implements HandlerInterceptor, WebMvcConfigurer, SmartInitializingSingleton {

    /** {@code hasPermission(#branchId, 'Branch', }: lo que depende de los datos de la solicitud. */
    private static final Pattern IN_A_BRANCH = Pattern.compile("hasPermission\\(\\s*#[^,]+,\\s*'Branch'\\s*,\\s*");

    /** Otro dato de la solicitud, o una negación, que «en alguna sucursal» cambiaría de sentido. */
    private static final Pattern NOT_YET_KNOWN = Pattern.compile("(?i)#|!|\\bnot\\b");

    /** Las respuestas propias de Spring, como la de OPTIONS. */
    private static final String SPRING = "org.springframework.web.servlet.";

    private record Permission(Method port, Expression expression) {}

    private final MethodSecurityExpressionHandler expressions;
    private final ObjectProvider<RequestMappingHandlerMapping> operations;
    private Map<Method, Permission> permissions = Map.of();

    PermissionFirst(
            MethodSecurityExpressionHandler expressions,
            @Qualifier("requestMappingHandlerMapping") ObjectProvider<RequestMappingHandlerMapping> operations) {
        this.expressions = expressions;
        this.operations = operations;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).order(Ordered.HIGHEST_PRECEDENCE);
    }

    /** Si no se puede revisar antes alguna operación, el servidor no arranca. */
    @Override
    public void afterSingletonsInstantiated() {
        Map<Method, Permission> found = new HashMap<>();
        operations.getObject().getHandlerMethods().forEach((address, operation) -> {
            if (!isErrorPage(operation)) {
                requireOnlyItsAddress(address);
                found.put(operation.getMethod(), permission(operation.getMethod()));
            }
        });
        permissions = Map.copyOf(found);
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (handler instanceof HandlerMethod operation && !isErrorPage(operation)) {
            Permission permission = permissions.get(operation.getMethod());
            if (permission != null) {
                check(permission);
            } else if (!operation.getBeanType().getName().startsWith(SPRING)) {
                throw new IllegalStateException("Operación sin permiso conocido: " + operation);
            }
        }
        return true;
    }

    /** Con {@code consumes}, {@code produces} o parecidos, Spring respondería 415 o 406 antes de llegar aquí. */
    private static void requireOnlyItsAddress(RequestMappingInfo operation) {
        boolean more = !operation.getConsumesCondition().isEmpty()
                || !operation.getProducesCondition().isEmpty()
                || !operation.getHeadersCondition().isEmpty()
                || !operation.getParamsCondition().isEmpty();
        if (more) {
            throw new IllegalStateException("La operación solo puede declarar su dirección: " + operation);
        }
    }

    private void check(Permission permission) {
        // Sin argumentos: la expresión ya no los nombra
        SimpleMethodInvocation call = new SimpleMethodInvocation(
                null, permission.port(), new Object[permission.port().getParameterCount()]);
        boolean granted = ExpressionUtils.evaluateAsBoolean(
                permission.expression(),
                expressions.createEvaluationContext(
                        () -> SecurityContextHolder.getContext().getAuthentication(), call));
        if (!granted) {
            throw new AuthorizationDeniedException(
                    "Access Denied", new ExpressionAuthorizationDecision(false, permission.expression()));
        }
    }

    private Permission permission(Method operation) {
        Calls calls = AnnotatedElementUtils.findMergedAnnotation(operation, Calls.class);
        if (calls == null) {
            throw new IllegalStateException("Falta @Calls con el puerto de entrada que usa " + operation);
        }
        Method port = port(calls);
        PreAuthorize declared = AnnotatedElementUtils.findMergedAnnotation(port, PreAuthorize.class);
        if (declared == null) {
            throw new IllegalStateException("El puerto no declara su permiso: " + port);
        }
        String anyBranch = IN_A_BRANCH.matcher(declared.value()).replaceAll("hasPermission(null, ");
        if (NOT_YET_KNOWN.matcher(anyBranch).find()) {
            throw new IllegalStateException(
                    "El permiso solo puede sumar acciones, en una sucursal o en alguna: " + port);
        }
        return new Permission(port, expressions.getExpressionParser().parseExpression(anyBranch));
    }

    private static Method port(Calls calls) {
        List<Method> found = Arrays.stream(calls.value().getMethods())
                .filter(method -> calls.method().isEmpty() || calls.method().equals(method.getName()))
                .toList();
        if (found.size() != 1) {
            throw new IllegalStateException("@Calls no señala un solo método de " + calls.value());
        }
        return found.getFirst();
    }

    private static boolean isErrorPage(HandlerMethod operation) {
        return ErrorController.class.isAssignableFrom(operation.getBeanType());
    }
}
