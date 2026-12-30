package com.techstore.identity.infrastructure.scheduling;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.H1Data;
import com.techstore.identity.application.DeviceData;
import com.techstore.identity.application.port.in.system.CleanDeviceDataUseCase;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

/** Borra lo vencido y nada más (T032, data-model.md, «Limpieza»). */
@SpringBootTest
@Import(ContainersTestConfig.class)
class CleanDeviceDataJobIT {

    private static final String PRINT = "A".repeat(43);

    @Autowired
    DataSource dataSource;

    @Autowired
    CleanDeviceDataUseCase cleanDeviceData;

    private DeviceData data;

    @BeforeEach
    void load() {
        data = new DeviceData(dataSource);
        data.load();
    }

    @AfterEach
    void clear() {
        data.clear();
    }

    @Test
    void R3_requestsAreForgottenOnlyWhenTheyCanNoLongerBeRepeated() {
        for (String age : new String[] {"9 minutes", "10 minutes", "12 minutes"}) {
            data.db().sql("""
                            insert into identity.device_request
                            values (?, decode(md5(?), 'hex'), now() - cast(? as interval))
                            """).param(PRINT).param(age).param(age).update();
        }

        new CleanDeviceDataJob(cleanDeviceData).run();

        assertThat(count("device_request where received_at > now() - interval '11 minutes'"))
                .isEqualTo(2);
        assertThat(count("device_request")).isEqualTo(2);
    }

    @Test
    void R16_sessionsAndBrakesAreForgottenAfterADay() {
        UUID device = UUID.randomUUID();
        data.db()
                .sql("""
                insert into identity.device (id, branch_id, use, name, name_key, model, public_key, key_id, status,
                    created_by, code_created_at, registered_at)
                values (:id, :branch, 'CAJA', 'Caja 1', 'caja 1', 'Moto', decode(repeat('00', 91), 'hex'), :print,
                    'POR_APROBAR', :id, now(), now())
                """)
                .param("id", device)
                .param("branch", H1Data.id("104"))
                .param("print", PRINT)
                .update();
        for (String age : new String[] {"23 hours", "25 hours"}) {
            data.db()
                    .sql("insert into identity.device_session values (?, ?, ?, now() - cast(? as interval))")
                    .param("sesion de " + age)
                    .param(device)
                    .param(H1Data.id("018"))
                    .param(age)
                    .update();
            data.db()
                    .sql("insert into identity.device_code_attempt values (?, 1, now() - cast(? as interval), null)")
                    .param("equipo de " + age)
                    .param(age)
                    .update();
        }

        new CleanDeviceDataJob(cleanDeviceData).run();

        assertThat(count("device_session where session_id = 'sesion de 23 hours'"))
                .isEqualTo(1);
        assertThat(count("device_session")).isEqualTo(1);
        assertThat(count("device_code_attempt where source = 'equipo de 23 hours'"))
                .isEqualTo(1);
        assertThat(count("device_code_attempt")).isEqualTo(1);
        assertThat(count("device")).as("un equipo nunca se borra").isEqualTo(1);
    }

    private long count(String from) {
        return data.db()
                .sql("select count(*) from identity." + from)
                .query(Long.class)
                .single();
    }
}
