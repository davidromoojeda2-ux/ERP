package com.techstore.audit;

import java.util.function.Consumer;
import javax.sql.DataSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Lo que solo podría hacer quien entra a la base por fuera del sistema. */
public final class AuditData {

    private AuditData() {}

    /** Cambia la base saltándose los disparadores. */
    public static void tamper(DataSource dataSource, Consumer<JdbcClient> change) {
        JdbcTemplate db = new JdbcTemplate(dataSource);
        new TransactionTemplate(new DataSourceTransactionManager(dataSource)).executeWithoutResult(status -> {
            db.execute("set local session_replication_role = replica");
            change.accept(JdbcClient.create(db));
        });
    }

    public static void clear(DataSource dataSource) {
        tamper(dataSource, db -> {
            db.sql("delete from audit.audit_entry").update();
            db.sql("update audit.audit_head set seq = 0, hash = repeat('0', 64), seal = null")
                    .update();
        });
    }
}
