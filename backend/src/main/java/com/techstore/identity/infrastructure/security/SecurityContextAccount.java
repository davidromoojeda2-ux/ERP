package com.techstore.identity.infrastructure.security;

import com.techstore.identity.application.port.out.CurrentAccount;
import java.util.Optional;
import java.util.UUID;
import org.springframework.security.authentication.AuthenticationTrustResolver;
import org.springframework.security.authentication.AuthenticationTrustResolverImpl;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** El nombre de la autenticación es el {@code sub} de Keycloak, en la web y en la app. */
@Component
class SecurityContextAccount implements CurrentAccount {

    private final AuthenticationTrustResolver trust = new AuthenticationTrustResolverImpl();

    @Override
    public Optional<UUID> keycloakSub() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!trust.isAuthenticated(authentication)) {
            return Optional.empty();
        }
        try {
            return Optional.of(UUID.fromString(authentication.getName()));
        } catch (IllegalArgumentException notKeycloak) {
            return Optional.empty();
        }
    }

    @Override
    public boolean strongLogin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return trust.isAuthenticated(authentication)
                && authentication.getAuthorities().stream()
                        .anyMatch(authority -> "AUTH_STRONG".equals(authority.getAuthority()));
    }

    /** Cada canal lo deja en los detalles de la autenticación. */
    @Override
    public String client() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getDetails() instanceof String client ? client : null;
    }
}
