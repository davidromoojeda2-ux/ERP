package com.techstore.channels.webbff;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.channels.security.HttpProbe;
import java.net.http.HttpResponse;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

/** Con Keycloak apagado la persona vuelve a la web con un motivo, no a una página en blanco (research R16). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class LoginAvailabilityIT {

    @LocalServerPort
    int port;

    @ParameterizedTest
    @CsvSource({
        "/oauth2/start, LOGIN_UNAVAILABLE",
        "/oauth2/authorization/keycloak, LOGIN_UNAVAILABLE",
        "/login/oauth2/code/keycloak?error=access_denied&state=x, LOGIN_FAILED",
        "/login/oauth2/code/keycloak?code=x&state=x, LOGIN_FAILED"
    })
    void R16_goesBackToTheWebWithAReason(String path, String code) throws Exception {
        HttpResponse<String> response = new HttpProbe(port).get(path);

        assertThat(response.statusCode()).isEqualTo(302);
        assertThat(response.headers().firstValue("location")).hasValue("http://localhost:4200/ingreso?error=" + code);
        assertThat(response.headers().allValues("set-cookie")).noneMatch(cookie -> cookie.startsWith("SESSION="));
    }
}
