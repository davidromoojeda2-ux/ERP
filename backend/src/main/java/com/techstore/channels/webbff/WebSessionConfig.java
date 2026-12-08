package com.techstore.channels.webbff;

import org.mongodb.spring.session.config.annotation.web.http.EnableMongoHttpSession;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.session.web.http.CookieSerializer;
import org.springframework.session.web.http.DefaultCookieSerializer;

/** Sesión web en MongoDB, común a todas las copias del servidor. Vence a los 30 min sin uso (RNF-09). */
@Configuration(proxyBeanMethods = false)
@EnableMongoHttpSession(collectionName = "web_session", maxInactiveIntervalInSeconds = 30 * 60)
class WebSessionConfig {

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
