package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.identity.application.port.in.MyProfile;
import com.techstore.identity.application.port.out.CurrentAccess.UserAccess;
import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import com.techstore.identity.domain.access.EffectiveAccess;
import com.techstore.identity.domain.access.Grants;
import com.techstore.identity.domain.access.Limits;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class GetMyProfileTest {

    private static final AppUser LUIS = new AppUser(UUID.randomUUID(), "Luis Rojas", Status.ACTIVO, false, null);

    private static MyProfile profileWith(Map<Branch, Grants> grants) {
        return new GetMyProfile(() -> new UserAccess(LUIS, new EffectiveAccess(false, grants))).execute();
    }

    @Test
    void FR_005_branchesComeFromTheirProfiles() {
        Branch miraflores = new Branch(UUID.randomUUID(), "Miraflores", Status.ACTIVO);

        MyProfile profile = profileWith(Map.of(miraflores, new Grants(Set.of(), new Limits(0, 0, 0, 0))));

        assertThat(profile.userId()).isEqualTo(LUIS.id());
        assertThat(profile.displayName()).isEqualTo("Luis Rojas");
        assertThat(profile.branches()).containsExactly(miraflores);
    }

    @Test
    void H1_E6_mayHaveNoBranches() {
        assertThat(profileWith(Map.of()).branches()).isEmpty();
    }
}
