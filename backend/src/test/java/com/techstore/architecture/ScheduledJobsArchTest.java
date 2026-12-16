package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClasses;
import java.util.List;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.junit.jupiter.api.Test;
import org.springframework.scheduling.annotation.Scheduled;

/** Con varias réplicas, cada trabajo corre en una sola (specs/007, research R9). */
class ScheduledJobsArchTest {

    @Test
    void everyJobHasItsOwnLock() {
        JavaClasses production = ArchitectureClasses.production();

        assertThat(withoutLock(production)).isEmpty();
        assertThat(lockNames(production)).isNotEmpty().doesNotHaveDuplicates();
    }

    @Test
    void detectsAJobWithoutLock() {
        assertThat(withoutLock(ArchitectureClasses.fixture("access"))).containsExactly("JobWithoutLock");
    }

    private static List<String> withoutLock(JavaClasses classes) {
        return classes.stream()
                .flatMap(type -> type.getMethods().stream())
                .filter(method ->
                        method.isAnnotatedWith(Scheduled.class) && !method.isAnnotatedWith(SchedulerLock.class))
                .map(method -> method.getOwner().getSimpleName())
                .toList();
    }

    private static List<String> lockNames(JavaClasses classes) {
        return classes.stream()
                .flatMap(type -> type.getMethods().stream())
                .filter(method -> method.isAnnotatedWith(SchedulerLock.class))
                .map(method -> method.getAnnotationOfType(SchedulerLock.class).name())
                .toList();
    }
}
