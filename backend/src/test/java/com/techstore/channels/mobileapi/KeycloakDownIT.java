package com.techstore.channels.mobileapi;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.security.HttpProbe;
import com.techstore.identity.H1Data;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

/** Keycloak apagado desde el arranque: todavía no hay claves para revisar ningún token. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
@ExtendWith(OutputCaptureExtension.class)
class KeycloakDownIT {

    @LocalServerPort
    int port;

    @Value("${techstore.web.issuer}")
    String issuer;

    /** Con 401 la app pediría ingresar otra vez; con 500 muestra los datos guardados y «Reintentar». */
    @Test
    void theAppGetsAServerErrorInsteadOfLosingItsSession(CapturedOutput output) throws Exception {
        String token = new TestTokens(issuer).valid(H1Data.ANA);

        HttpResponse<String> response = new HttpProbe(port).get("/mobile/me", "Authorization", "Bearer " + token);

        assertThat(response.statusCode()).isEqualTo(500);
        assertThat(response.headers().firstValue("content-type")).hasValue("application/problem+json");
        assertThat(response.body()).contains("\"code\":\"INTERNAL_ERROR\"");
        assertThat(output.getAll()).doesNotContain(token, H1Data.ANA.toString());
    }
}
