package com.techstore.architecture.fixtures.permission.sample.application.port.in;

import org.springframework.security.access.prepost.PreAuthorize;

public interface BadPort {
    void undeclared();

    @PreAuthorize("permitAll()")
    void open();

    @PreAuthorize("hasRole('ADMIN') or hasPermission(null, 'sale:create')")
    void byProfile();

    @PreAuthorize("hasPermission(null, 'sale:invented')")
    void notInTheCatalog();

    @PreAuthorize("hasPermission(null, 'commission:read:self')")
    void declared();
}
