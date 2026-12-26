package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.identity.api.events.FieldChange;
import com.techstore.identity.domain.access.LimitKind;
import com.techstore.identity.domain.access.PermissionCatalog;
import com.techstore.identity.domain.profile.Profile;
import com.techstore.identity.domain.profile.ProfileDiff;
import com.techstore.identity.domain.profile.ProfileDiff.LimitChange;
import com.techstore.identity.domain.profile.ProfileName;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ProfileTextTest {

    private static final PermissionCatalog NO_MODULES = new PermissionCatalog(List.of(), List.of());

    @Test
    void FR_037_limitsReadLikeInTheHistory() {
        Profile profile = Profile.empty(UUID.randomUUID(), ProfileName.of("Cajero"));
        ProfileDiff diff = new ProfileDiff(
                List.of(),
                List.of(),
                List.of(
                        new LimitChange(LimitKind.DISCOUNT_PCT, 0, 5),
                        new LimitChange(LimitKind.VOID_AMOUNT, 3000, 0),
                        new LimitChange(LimitKind.RETURN_AMOUNT, 500, 999_999)));

        assertThat(ProfileText.changes(profile, profile, diff, NO_MODULES))
                .containsExactly(
                        new FieldChange("Descuento", "No puede", "5 %"),
                        new FieldChange("Anulación", "S/ 3 000.00", "No puede"),
                        new FieldChange("Devolución", "S/ 500.00", "S/ 999 999.00"));
    }
}
