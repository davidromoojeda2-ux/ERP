package com.techstore.identity.domain.account;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import org.junit.jupiter.api.Test;

/** Qué sesiones siguen valiendo después de un corte (specs/009, FR-023, R20). */
class SessionCutoffTest {
    private static final Instant TEN = Instant.parse("2027-02-22T15:00:00Z");
    private static final Instant ELEVEN = Instant.parse("2027-02-22T16:00:00Z");
    private static final Instant NOON = Instant.parse("2027-02-22T17:00:00Z");

    @Test
    void withoutACutoffEverySessionIsValid() {
        assertThat(SessionCutoff.NONE.allows(TEN, "ana-1")).isTrue();
        assertThat(SessionCutoff.NONE.allows(null, null)).isTrue();
    }

    @Test
    void R20_onlyLoginsFromTheCutoffOnAreValid() {
        SessionCutoff cutoff = SessionCutoff.at(ELEVEN);

        assertThat(cutoff.allows(ELEVEN.minusMillis(1), "ana-1")).isFalse();
        assertThat(cutoff.allows(ELEVEN, "ana-1")).isTrue();
        assertThat(cutoff.allows(null, "ana-1")).isFalse();
    }

    @Test
    void CU08_E35_theSessionThatMadeTheChangeIsKept() {
        SessionCutoff cutoff = SessionCutoff.NONE.afterOwnChange(ELEVEN, "ana-1");

        assertThat(cutoff.allows(TEN, "ana-1")).isTrue();
        assertThat(cutoff.allows(TEN, "ana-2")).isFalse();
        assertThat(cutoff.allows(TEN, null)).isFalse();
    }

    @Test
    void R20_aChangeWithoutASessionKeepsNone() {
        SessionCutoff cutoff = SessionCutoff.NONE.afterOwnChange(ELEVEN, null);

        assertThat(cutoff.allows(TEN, null)).isFalse();
    }

    @Test
    void R20_theLastOfTwoChangesDecidesWhichOneStays() {
        SessionCutoff cutoff = SessionCutoff.NONE.afterOwnChange(TEN, "ana-1").afterOwnChange(ELEVEN, "ana-2");

        assertThat(cutoff).isEqualTo(new SessionCutoff(ELEVEN, "ana-2"));
    }

    @Test
    void R20_aLateChangeNeitherMovesTheCutoffBackNorSavesItsSession() {
        SessionCutoff byTheAdministrator = SessionCutoff.at(NOON);

        assertThat(byTheAdministrator.afterOwnChange(ELEVEN, "ana-1")).isEqualTo(byTheAdministrator);
    }

    /** El celular se corta al aplicarlo: una contraseña de antes, leída después, todavía cierra lo de otras sesiones. */
    @Test
    void R20_aLateChangeFromAnotherSessionAlsoClosesTheKeptOne() {
        SessionCutoff ownPhone = SessionCutoff.NONE.afterOwnChange(NOON, "ana-1");

        assertThat(ownPhone.afterOwnChange(ELEVEN, "ana-1")).isEqualTo(ownPhone);
        assertThat(ownPhone.afterOwnChange(ELEVEN, "ana-2")).isEqualTo(SessionCutoff.at(NOON));
    }
}
