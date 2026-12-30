package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.ExpiredDeviceData;
import java.sql.Timestamp;
import java.time.Instant;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcExpiredDeviceData implements ExpiredDeviceData {

    private final JdbcClient db;

    JdbcExpiredDeviceData(JdbcClient db) {
        this.db = db;
    }

    @Override
    public void deleteRequests(Instant before) {
        delete("delete from identity.device_request where received_at < ?", before);
    }

    @Override
    public void deleteSessions(Instant before) {
        delete("delete from identity.device_session where started_at < ?", before);
    }

    @Override
    public void deleteAttempts(Instant before) {
        delete("delete from identity.device_code_attempt where window_started_at < ?", before);
    }

    private void delete(String sql, Instant before) {
        db.sql(sql).param(Timestamp.from(before)).update();
    }
}
