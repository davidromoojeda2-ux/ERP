package com.techstore.identity.infrastructure.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.H1Data;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.application.AdminWeb;
import com.techstore.identity.application.CatalogData;
import java.net.http.HttpResponse;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.session.SessionRepository;

/** Lo que Elena recorre no nombra lo que no contrató (specs/008, historias 1 y 4). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class PackageVisibilityIT {

    private static final UUID ELENA_SUB = H1Data.id("210");
    private static final String PURCHASES = "(?s).*(Compras|purchas).*";

    @LocalServerPort
    int port;

    @Autowired
    DataSource dataSource;

    @Autowired
    SessionRepository<?> sessions;

    private AdminWeb web;
    private String elena;

    @BeforeEach
    void load() throws Exception {
        CatalogData.load(dataSource);
        web = new AdminWeb(port, sessions);
        elena = web.session(ELENA_SUB);
    }

    @AfterEach
    void clear() {
        CatalogData.clear(dataSource);
    }

    /** La lista de perfiles y la ficha de Jorge, que es comprador. */
    @ParameterizedTest
    @ValueSource(strings = {"/api/profiles", "/api/users/01940000-0000-7000-8000-000000000012"})
    void RFLIC01_E9_E14_E16_nothingNamesWhatIsNotContracted(String path) throws Exception {
        String with = body(path);
        CatalogData.contract(dataSource, event -> {}, PackageCode.BASIC);
        String without = body(path);

        assertThat(without).contains("Inventario").doesNotMatch(PURCHASES);
        assertThat(with).contains("Inventario").matches(PURCHASES);
        assertThat(body("/api/users?q=ramos")).contains("Jorge Ramos").doesNotMatch(PURCHASES);
    }

    private String body(String path) throws Exception {
        HttpResponse<String> response = web.get(elena, path);
        assertThat(response.statusCode()).isEqualTo(200);
        return response.body();
    }
}
