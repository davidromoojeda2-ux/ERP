package com.techstore.channels.webbff;

import java.time.Duration;
import java.util.concurrent.TimeUnit;
import org.springframework.boot.mongodb.autoconfigure.MongoClientSettingsBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.mongodb.core.MongoOperations;
import org.springframework.session.config.annotation.web.http.EnableSpringHttpSession;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;

/** Sesión web en MongoDB, común a todas las copias del servidor. Vence a los 30 min sin uso (RNF-09). */
@Configuration(proxyBeanMethods = false)
@EnableSpringHttpSession
class WebSessionConfig {

    private static final Duration UNUSED = Duration.ofMinutes(30);

    @Bean
    WebSessions sessionRepository(MongoOperations mongo) {
        return new WebSessions(mongo, UNUSED);
    }

    /** Si MongoDB cae, cada solicitud falla pronto en vez de ocupar un hilo 30 s. */
    @Bean
    MongoClientSettingsBuilderCustomizer mongoTimeouts() {
        return settings -> settings.applyToClusterSettings(
                        cluster -> cluster.serverSelectionTimeout(2, TimeUnit.SECONDS))
                .applyToSocketSettings(
                        socket -> socket.connectTimeout(2, TimeUnit.SECONDS).readTimeout(5, TimeUnit.SECONDS));
    }

    @Bean
    CookieSerializer sessionCookie() {
        DefaultCookieSerializer cookie = new DefaultCookieSerializer();
        cookie.setCookieName("SESSION");
        cookie.setUseHttpOnlyCookie(true);
        cookie.setUseSecureCookie(true);
        cookie.setSameSite("Strict");
        return cookie;
    }
}
