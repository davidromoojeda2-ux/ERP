package com.techstore.identity.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.AccessData;
import java.util.List;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Tablas de la cuenta propia: lo que la base rechaza aunque el servidor se equivoque (specs/009, data-model.md). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class OwnAccountSchemaIT {

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @BeforeEach
    void load() {
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
        db.sql("""
                insert into identity.account_change (event_id, user_id, kind, occurred_at, result)
                select '01940000-0000-7000-8000-000000000901', id, 'PHONE', now(), 'PHONE_CHANGED'
                from identity.app_user where username = 'atorres'
                """).update();
        db.sql("""
                insert into identity.phone_change
                select id, 'ana-1', now(), now() + interval '10 minutes'
                from identity.app_user where username = 'atorres'
                """).update();
        db.sql("insert into identity.code_check select id, 1, now() from identity.app_user where username = 'atorres'")
                .update();
    }

    @AfterEach
    void clear() {
        AccessData.clear(dataSource);
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            app_user_kept_session_check   | update identity.app_user set sessions_valid_from = null, kept_session_id = 'ana-1'
            account_change_pkey           | insert into identity.account_change select * from identity.account_change
            account_change_kind_check     | update identity.account_change set kind = 'OTRO'
            account_change_result_check   | update identity.account_change set result = 'PASSWORD_CHANGED'
            account_change_result_check   | update identity.account_change set kind = 'PASSWORD'
            account_change_result_check   | update identity.account_change set kind = 'PASSWORD', result = 'PASSWORD_CHANGED', credentials_to_remove = array[user_id]
            account_change_user_id_fkey   | update identity.account_change set user_id = gen_random_uuid()
            phone_change_pkey             | insert into identity.phone_change select * from identity.phone_change
            phone_change_expiry_check     | update identity.phone_change set expires_at = granted_at
            phone_change_user_id_fkey     | update identity.phone_change set user_id = gen_random_uuid()
            code_check_pkey               | insert into identity.code_check select * from identity.code_check
            code_check_checks_check       | update identity.code_check set checks = 6
            code_check_checks_check       | update identity.code_check set checks = 0
            code_check_user_id_fkey       | update identity.code_check set user_id = gen_random_uuid()
            """)
    void rejectsInvalidData(String constraint, String sql) {
        assertThatExceptionOfType(DataIntegrityViolationException.class)
                .isThrownBy(() -> db.sql(sql).update())
                .withMessageContaining("\"" + constraint + "\"");
    }

    @Test
    void queriesHaveTheirIndex() {
        List<String> indexes = db.sql(
                        "select indexdef from pg_indexes where schemaname = 'identity' and tablename = 'account_change'")
                .query(String.class)
                .list();

        assertThat(indexes).anyMatch(index -> index.endsWith("(user_id, occurred_at)"));
        assertThat(indexes).anyMatch(index -> index.endsWith("WHERE (applied_at IS NULL)"));
    }
}
