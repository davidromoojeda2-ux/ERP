package com.techstore.identity.domain.profile;

import com.techstore.identity.domain.access.Limits;
import java.util.Set;

/** Lo que un perfil permite: sus acciones y hasta cuánto. */
public record ProfileContent(Set<String> permissions, Limits limits) {

    public static final ProfileContent EMPTY = new ProfileContent(Set.of(), Limits.NONE);

    public ProfileContent {
        permissions = Set.copyOf(permissions);
    }
}
