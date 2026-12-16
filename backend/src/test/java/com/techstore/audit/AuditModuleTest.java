package com.techstore.audit;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.audit.application.port.in.system.VerifyAuditTrailUseCase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.modulith.test.ApplicationModuleTest;

/** El módulo arranca solo, sin los demás. */
@ApplicationModuleTest
@Import(ContainersTestConfig.class)
class AuditModuleTest {

    @Autowired
    VerifyAuditTrailUseCase verify;

    @Test
    void theTrailCanBeReviewed() {
        assertThat(verify.execute().intact()).isTrue();
    }
}
