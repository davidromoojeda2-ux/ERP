package com.techstore.identity.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.assertj.core.api.Assertions.assertThatNoException;

import com.techstore.ContainersTestConfig;
import com.techstore.identity.AccessData;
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

/** Tablas de los equipos de la app: lo que la base rechaza aunque el servidor se equivoque (specs/009, data-model.md). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class DeviceSchemaIT {

    private static final String CENTRO = "01940000-0000-7000-8000-000000000104";
    private static final String MIRAFLORES = "01940000-0000-7000-8000-000000000101";
    private static final String ELENA = "01940000-0000-7000-8000-000000000010";

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    /** Caja 1 activa, Caja 3 con un código vigente. */
    @BeforeEach
    void load() {
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
        code(CENTRO, "caja 3", 3);
        device(CENTRO, "caja 1", 1, "ACTIVO");
    }

    @AfterEach
    void clear() {
        AccessData.clear(dataSource);
    }

    @Test
    void FR_001_aNameIsReservedOnlyWhileItsCodeWorks() {
        rejects("device_code_name_key", () -> code(CENTRO, "caja 3", 4));
        assertThatNoException().isThrownBy(() -> code(MIRAFLORES, "caja 3", 4));

        cancelCode();
        assertThatNoException().isThrownBy(() -> code(CENTRO, "caja 3", 5));
    }

    @Test
    void FR_002_twoCodesThatWorkAreNeverTheSame() {
        rejects("device_code_code_hash_key", () -> code(CENTRO, "caja 4", 3));

        cancelCode();
        assertThatNoException().isThrownBy(() -> code(CENTRO, "caja 4", 3));
    }

    @ParameterizedTest
    @CsvSource({"POR_APROBAR", "ACTIVO"})
    void FR_001_aNameIsNotRepeatedAmongTheDevicesOfABranch(String status) {
        rejects("device_name_key", () -> device(CENTRO, "caja 1", 2, status));
        assertThatNoException().isThrownBy(() -> device(MIRAFLORES, "caja 1", 2, status));
    }

    @ParameterizedTest
    @CsvSource({"RECHAZADO", "QUITADO"})
    void FR_014_aRejectedOrRemovedDeviceFreesItsName(String status) {
        device(CENTRO, "caja 2", 2, status);

        assertThatNoException().isThrownBy(() -> device(CENTRO, "caja 2", 4, "ACTIVO"));
    }

    @Test
    void FR_006_aKeyBelongsToOneDeviceForever() {
        rejects("device_key_id_key", () -> device(CENTRO, "caja 5", 1, "ACTIVO"));

        db.sql("""
                update identity.device set status = 'QUITADO', removed_by = created_by, removed_at = now(),
                    removal_reason = 'Se perdió'
                """).update();
        rejects("device_key_id_key", () -> device(CENTRO, "caja 5", 1, "POR_APROBAR"));
    }

    @Test
    void FR_008_aOneTimeNumberIsAcceptedOncePerDevice() {
        device(CENTRO, "caja 2", 2, "ACTIVO");
        request("caja 1", 9);

        rejects("device_request_pkey", () -> request("caja 1", 9));
        assertThatNoException().isThrownBy(() -> request("caja 2", 9));
    }

    /** Quien usa un código todavía no es un equipo: su número también se guarda (research R3). */
    @Test
    void FR_008_theNumberOfAKeyWithoutADeviceIsKeptToo() {
        String save = """
                insert into identity.device_request (key_id, nonce, received_at)
                values (repeat('z', 43), decode(repeat('00', 16), 'hex'), now())
                """;
        db.sql(save).update();

        rejects("device_request_pkey", () -> db.sql(save).update());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            device_code_use_check         | update identity.device_code set use = 'OTRO'
            device_code_name_check        | update identity.device_code set name = ' '
            device_code_owner_check       | update identity.device_code set use = 'CELULAR'
            device_code_owner_check       | update identity.device_code set assigned_user_id = created_by
            device_code_hash_check        | update identity.device_code set code_hash = 'K7M492QX'
            device_code_expiry_check      | update identity.device_code set expires_at = created_at
            device_code_end_check         | update identity.device_code set used_at = now(), cancelled_at = now(), cancelled_by = created_by
            device_code_cancel_check      | update identity.device_code set cancelled_at = now()
            device_code_cancel_check      | update identity.device_code set cancelled_by = created_by
            device_code_branch_id_fkey    | update identity.device_code set branch_id = gen_random_uuid()
            device_code_assigned_user_id_fkey | update identity.device_code set use = 'CELULAR', assigned_user_id = gen_random_uuid()
            device_use_check              | update identity.device set use = 'OTRO'
            device_name_check             | update identity.device set name = ' '
            device_owner_check            | update identity.device set use = 'CELULAR'
            device_owner_check            | update identity.device set assigned_user_id = created_by
            device_public_key_check       | update identity.device set public_key = '\\x00'
            device_key_id_check           | update identity.device set key_id = 'corta'
            device_status_check           | update identity.device set status = 'OTRO'
            device_decision_check         | update identity.device set decided_at = null, decided_by = null
            device_decision_check         | update identity.device set decided_by = null
            device_decision_check         | update identity.device set status = 'POR_APROBAR'
            device_removal_check          | update identity.device set status = 'QUITADO'
            device_removal_check          | update identity.device set removal_reason = 'Se perdió'
            device_removal_check          | update identity.device set removed_at = now(), removed_by = created_by, removal_reason = 'Se perdió'
            device_removal_check          | update identity.device set status = 'QUITADO', removed_at = now(), removed_by = created_by, removal_reason = ' '
            device_removal_check          | update identity.device set status = 'QUITADO', removed_at = now(), removed_by = created_by
            device_branch_id_fkey         | update identity.device set branch_id = gen_random_uuid()
            device_assigned_user_id_fkey  | update identity.device set use = 'CELULAR', assigned_user_id = gen_random_uuid()
            device_request_nonce_check    | insert into identity.device_request (key_id, nonce, received_at) select key_id, '\\x00', now() from identity.device
            device_request_key_id_check   | insert into identity.device_request (key_id, nonce, received_at) values ('corta', decode(repeat('00', 16), 'hex'), now())
            device_session_device_id_fkey | insert into identity.device_session (session_id, device_id, user_id, started_at) select 's', gen_random_uuid(), created_by, now() from identity.device
            device_session_user_id_fkey   | insert into identity.device_session (session_id, device_id, user_id, started_at) select 's', id, gen_random_uuid(), now() from identity.device
            device_code_attempt_failures_check | insert into identity.device_code_attempt (source, failures, window_started_at) values ('*', -1, now())
            """)
    void rejectsInvalidData(String constraint, String sql) {
        rejects(constraint, () -> db.sql(sql).update());
    }

    @Test
    void FR_010_R16_aSessionStaysInTheDeviceWhereItStarted() {
        device(CENTRO, "caja 2", 2, "ACTIVO");
        String start = """
                insert into identity.device_session (session_id, device_id, user_id, started_at)
                select 'sesion-de-lucia', id, created_by, now() from identity.device where name_key = ?
                """;
        db.sql(start).param("caja 1").update();

        rejects("device_session_pkey", () -> db.sql(start).param("caja 2").update());
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', textBlock = """
            device         | (branch_id, status, name_key)
            device_request | (received_at)
            """)
    void queriesHaveTheirIndex(String table, String columns) {
        assertThat(db.sql("select indexdef from pg_indexes where schemaname = 'identity' and tablename = ?")
                        .param(table)
                        .query(String.class)
                        .list())
                .anyMatch(index -> index.endsWith(columns));
    }

    private static void rejects(String constraint, Runnable change) {
        assertThatExceptionOfType(DataIntegrityViolationException.class)
                .isThrownBy(change::run)
                .withMessageContaining("\"" + constraint + "\"");
    }

    private void cancelCode() {
        db.sql(
                        "update identity.device_code set cancelled_at = now(), cancelled_by = created_by where cancelled_at is null")
                .update();
    }

    private void code(String branch, String nameKey, int hash) {
        db.sql("""
                insert into identity.device_code
                    (id, branch_id, use, name, name_key, code_hash, created_by, created_at, expires_at)
                values (uuidv7(), :branch::uuid, 'CAJA', :name, :name, decode(lpad(:hash, 64, '0'), 'hex'),
                    :elena::uuid, now(), now() + interval '15 minutes')
                """)
                .param("branch", branch)
                .param("name", nameKey)
                .param("hash", String.valueOf(hash))
                .param("elena", ELENA)
                .update();
    }

    /** @param key la misma clave da la misma huella */
    private void device(String branch, String nameKey, int key, String status) {
        db.sql("""
                insert into identity.device
                    (id, branch_id, use, name, name_key, model, public_key, key_id, status, created_by,
                     code_created_at, registered_at, decided_by, decided_at, removed_by, removed_at, removal_reason)
                values (uuidv7(), :branch::uuid, 'CAJA', :name, :name, 'Moto G84',
                    decode(lpad(:key, 182, '0'), 'hex'), lpad(:key, 43, '0'), :status, :elena::uuid, now(), now(),
                    case when :status <> 'POR_APROBAR' then :elena::uuid end,
                    case when :status <> 'POR_APROBAR' then now() end,
                    case when :status = 'QUITADO' then :elena::uuid end,
                    case when :status = 'QUITADO' then now() end,
                    case when :status = 'QUITADO' then 'Se perdió' end)
                """)
                .param("branch", branch)
                .param("name", nameKey)
                .param("key", String.valueOf(key))
                .param("status", status)
                .param("elena", ELENA)
                .update();
    }

    private void request(String device, int nonce) {
        db.sql("""
                insert into identity.device_request (key_id, nonce, received_at)
                select key_id, decode(lpad(:nonce, 32, '0'), 'hex'), now() from identity.device where name_key = :device
                """)
                .param("nonce", String.valueOf(nonce))
                .param("device", device)
                .update();
    }
}
