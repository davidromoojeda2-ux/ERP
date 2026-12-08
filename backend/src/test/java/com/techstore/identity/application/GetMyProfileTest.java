package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.identity.application.port.in.MyProfile;
import com.techstore.identity.domain.AppUser;
import com.techstore.identity.domain.Branch;
import com.techstore.identity.domain.Status;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class GetMyProfileTest {

    private static final UUID ANA_SUB = UUID.randomUUID();
    private static final UUID LUIS_SUB = UUID.randomUUID();

    private static Branch branch(String name, Status status) {
        return new Branch(UUID.randomUUID(), name, status);
    }

    private static AppUser user(String name, Status status, Branch... branches) {
        return new AppUser(UUID.randomUUID(), name, status, List.of(branches));
    }

    private static MyProfile profileOf(UUID sub, Map<UUID, AppUser> users) {
        return new GetMyProfile(() -> Optional.ofNullable(sub), s -> Optional.ofNullable(users.get(s))).execute();
    }

    @Test
    void H1_E4_returnsOnlyTheOwnData() {
        AppUser ana = user("Ana Torres", Status.ACTIVO, branch("San Isidro", Status.ACTIVO));
        AppUser luis = user("Luis Rojas", Status.ACTIVO, branch("Miraflores", Status.ACTIVO));

        assertThat(profileOf(LUIS_SUB, Map.of(ANA_SUB, ana, LUIS_SUB, luis)))
                .isEqualTo(new MyProfile(luis.id(), "Luis Rojas", luis.branches()));
    }

    @Test
    void FR_003_returnsActiveBranchesInSpanishOrder() {
        AppUser ana = user(
                "Ana Torres",
                Status.ACTIVO,
                branch("Surco", Status.ACTIVO),
                branch("Ñaña", Status.ACTIVO),
                branch("Barranco", Status.INACTIVO),
                branch("Óvalo", Status.ACTIVO),
                branch("ate", Status.ACTIVO),
                branch("Nasca", Status.ACTIVO));

        assertThat(profileOf(ANA_SUB, Map.of(ANA_SUB, ana)).branches())
                .extracting(Branch::name)
                .containsExactly("ate", "Nasca", "Ñaña", "Óvalo", "Surco");
    }

    @Test
    void H1_E6_mayHaveNoBranches() {
        AppUser rocio = user("Rocío Salinas", Status.ACTIVO);

        assertThat(profileOf(ANA_SUB, Map.of(ANA_SUB, rocio)).branches()).isEmpty();
    }

    @Test
    void H1_E20_inactiveOrUnknownUsersHaveNoAccess() {
        AppUser pedro = user("Pedro Díaz", Status.INACTIVO, branch("Miraflores", Status.ACTIVO));

        assertNoAccess(ANA_SUB, Map.of(ANA_SUB, pedro));
        assertNoAccess(ANA_SUB, Map.of());
        assertNoAccess(null, Map.of());
    }

    private static void assertNoAccess(UUID sub, Map<UUID, AppUser> users) {
        assertThatExceptionOfType(BusinessException.class)
                .isThrownBy(() -> profileOf(sub, users))
                .satisfies(error -> {
                    assertThat(error.kind()).isEqualTo(ErrorKind.FORBIDDEN);
                    assertThat(error.code()).isEqualTo("NO_ACCESS");
                });
    }
}
