package com.techstore.identity.infrastructure.persistence;

import com.techstore.identity.application.port.out.AccessLock;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** {@code pg_advisory_xact_lock}: vale en las dos réplicas y se suelta solo al terminar la transacción (R6). */
@Component
class JdbcAccessLock implements AccessLock {

    /** El mismo para todo cambio de accesos. */
    static final long KEY = 190_001L;

    private final JdbcClient db;

    JdbcAccessLock(JdbcClient db) {
        this.db = db;
    }

    @Override
    public void acquire() {
        db.sql("select pg_advisory_xact_lock(?)").param(KEY).query().singleRow();
    }
}
