package com.techstore.identity.domain.device;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Freno a quien prueba códigos: por equipo y para todos (FR-004, CU-08-E7, research R6). */
class CodeBrakeTest {

    private static final Instant NOW = Instant.parse("2027-02-22T15:20:00Z");
    private static final Duration WAIT = Duration.ofMinutes(15);

    @Test
    void CU08_E7_afterFiveWrongCodesInARowTheDeviceWaitsFifteenMinutes() {
        CodeBrake brake = CodeBrake.start(NOW);
        for (int wrong = 1; wrong <= 4; wrong++) {
            brake = brake.wrongFromDevice(NOW);
            assertThat(brake.waitAt(NOW)).as("al %d", wrong).isEmpty();
        }

        brake = brake.wrongFromDevice(NOW);

        assertThat(brake.waitAt(NOW)).contains(WAIT);
        assertThat(brake.waitAt(NOW.plus(WAIT).minusSeconds(1))).contains(Duration.ofSeconds(1));
        assertThat(brake.waitAt(NOW.plus(WAIT))).isEmpty();
    }

    @Test
    void CU08_E7_afterWaitingTheCountStartsAgain() {
        CodeBrake brake = CodeBrake.start(NOW);
        for (int wrong = 0; wrong < 5; wrong++) {
            brake = brake.wrongFromDevice(NOW);
        }

        CodeBrake later = brake.wrongFromDevice(NOW.plus(WAIT));

        assertThat(later.failures()).isEqualTo(1);
        assertThat(later.waitAt(NOW.plus(WAIT))).isEmpty();
    }

    @Test
    void FR_004_withThreeThousandWrongCodesEveryoneWaitsUntilTheWindowEnds() {
        Instant end = NOW.plus(WAIT);
        CodeBrake brake = CodeBrake.start(NOW);
        for (int wrong = 1; wrong <= 2_999; wrong++) {
            brake = brake.wrongFromAnyone(NOW.plusSeconds(60));
        }
        assertThat(brake.waitAt(NOW.plusSeconds(60))).isEmpty();

        brake = brake.wrongFromAnyone(NOW.plusSeconds(60));

        assertThat(brake.waitAt(NOW.plusSeconds(60))).contains(WAIT.minusSeconds(60));
        assertThat(brake.waitAt(end)).isEmpty();
    }

    @Test
    void FR_004_theTechnicalTeamIsWarnedOnceAtFiveHundredAndNobodyWaits() {
        CodeBrake brake = CodeBrake.start(NOW);
        List<Integer> warnedAt = new ArrayList<>();
        for (int wrong = 1; wrong <= 600; wrong++) {
            brake = brake.wrongFromAnyone(NOW);
            if (brake.reachesWarning()) {
                warnedAt.add(wrong);
            }
        }

        assertThat(warnedAt).containsExactly(500);
        assertThat(brake.waitAt(NOW)).isEmpty();
    }

    @Test
    void FR_004_theGeneralCountStartsAgainEveryFifteenMinutes() {
        CodeBrake brake = CodeBrake.start(NOW).wrongFromAnyone(NOW).wrongFromAnyone(NOW);

        CodeBrake next = brake.wrongFromAnyone(NOW.plus(WAIT));

        assertThat(next.failures()).isEqualTo(1);
        assertThat(next.windowStartedAt()).isEqualTo(NOW.plus(WAIT));
    }
}
