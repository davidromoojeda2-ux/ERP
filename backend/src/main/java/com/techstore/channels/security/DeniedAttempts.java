package com.techstore.channels.security;

import com.techstore.audit.api.AuditApi;
import com.techstore.audit.api.DeniedAttempt;
import com.techstore.identity.api.CurrentAuthorization;
import com.techstore.identity.api.CurrentAuthorization.Person;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.security.authorization.ExpressionAuthorizationDecision;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerMapping;

/**
 * Deja en el registro cada solicitud rechazada por falta de permiso o por una regla (FR-037). Los 403 de las cadenas de
 * seguridad, como un token CSRF equivocado, no son de una persona que quiso algo y no pasan por aquí. Nada se copia tal
 * como llegó: ni el texto del navegador ni la dirección.
 */
@Component
class DeniedAttempts {

    private static final Logger LOG = LoggerFactory.getLogger(DeniedAttempts.class);

    private static final String UNKNOWN_ACCOUNT = "Cuenta sin usuario en el ERP";

    /** El permiso dentro de {@code hasPermission(null, 'profile:edit')}. */
    private static final Pattern PERMISSION = Pattern.compile("'([a-z][a-z_]*(?::[a-z][a-z_]*)+)'");

    private final CurrentAuthorization current;
    private final AuditApi audit;

    DeniedAttempts(CurrentAuthorization current, AuditApi audit) {
        this.current = current;
        this.audit = audit;
    }

    /** Si no se puede guardar, la solicitud se rechaza igual y lo que se sabe del intento queda en el log. */
    void record(HttpServletRequest request, RuntimeException denial, String code) {
        String action = missingPermission(denial).orElseGet(() -> operation(request));
        UUID actor = null;
        try {
            DeniedAttempt attempt = attempt(request, action, code);
            actor = attempt.actorId();
            audit.recordDenied(attempt);
        } catch (RuntimeException failure) {
            LOG.error("Intento rechazado sin registrar: persona {}, acción {}, código {}", actor, action, code);
            SafeStackTrace.log(LOG, failure);
        }
    }

    private DeniedAttempt attempt(HttpServletRequest request, String action, String code) {
        Optional<Person> person = current.person();
        // Lo dice la credencial: la dirección se puede escribir de varias formas
        boolean app = SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken;
        Target target = Target.of(request);
        return new DeniedAttempt(
                person.map(Person::id).orElse(null),
                person.map(Person::name).orElse(UNKNOWN_ACCOUNT),
                app ? "APP" : "WEB",
                app ? "App" : ClientName.of(request.getHeader("User-Agent")),
                action,
                target.type(),
                target.id(),
                code);
    }

    private static Optional<String> missingPermission(RuntimeException denial) {
        return denial instanceof AuthorizationDeniedException denied
                        && denied.getAuthorizationResult() instanceof ExpressionAuthorizationDecision decision
                ? PERMISSION
                        .matcher(decision.getExpression().getExpressionString())
                        .results()
                        .map((MatchResult match) -> match.group(1))
                        .findFirst()
                : Optional.empty();
    }

    /** El {@code operationId} del contrato: los métodos de los controladores se llaman igual. */
    private static String operation(HttpServletRequest request) {
        return request.getAttribute(HandlerMapping.BEST_MATCHING_HANDLER_ATTRIBUTE) instanceof HandlerMethod handler
                ? handler.getMethod().getName()
                : request.getMethod();
    }

    /** A qué apuntaba, según el nombre que le da el contrato en la dirección. */
    private record Target(String type, UUID id) {

        private static final List<Map.Entry<String, String>> TYPES = List.of(
                Map.entry("profileId", "PROFILE"),
                Map.entry("userId", "USER"),
                Map.entry("branchId", "BRANCH"),
                Map.entry("deviceId", "DEVICE"),
                // El equipo hereda el id de su código
                Map.entry("codeId", "DEVICE"));

        static Target of(HttpServletRequest request) {
            if (request.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE) instanceof Map<?, ?> path) {
                for (Map.Entry<String, String> type : TYPES) {
                    if (path.get(type.getKey()) instanceof String id) {
                        return new Target(type.getValue(), uuid(id));
                    }
                }
            }
            return new Target(null, null);
        }

        private static UUID uuid(String id) {
            try {
                return UUID.fromString(id);
            } catch (IllegalArgumentException notAnId) {
                return null;
            }
        }
    }
}
