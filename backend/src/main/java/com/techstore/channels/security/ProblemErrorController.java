package com.techstore.channels.security;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Errores fuera de los controladores (filtros, cadenas de seguridad, Tomcat). Pedir {@code /error} está negado. */
@RestController
class ProblemErrorController implements ErrorController {

    @RequestMapping("/error")
    ResponseEntity<Object> error(HttpServletRequest request) {
        Integer status = (Integer) request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
        HttpStatus known = status == null ? null : HttpStatus.resolve(status);
        HttpStatus answer = known == null ? HttpStatus.INTERNAL_SERVER_ERROR : known;
        String code = (String) request.getAttribute(ErrorCodes.ATTRIBUTE);
        return Problems.of(request, answer, code == null ? Problems.defaultCode(answer) : code, HttpHeaders.EMPTY);
    }
}
