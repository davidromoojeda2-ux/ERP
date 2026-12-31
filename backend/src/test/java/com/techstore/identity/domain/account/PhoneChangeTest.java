package com.techstore.identity.domain.account;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** Con qué permiso se conecta un celular y cuál queda (specs/009, FR-021, FR-022, R22). */
class PhoneChangeTest {
    private static final Instant NOW = Instant.parse("2027-02-22T15:00:00Z");
    private static final String SESSION = "ana-1";
    private static final ConnectedPhone OLD = phone(NOW.minusSeconds(86_400));
    private static final ConnectedPhone NEW = phone(NOW.plusSeconds(60).minusMillis(9));

    private final Optional<PhoneChange> permit = Optional.of(PhoneChange.grant(SESSION, NOW));

    @ParameterizedTest
    @CsvSource({"0, true", "599, true", "600, false", "-1, false"})
    void R22_thePermitLastsTenMinutesAndCountsAtTheTimeOfTheChange(long seconds, boolean covered) {
        assertThat(permit.orElseThrow().covers(SESSION, NOW.plusSeconds(seconds)))
                .isEqualTo(covered);
    }

    @Test
    void R22_thePermitIsOnlyForTheSessionThatAskedForIt() {
        assertThat(permit.orElseThrow().covers("ana-2", NOW)).isFalse();
        assertThat(permit.orElseThrow().covers(null, NOW)).isFalse();
    }

    @Test
    void CU08_E38_withPermitTheNewPhoneStaysAndTheOldOneGoes() {
        PhoneDecision decision = decide(permit, false, OLD, NEW);

        assertThat(decision.result()).isEqualTo(AccountChangeResult.PHONE_CHANGED);
        assertThat(decision.connected()).contains(NEW);
        assertThat(decision.toRemove()).containsExactly(OLD.id());
        assertThat(decision.closesSessions()).isTrue();
    }

    @Test
    void CU08_E40_turningTheCodeOnClosesNothing() {
        PhoneDecision decision = decide(permit, false, NEW);

        assertThat(decision.result()).isEqualTo(AccountChangeResult.PHONE_CONNECTED);
        assertThat(decision.connected()).contains(NEW);
        assertThat(decision.toRemove()).isEmpty();
        assertThat(decision.closesSessions()).isFalse();
    }

    @Test
    void R22_withoutPermitTheNewOneGoesAndEverySessionIsClosed() {
        PhoneDecision decision = decide(Optional.empty(), true, OLD, NEW);

        assertThat(decision.result()).isEqualTo(AccountChangeResult.PHONE_DISCARDED);
        assertThat(decision.connected()).isEmpty();
        assertThat(decision.toRemove()).containsExactly(NEW.id());
        assertThat(decision.closesSessions()).isTrue();
    }

    @Test
    void R22_withoutPermitAndWithoutAPreviousOneTheNewOneGoes() {
        PhoneDecision decision = decide(Optional.empty(), false, NEW);

        assertThat(decision.result()).isEqualTo(AccountChangeResult.PHONE_DISCARDED);
        assertThat(decision.toRemove()).containsExactly(NEW.id());
        assertThat(decision.closesSessions()).isFalse();
    }

    @Test
    void R22_whoMustUseTheCodeConnectsTheFirstOneWhenLoggingIn() {
        PhoneDecision decision = decide(Optional.empty(), true, NEW);

        assertThat(decision.result()).isEqualTo(AccountChangeResult.PHONE_CONNECTED);
        assertThat(decision.connected()).contains(NEW);
        assertThat(decision.closesSessions()).isFalse();
    }

    /** Uno conectado después tiene su propio aviso de Keycloak: se decide cuando le toca. */
    @Test
    void R22_aPhoneConnectedLaterIsLeftForItsOwnChange() {
        ConnectedPhone later = phone(NOW.plusSeconds(90));

        PhoneDecision decision = decide(permit, false, OLD, NEW, later);

        assertThat(decision.connected()).contains(NEW);
        assertThat(decision.toRemove()).containsExactly(OLD.id());
    }

    @Test
    void R22_aPhoneThatIsNoLongerThereIsNotMistakenForAnother() {
        PhoneDecision decision = decide(permit, false, OLD);

        assertThat(decision.result()).isEqualTo(AccountChangeResult.PHONE_DISCARDED);
        assertThat(decision.connected()).isEmpty();
        assertThat(decision.toRemove()).isEmpty();
    }

    private static PhoneDecision decide(
            Optional<PhoneChange> permit, boolean mustUseTheCode, ConnectedPhone... phones) {
        return PhoneDecision.of(permit, mustUseTheCode, List.of(phones), SESSION, NOW.plusSeconds(60));
    }

    private static ConnectedPhone phone(Instant connectedAt) {
        return new ConnectedPhone(UUID.randomUUID(), connectedAt);
    }
}
