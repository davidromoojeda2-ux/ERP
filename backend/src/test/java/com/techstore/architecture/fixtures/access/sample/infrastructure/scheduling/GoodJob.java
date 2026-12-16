package com.techstore.architecture.fixtures.access.sample.infrastructure.scheduling;

import com.techstore.architecture.fixtures.access.sample.application.port.in.system.SystemPort;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.scheduling.annotation.Scheduled;

public class GoodJob {
    SystemPort port;

    @Scheduled(cron = "0 0 3 * * *")
    @SchedulerLock(name = "good")
    void run() {}
}
