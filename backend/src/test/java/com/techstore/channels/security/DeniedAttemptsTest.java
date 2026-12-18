package com.techstore.channels.security;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.audit.api.DeniedAttempt;
import com.techstore.identity.api.AuthorizationContext;
import com.techstore.identity.api.CurrentAuthorization;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.access.AccessDeniedException;

/** El equipo sale de una lista cerrada: el texto del navegador lo escribe quien envía (RNF-10). */
class DeniedAttemptsTest {

    private final List<DeniedAttempt> recorded = new ArrayList<>();
    private final MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/algo");

    /** Nadie con sesión: basta para mirar el resto del registro. */
    private record Nobody() implements CurrentAuthorization {
        @Override
        public AuthorizationContext get() {
            throw new IllegalStateException();
        }

        @Override
        public Optional<Person> person() {
            return Optional.empty();
        }
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            Mozilla/5.0 (Windows NT 10.0) Chrome/143.0 Safari/537.36 Edg/143.0 | Edge en Windows
            Mozilla/5.0 (Windows NT 10.0) Chrome/143.0 Safari/537.36 OPR/120.0 | Opera en Windows
            Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0 | Firefox en Linux
            Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0) Version/26.0 Safari/605.1 | Safari en Mac
            Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) Version/26.0 Safari/604.1 | Safari en iPhone
            Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) CriOS/143.0 Safari/604.1 | Chrome en iPhone
            Mozilla/5.0 (iPad; CPU OS 26_0 like Mac OS X) FxiOS/140.0 Safari/604.1 | Firefox en iPad
            Mozilla/5.0 (Linux; Android 16) Chrome/143.0 Mobile Safari/537.36 | Chrome en Android
            Chrome/143.0 | Chrome
            Mozilla/5.0 (Windows NT 10.0) Desconocido/1.0 | Windows
            <script>clave=123</script> |
            '' |
            """)
    void theClientComesFromAClosedList(String userAgent, String client) {
        request.addHeader("User-Agent", userAgent);

        new DeniedAttempts(new Nobody(), recorded::add).record(request, new AccessDeniedException("no"), "FORBIDDEN");

        assertThat(recorded).singleElement().extracting(DeniedAttempt::client).isEqualTo(client);
    }

    @Test
    void withoutOperationTheActionIsTheMethod() {
        new DeniedAttempts(new Nobody(), recorded::add).record(request, new AccessDeniedException("no"), "FORBIDDEN");

        assertThat(recorded).singleElement().extracting(DeniedAttempt::action).isEqualTo("POST");
    }

    @Test
    void ifItCannotBeRecordedTheRequestIsStillRejected() {
        DeniedAttempts broken = new DeniedAttempts(new Nobody(), attempt -> {
            throw new IllegalStateException("sin base");
        });

        assertThat(new ProblemDetailHandler(broken)
                        .denied(new AccessDeniedException("no"), request)
                        .getStatusCode()
                        .value())
                .isEqualTo(403);
    }
}
