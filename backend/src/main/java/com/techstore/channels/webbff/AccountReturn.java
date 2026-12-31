package com.techstore.channels.webbff;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * El regreso de la página de ingreso después de cambiar la contraseña o el celular. Va a Mi cuenta sin nada de lo que
 * trae la dirección: Keycloak le agrega datos de la sesión, y la pantalla le pregunta al servidor qué cambió (specs/009,
 * R17). No exige sesión: si venció, la web lleva al ingreso.
 */
class AccountReturn extends OncePerRequestFilter {

    static final String PATH = "/login/oauth2/account";

    private final WebProperties web;

    AccountReturn(WebProperties web) {
        this.web = web;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !PATH.equals(request.getServletPath());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException {
        response.sendRedirect(web.url() + "/mi-cuenta/listo");
    }
}
