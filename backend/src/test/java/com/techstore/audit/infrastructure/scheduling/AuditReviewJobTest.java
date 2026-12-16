package com.techstore.audit.infrastructure.scheduling;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.audit.application.port.in.system.VerifyAuditTrailUseCase.Review;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class AuditReviewJobTest {

    @Test
    void CU19_E56_anAlterationIsAnError(CapturedOutput output) {
        new AuditReviewJob(() -> new Review(7, false)).run();

        assertThat(output).contains("ERROR").contains("alterado después de la entrada 7");
    }

    @Test
    void CU19_E56_anEmptyTrailIsAnError(CapturedOutput output) {
        new AuditReviewJob(() -> new Review(0, true)).run();

        assertThat(output).contains("ERROR").contains("está vacío");
    }

    @Test
    void CU19_E56_anAlteredFirstEntryIsNotAnEmptyTrail(CapturedOutput output) {
        new AuditReviewJob(() -> new Review(0, false)).run();

        assertThat(output).contains("alterado después de la entrada 0").doesNotContain("vacío");
    }

    @Test
    void theNumberOfEntriesIsLeftOutsideTheDatabase(CapturedOutput output) {
        new AuditReviewJob(() -> new Review(7, true)).run();

        assertThat(output).contains("7 entradas sin alterar").doesNotContain("ERROR");
    }
}
