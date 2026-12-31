package com.techstore.channels.webbff;

import com.techstore.channels.security.ErrorCodes;
import com.techstore.channels.security.SessionCutoffFilter;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.api.RegisterLogin;
import com.techstore.identity.api.SessionValidity;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.converter.FormHttpMessageConverter;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.PermissionEvaluator;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.client.endpoint.RestClientAuthorizationCodeTokenResponseClient;
import org.springframework.security.oauth2.client.http.OAuth2ErrorResponseErrorHandler;
import org.springframework.security.oauth2.client.oidc.authentication.OidcIdTokenDecoderFactory;
import org.springframework.security.oauth2.client.oidc.authentication.OidcIdTokenValidator;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestRedirectFilter;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.http.converter.OAuth2AccessTokenResponseHttpMessageConverter;
import org.springframework.security.oauth2.jwt.JwtDecoderFactory;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.json.JsonMapper;

/** Cadena de la web (ADR-004): solo acepta la cookie de sesión y nunca redirige una consulta de {@code /api}. */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(WebProperties.class)
class WebSecurityConfig {

    private static final Logger LOG = LoggerFactory.getLogger(WebSecurityConfig.class);

    @Bean
    @Order(10)
    SecurityFilterChain web(
            HttpSecurity http,
            WebProperties web,
            ClientRegistrationRepository clients,
            PermissionEvaluator permissions,
            RegisterLogin registerLogin,
            SessionValidity sessionValidity,
            JsonMapper json) {
        return http.securityMatcher("/api/**", "/oauth2/**", "/login/oauth2/**")
                .authorizeHttpRequests(requests -> requests.requestMatchers(WebLogoutHandler.LOGOUT)
                        .access((user, context) -> new AuthorizationDecision(
                                permissions.hasPermission(user.get(), null, IdentityPermissions.SESSION_CLOSE)))
                        .anyRequest()
                        .authenticated())
                .securityContext(
                        context -> context.securityContextRepository(new WebSecurityContextRepository(registerLogin)))
                .oauth2Login(login -> login.authorizedClientRepository(new NoAuthorizedClients())
                        .authorizationEndpoint(start -> start.authorizationRequestResolver(loginRequests(clients)))
                        .tokenEndpoint(token -> token.accessTokenResponseClient(codeExchange()))
                        .successHandler((request, response, user) -> response.sendRedirect(web.url() + "/"))
                        .failureHandler((request, response, failure) -> loginFailed(web, response, failure)))
                // Sesión nueva al ingresar y la anterior borrada: cambiar solo el id la dejaba viva en MongoDB
                .sessionManagement(session -> session.sessionFixation(fixation -> fixation.newSession()))
                .csrf(csrf -> csrf.spa().csrfTokenRepository(csrfCookie()))
                .exceptionHandling(errors -> errors.authenticationEntryPoint(WebSecurityConfig::unauthenticated)
                        .accessDeniedHandler(WebSecurityConfig::denied))
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .addFilterBefore(new LoginAvailabilityFilter(web), OAuth2AuthorizationRequestRedirectFilter.class)
                .addFilterBefore(new AccountReturn(web), OAuth2AuthorizationRequestRedirectFilter.class)
                .addFilterBefore(new SessionCutoffFilter(sessionValidity), AuthorizationFilter.class)
                .addFilterAfter(new WebLogoutHandler(web, json), AuthorizationFilter.class)
                .build();
    }

    /** Direcciones escritas una a una: el servidor arranca aunque Keycloak esté apagado. */
    @Bean
    ClientRegistrationRepository keycloakClient(WebProperties web) {
        return new InMemoryClientRegistrationRepository(ClientRegistration.withRegistrationId("keycloak")
                .clientId(WebProperties.CLIENT_ID)
                .clientSecret(web.clientSecret())
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri(web.url() + "/login/oauth2/code/keycloak")
                .scope("openid")
                .issuerUri(web.issuer())
                .authorizationUri(web.keycloak("auth"))
                .tokenUri(web.keycloak("token"))
                .jwkSetUri(web.keycloak("certs"))
                .userNameAttributeName("sub")
                .build());
    }

    @Bean
    JwtDecoderFactory<ClientRegistration> idTokenDecoders() {
        OidcIdTokenDecoderFactory decoders = new OidcIdTokenDecoderFactory();
        decoders.setJwtValidatorFactory(client -> new DelegatingOAuth2TokenValidator<>(
                new JwtTimestampValidator(), new OidcIdTokenValidator(client), new RecentLoginValidator()));
        return decoders;
    }

    private static OAuth2AuthorizationRequestResolver loginRequests(ClientRegistrationRepository clients) {
        DefaultOAuth2AuthorizationRequestResolver resolver =
                new DefaultOAuth2AuthorizationRequestResolver(clients, "/oauth2/authorization");
        resolver.setAuthorizationRequestCustomizer(OAuth2AuthorizationRequestCustomizers.withPkce()
                .andThen(request -> request.additionalParameters(extra -> extra.put("prompt", "login"))));
        return resolver;
    }

    private static RestClientAuthorizationCodeTokenResponseClient codeExchange() {
        OAuth2ErrorResponseErrorHandler errors = new OAuth2ErrorResponseErrorHandler();
        RestClientAuthorizationCodeTokenResponseClient client = new RestClientAuthorizationCodeTokenResponseClient();
        client.setRestClient(RestClient.builder()
                .requestFactory(KeycloakHttp.withReadTimeout(Duration.ofSeconds(5)))
                .configureMessageConverters(converters -> converters
                        .addCustomConverter(new FormHttpMessageConverter())
                        .addCustomConverter(new OAuth2AccessTokenResponseHttpMessageConverter()))
                .defaultStatusHandler(
                        HttpStatusCode::isError,
                        (request, response) -> errors.handleError(request.getURI(), request.getMethod(), response))
                .build());
        return client;
    }

    private static CookieCsrfTokenRepository csrfCookie() {
        CookieCsrfTokenRepository cookie = CookieCsrfTokenRepository.withHttpOnlyFalse();
        cookie.setCookiePath("/");
        cookie.setCookieCustomizer(settings -> settings.secure(true).sameSite("Strict"));
        return cookie;
    }

    private static void loginFailed(WebProperties web, HttpServletResponse response, AuthenticationException failure)
            throws IOException {
        // Solo las clases: el detalle puede repetir lo que llegó en la dirección
        LOG.warn(
                "Ingreso no completado: {}, causa {}",
                failure.getClass().getSimpleName(),
                failure.getCause() == null
                        ? "ninguna"
                        : failure.getCause().getClass().getSimpleName());
        response.sendRedirect(web.loginError("LOGIN_FAILED"));
    }

    private static void unauthenticated(
            HttpServletRequest request, HttpServletResponse response, AuthenticationException failure)
            throws IOException {
        boolean expired = request.getRequestedSessionId() != null && !request.isRequestedSessionIdValid();
        ErrorCodes.send(request, response, HttpStatus.UNAUTHORIZED, expired ? "SESSION_EXPIRED" : "UNAUTHENTICATED");
    }

    private static void denied(HttpServletRequest request, HttpServletResponse response, AccessDeniedException failure)
            throws IOException {
        ErrorCodes.send(
                request,
                response,
                HttpStatus.FORBIDDEN,
                failure instanceof CsrfException ? "CSRF_INVALID" : "FORBIDDEN");
    }
}
