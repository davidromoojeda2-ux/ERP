package com.techstore.channels.background;

import com.techstore.channels.security.SafeStackTrace;
import javax.sql.DataSource;
import net.javacrumbs.shedlock.core.LockProvider;
import net.javacrumbs.shedlock.provider.jdbctemplate.JdbcTemplateLockProvider;
import net.javacrumbs.shedlock.spring.annotation.EnableSchedulerLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.aop.interceptor.AsyncUncaughtExceptionHandler;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.boot.task.ThreadPoolTaskSchedulerCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.AsyncConfigurer;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Lo que corre sin que nadie lo pida: trabajos programados y entrega de eventos. Cada trabajo lleva
 * {@code @SchedulerLock}, para correr en una sola réplica. Sus errores se registran sin el mensaje, que puede traer
 * datos personales.
 */
@Configuration(proxyBeanMethods = false)
class BackgroundConfig {

    private static final Logger LOG = LoggerFactory.getLogger(BackgroundConfig.class);

    @Bean
    ThreadPoolTaskSchedulerCustomizer safeSchedulerErrors() {
        return scheduler -> scheduler.setErrorHandler(error -> SafeStackTrace.log(LOG, error));
    }

    @Bean
    static AsyncConfigurer safeAsyncErrors() {
        return new AsyncConfigurer() {
            @Override
            public AsyncUncaughtExceptionHandler getAsyncUncaughtExceptionHandler() {
                return (error, method, arguments) -> SafeStackTrace.log(LOG, error);
            }
        };
    }

    @Bean
    LockProvider lockProvider(DataSource dataSource) {
        return new JdbcTemplateLockProvider(JdbcTemplateLockProvider.Configuration.builder()
                .withJdbcTemplate(new JdbcTemplate(dataSource))
                .withTableName("platform.shedlock")
                .usingDbTime()
                .build());
    }

    @Configuration(proxyBeanMethods = false)
    @EnableScheduling
    @EnableSchedulerLock(defaultLockAtMostFor = "PT10M")
    @ConditionalOnBooleanProperty(name = "techstore.background-jobs", matchIfMissing = true)
    static class Jobs {}
}
