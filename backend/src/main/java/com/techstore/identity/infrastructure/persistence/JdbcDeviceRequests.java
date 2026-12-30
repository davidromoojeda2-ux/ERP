package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.DeviceRequests;
import java.sql.Timestamp;
import java.time.Instant;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** En PostgreSQL y no en memoria: hay dos réplicas (research R3). */
@Component
class JdbcDeviceRequests implements DeviceRequests {

    private final JdbcClient db;

    JdbcDeviceRequests(JdbcClient db) {
        this.db = db;
    }

    @Override
    public boolean firstUse(String keyId, byte[] nonce, Instant now) {
        return db.sql("""
                        insert into identity.device_request (key_id, nonce, received_at) values (?, ?, ?)
                        on conflict do nothing
                        """).param(keyId).param(nonce).param(Timestamp.from(now)).update() == 1;
    }
}
