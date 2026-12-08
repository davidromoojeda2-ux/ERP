package com.techstore.identity.application.port.in;

import com.techstore.identity.domain.Branch;
import java.util.List;
import java.util.UUID;

/** Nombre y sucursales activas de quien pregunta. */
public record MyProfile(UUID userId, String displayName, List<Branch> branches) {

    public MyProfile {
        branches = List.copyOf(branches);
    }
}
