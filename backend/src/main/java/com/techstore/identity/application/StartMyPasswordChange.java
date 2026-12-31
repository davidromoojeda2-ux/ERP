package com.techstore.identity.application;

import com.techstore.identity.application.port.in.StartMyPasswordChangeUseCase;
import com.techstore.identity.application.port.out.AccountSteps;
import com.techstore.identity.application.port.out.ProviderPages;
import java.net.URI;
import java.time.Instant;
import org.springframework.stereotype.Service;

@Service
class StartMyPasswordChange implements StartMyPasswordChangeUseCase {

    private final AccountSteps steps;
    private final ProviderPages pages;

    StartMyPasswordChange(AccountSteps steps, ProviderPages pages) {
        this.steps = steps;
        this.pages = pages;
    }

    @Override
    public URI execute() {
        steps.opened(Instant.now());
        return pages.changePassword();
    }
}
