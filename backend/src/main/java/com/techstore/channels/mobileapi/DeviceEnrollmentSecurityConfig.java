package com.techstore.channels.mobileapi;

import com.techstore.identity.api.DeviceGate;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;

/**
 * Las dos únicas operaciones de la app sin una persona: usar un código y ver cómo va el registro (ADR-004, precisión 5;
 * research R4). Van antes que la cadena de {@code /mobile/**} y no aceptan un token: solo la firma del equipo.
 */
@Configuration(proxyBeanMethods = false)
class DeviceEnrollmentSecurityConfig {

    private static final RequestMatcher REGISTER =
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/mobile/devices");
    private static final RequestMatcher CURRENT =
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.GET, "/mobile/devices/current");

    /** Un registro lleva el código y el modelo: menos de 1 KB. */
    private static final int MAX_BODY = 4 * 1024;

    @Bean
    @Order(15)
    SecurityFilterChain deviceEnrollment(HttpSecurity http, DeviceGate gate) {
        DeviceSignatureFilter signature = new DeviceSignatureFilter(
                MAX_BODY,
                call -> HttpMethod.POST.matches(call.method()) ? gate.enrolling(call) : gate.registered(call));
        return http.securityMatcher(new OrRequestMatcher(REGISTER, CURRENT))
                .authorizeHttpRequests(requests -> requests.anyRequest().authenticated())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // Sin cookies no hay nada que proteger con CSRF
                .csrf(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .addFilterBefore(signature, AnonymousAuthenticationFilter.class)
                .build();
    }
}
