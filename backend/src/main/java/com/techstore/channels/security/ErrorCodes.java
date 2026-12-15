package com.techstore.channels.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpStatus;

/** Permite que una cadena de seguridad responda el error {@code Problem} con un código propio del contrato. */
public final class ErrorCodes {

    static final String ATTRIBUTE = ErrorCodes.class.getName();

    private ErrorCodes() {}

    public static void send(HttpServletRequest request, HttpServletResponse response, HttpStatus status, String code)
            throws IOException {
        request.setAttribute(ATTRIBUTE, code);
        response.sendError(status.value());
    }
}
