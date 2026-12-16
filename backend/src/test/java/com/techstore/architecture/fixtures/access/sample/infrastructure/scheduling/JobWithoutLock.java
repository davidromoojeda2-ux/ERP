package com.techstore.architecture.fixtures.access.sample.infrastructure.scheduling;

import org.springframework.scheduling.annotation.Scheduled;

public class JobWithoutLock {
    @Scheduled(cron = "0 0 3 * * *")
    void run() {}
}
