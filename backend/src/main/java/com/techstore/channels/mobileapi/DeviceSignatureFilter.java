package com.techstore.channels.mobileapi;

import com.techstore.channels.security.ErrorCodes;
import com.techstore.identity.api.AppDevice;
import com.techstore.identity.api.SignedCall;
import com.techstore.shared.error.BusinessException;
import com.techstore.shared.error.ErrorKind;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.function.Function;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.preauth.PreAuthenticatedAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Lee la solicitud tal como llegó y comprueba qué equipo la firmó ({@code contracts/device-signature.md}). Lo que sigue
 * recibe el mismo cuerpo que se revisó.
 */
class DeviceSignatureFilter extends OncePerRequestFilter {

    private static final String SIGNATURE = "X-Device-Signature";
    private static final String KEY = "X-Device-Key";
    private static final String IDEMPOTENCY_KEY = "Idempotency-Key";

    /** Con dos valores se revisaría uno y se usaría otro. */
    private static final List<String> ONLY_ONCE = List.of(
            SIGNATURE, KEY, IDEMPOTENCY_KEY, HttpHeaders.IF_MATCH, HttpHeaders.AUTHORIZATION, HttpHeaders.CONTENT_TYPE);

    private final int maxBody;
    private final Function<SignedCall, AppDevice> gate;

    /**
     * @param maxBody en bytes: se lee en memoria antes de saber quién lo envía
     * @param gate revisa la firma o lanza una {@link BusinessException} con su código
     */
    DeviceSignatureFilter(int maxBody, Function<SignedCall, AppDevice> gate) {
        this.maxBody = maxBody;
        this.gate = gate;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (request.getHeader(SIGNATURE) == null || ONLY_ONCE.stream().anyMatch(name -> isRepeated(request, name))) {
            ErrorCodes.send(request, response, HttpStatus.UNAUTHORIZED, "DEVICE_UNVERIFIED");
            return;
        }
        byte[] body = request.getInputStream().readNBytes(maxBody + 1);
        if (body.length > maxBody) {
            ErrorCodes.send(request, response, HttpStatus.CONTENT_TOO_LARGE, "REQUEST_TOO_LARGE");
            return;
        }
        AppDevice device;
        try {
            device = gate.apply(call(request, body));
        } catch (BusinessException denied) {
            if (denied.kind() != ErrorKind.UNAUTHENTICATED) {
                throw denied;
            }
            ErrorCodes.send(request, response, HttpStatus.UNAUTHORIZED, denied.code());
            return;
        }
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(new PreAuthenticatedAuthenticationToken(device, null, List.of()));
        SecurityContextHolder.setContext(context);
        chain.doFilter(new ReadRequest(request, body), response);
    }

    private static boolean isRepeated(HttpServletRequest request, String header) {
        return Collections.list(request.getHeaders(header)).size() > 1;
    }

    private static SignedCall call(HttpServletRequest request, byte[] body) {
        String query = request.getQueryString();
        return new SignedCall(
                request.getHeader(SIGNATURE),
                request.getHeader(KEY),
                request.getMethod(),
                query == null ? request.getRequestURI() : request.getRequestURI() + "?" + query,
                body,
                request.getHeader(HttpHeaders.AUTHORIZATION),
                request.getHeader(IDEMPOTENCY_KEY),
                request.getHeader(HttpHeaders.IF_MATCH),
                request.getHeader(HttpHeaders.CONTENT_TYPE));
    }

    /** De la conexión, el cuerpo solo se puede leer una vez: aquí empieza de nuevo en cada lectura. */
    private static final class ReadRequest extends HttpServletRequestWrapper {

        private final byte[] body;

        ReadRequest(HttpServletRequest request, byte[] body) {
            super(request);
            this.body = body.clone();
        }

        @Override
        public ServletInputStream getInputStream() {
            return new ReadBody(new ByteArrayInputStream(body));
        }

        @Override
        public BufferedReader getReader() {
            return new BufferedReader(new InputStreamReader(getInputStream(), StandardCharsets.UTF_8));
        }
    }

    private static final class ReadBody extends ServletInputStream {

        private final ByteArrayInputStream body;

        ReadBody(ByteArrayInputStream body) {
            this.body = body;
        }

        @Override
        public int read() {
            return body.read();
        }

        @Override
        public int read(byte[] target, int offset, int length) {
            return body.read(target, offset, length);
        }

        @Override
        public boolean isFinished() {
            return body.available() == 0;
        }

        @Override
        public boolean isReady() {
            return true;
        }

        @Override
        public void setReadListener(ReadListener listener) {
            throw new UnsupportedOperationException();
        }
    }
}
