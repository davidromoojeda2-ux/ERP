package com.techstore.identity.domain;

import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.text.Collator;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

/** Usuario del ERP con sus sucursales asignadas. La contraseña la guarda Keycloak. */
public record AppUser(UUID id, String displayName, Status status, List<Branch> branches) {

    public AppUser {
        branches = List.copyOf(branches);
    }

    /** Quien no está en el ERP o está desactivado recibe la misma respuesta (FR-009). */
    public static AppUser requireActive(Optional<AppUser> user) {
        return user.filter(AppUser::isActive)
                .orElseThrow(() -> new BusinessException(ErrorKind.FORBIDDEN, "NO_ACCESS"));
    }

    public boolean isActive() {
        return status == Status.ACTIVO;
    }

    /** Sucursales activas, en orden alfabético del español. */
    public List<Branch> activeBranches() {
        Collator spanish = Collator.getInstance(Locale.of("es", "PE"));
        return branches.stream()
                .filter(Branch::isActive)
                .sorted(Comparator.comparing(Branch::name, spanish::compare))
                .toList();
    }
}
