import static org.junit.jupiter.api.Assertions.assertEquals;

import java.sql.DriverManager;
import org.junit.jupiter.api.Test;
import org.testcontainers.postgresql.PostgreSQLContainer;

class PostgresEnDockerTest {
    @Test
    void creaUnaBaseLimpiaYConsulta() throws Exception {
        try (var pg = new PostgreSQLContainer("postgres:18-alpine")) {
            pg.start();
            try (var c = DriverManager.getConnection(pg.getJdbcUrl(), pg.getUsername(), pg.getPassword());
                    var rs = c.createStatement().executeQuery("select 41 + 1")) {
                rs.next();
                assertEquals(42, rs.getInt(1));
            }
        }
    }
}
