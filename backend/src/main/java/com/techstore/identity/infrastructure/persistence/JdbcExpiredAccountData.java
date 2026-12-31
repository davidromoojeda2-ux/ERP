package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.ExpiredAccountData;
import java.sql.Timestamp;
import java.time.Instant;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class JdbcExpiredAccountData implements ExpiredAccountData {

    private final JdbcClient db;

    JdbcExpiredAccountData(JdbcClient db) {
        this.db = db;
    }

    @Override
    public void deleteChanges(Instant appliedBefore) {
        delete("delete from identity.account_change where applied_at < ?", appliedBefore);
    }

    @Override
    public void deletePermits(Instant expiredBefore) {
        delete("delete from identity.phone_change where expires_at < ?", expiredBefore);
    }

    @Override
    public void deleteCodeChecks(Instant startedBefore) {
        delete("delete from identity.code_check where window_started_at < ?", startedBefore);
    }

    private void delete(String sql, Instant before) {
        db.sql(sql).param(Timestamp.from(before)).update();
    }
}
