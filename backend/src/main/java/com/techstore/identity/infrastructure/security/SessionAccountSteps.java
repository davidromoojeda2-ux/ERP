package com.techstore.identity.infrastructure.security;

import com.techstore.identity.application.port.out.AccountSteps;
import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

/** En la web lo recuerda la sesión, como valor simple de Java: una versión nueva del servidor también lo lee. */
@Component
class SessionAccountSteps implements AccountSteps {

    static final String STEP_AT = "account_step_at";

    private static final Duration APP = Duration.ofMinutes(10);

    @Override
    public void opened(Instant now) {
        session().setAttribute(STEP_AT, now, RequestAttributes.SCOPE_SESSION);
    }

    @Override
    public Instant since() {
        if (SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken) {
            return Instant.now().minus(APP);
        }
        return (Instant) session().getAttribute(STEP_AT, RequestAttributes.SCOPE_SESSION);
    }

    private static RequestAttributes session() {
        return Objects.requireNonNull(RequestContextHolder.getRequestAttributes());
    }
}
