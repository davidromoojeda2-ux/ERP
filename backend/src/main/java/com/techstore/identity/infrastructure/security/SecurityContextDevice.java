package com.techstore.identity.infrastructure.security;

import com.techstore.identity.api.AppDevice;
import com.techstore.identity.application.port.out.CurrentDevice;
import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** La cadena de seguridad deja aquí al equipo después de revisar su firma. */
@Component
class SecurityContextDevice implements CurrentDevice {

    @Override
    public Optional<AppDevice> get() {
        return of(SecurityContextHolder.getContext().getAuthentication());
    }

    static Optional<AppDevice> of(Authentication authentication) {
        return authentication != null
                        && authentication.isAuthenticated()
                        && authentication.getPrincipal() instanceof AppDevice device
                ? Optional.of(device)
                : Optional.empty();
    }
}
