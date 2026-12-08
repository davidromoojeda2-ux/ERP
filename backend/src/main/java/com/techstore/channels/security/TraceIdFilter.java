package com.techstore.channels.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerMapping;

/**
 * Da a cada solicitud un código creado en el servidor y deja su registro (FR-015). Anota la plantilla de la ruta, no la
 * dirección pedida, porque esta puede traer datos personales.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
class TraceIdFilter extends OncePerRequestFilter {

    static final String TRACE_ID = "traceId";

    private static final Logger LOG = LoggerFactory.getLogger(TraceIdFilter.class);

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException {
        String traceId = UUID.randomUUID().toString().replace("-", "");
        long start = System.nanoTime();
        // El despacho de errores ocurre después de este filtro y lo lee de la solicitud
        request.setAttribute(TRACE_ID, traceId);
        MDC.put(TRACE_ID, traceId);
        try {
            chain.doFilter(request, response);
        } catch (Exception failure) {
            SafeStackTrace.log(LOG, failure);
            if (!response.isCommitted()) {
                response.sendError(HttpStatus.INTERNAL_SERVER_ERROR.value());
            }
        } finally {
            Object route = request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
            LOG.info(
                    "{} {} {} {} ms",
                    request.getMethod(),
                    route == null ? "(sin ruta)" : route,
                    response.getStatus(),
                    (System.nanoTime() - start) / 1_000_000);
            MDC.remove(TRACE_ID);
        }
    }
}
