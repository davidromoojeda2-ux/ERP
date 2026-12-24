package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.identity.application.port.in.MyAuthorization.MenuModule;
import com.techstore.identity.application.port.out.CurrentAccess.UserAccess;
import com.techstore.identity.application.port.out.MenuModules;
import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import com.techstore.identity.domain.access.EffectiveAccess;
import com.techstore.identity.domain.access.Grants;
import com.techstore.identity.domain.access.Limits;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class GetMyAuthorizationTest {

    private static Set<String> menuWith(String... permissions) {
        AppUser ana = new AppUser(UUID.randomUUID(), "Ana Torres", Status.ACTIVO);
        Branch miraflores = new Branch(UUID.randomUUID(), "Miraflores", Status.ACTIVO);
        Grants grants = new Grants(Set.of(permissions), new Limits(0, 0, 0, 0));
        Set<String> asked = new HashSet<>();
        MenuModules modules = new MenuModules() {
            @Override
            public List<MenuModule> openedBy(Set<String> views) {
                asked.addAll(views);
                return List.of();
            }

            @Override
            public List<String> available() {
                return List.of();
            }
        };
        new GetMyAuthorization(
                        () -> new UserAccess(ana, new EffectiveAccess(false, Map.of(miraflores, grants))), modules)
                .execute();
        return asked;
    }

    /** Research R4: sin esto no tendría cómo llegar a las personas a quienes les da el perfil. */
    @Test
    void whoAssignsProfilesAlsoOpensUsers() {
        assertThat(menuWith("profile:view", "profile:assign")).contains("profile:view", "user:view");
        assertThat(menuWith("profile:view")).containsExactly("profile:view");
    }
}
