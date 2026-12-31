package com.techstore.identity.application;

import static org.awaitility.Awaitility.await;

import com.techstore.audit.AuditData;
import com.techstore.identity.AccessData;
import com.techstore.identity.H1Data;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;
import javax.sql.DataSource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Base de datos de las pruebas de equipos: personas, historial y dos solicitudes a la vez. */
public record DeviceData(DataSource dataSource, JdbcClient db) {

    /** Hace de Omar: administra equipos solo en Miraflores (CU-08-E10). */
    public static final UUID OMAR_SUB = H1Data.id("214");

    public DeviceData(DataSource dataSource) {
        this(dataSource, JdbcClient.create(dataSource));
    }

    public void load() {
        AuditData.clear(dataSource);
        CatalogData.load(dataSource);
        AccessData.connectPhone(dataSource, OMAR_SUB);
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, unnest(array['device:view', 'device:create', 'device:approve'])
                from identity.profile where code = 'SUPERVISOR'
                """).update();
    }

    public void clear() {
        db.sql("delete from platform.event_publication").update();
        AuditData.clear(dataSource);
        CatalogData.clear(dataSource);
    }

    /** El historial en orden, cuando ya llegó todo lo esperado. */
    public List<String> history(int size) {
        await().atMost(Duration.ofSeconds(10)).until(() -> entries().size() >= size);
        return entries();
    }

    private List<String> entries() {
        return db.sql("""
                        select concat_ws('|', actor_name, channel, client, action, entity_type, entity_label, outcome)
                        from audit.audit_entry order by at, seq
                        """).query(String.class).list();
    }

    /** Todo lo que quedó guardado en la base sobre equipos, como texto. */
    public String everythingSaved() {
        return String.join("\n", db.sql("""
                        select to_jsonb(c)::text from identity.device_code c
                        union all select to_jsonb(d)::text from identity.device d
                        union all select to_jsonb(a)::text from identity.device_code_attempt a
                        union all select to_jsonb(e)::text from audit.audit_entry e
                        union all select to_jsonb(p)::text from platform.event_publication p
                        """).query(String.class).list());
    }

    /**
     * Las dos llegan mientras otra transacción tiene la fila, así que ninguna alcanza a guardar antes que la otra.
     *
     * @param lock lo que hace esa transacción antes de soltarla
     */
    public List<HttpResponse<String>> together(String lock, List<Callable<HttpResponse<String>>> requests)
            throws Exception {
        List<CompletableFuture<HttpResponse<String>>> sent = new TransactionTemplate(
                        new DataSourceTransactionManager(dataSource))
                .execute(status -> {
                    JdbcClient mine = JdbcClient.create(dataSource);
                    new JdbcTemplate(dataSource).execute(lock);
                    int me = mine.sql("select pg_backend_pid()")
                            .query(Integer.class)
                            .single();
                    List<CompletableFuture<HttpResponse<String>>> all =
                            requests.stream().map(DeviceData::send).toList();
                    await().atMost(Duration.ofSeconds(10)).until(() -> waiting(me) == requests.size());
                    return all;
                });
        return Stream.of(sent.toArray(CompletableFuture<?>[]::new))
                .map(DeviceData::<HttpResponse<String>>result)
                .toList();
    }

    @SuppressWarnings("unchecked")
    private static <T> T result(CompletableFuture<?> response) {
        try {
            return (T) response.get(10, TimeUnit.SECONDS);
        } catch (Exception failed) {
            throw new IllegalStateException(failed);
        }
    }

    private static CompletableFuture<HttpResponse<String>> send(Callable<HttpResponse<String>> request) {
        CompletableFuture<HttpResponse<String>> response = new CompletableFuture<>();
        Thread.startVirtualThread(() -> {
            try {
                response.complete(request.call());
            } catch (Exception failed) {
                response.completeExceptionally(failed);
            }
        });
        return response;
    }

    /** Conexiones que esperan a esta, o a otra que la espera. */
    private int waiting(int pid) {
        return CompletableFuture.supplyAsync(() -> JdbcClient.create(dataSource)
                        .sql("""
                        with recursive queue(pid) as (
                            values (cast(? as int))
                            union select a.pid from pg_stat_activity a join queue q
                                  on q.pid = any(pg_blocking_pids(a.pid)))
                        select count(*) - 1 from queue
                        """)
                        .param(pid)
                        .query(Integer.class)
                        .single())
                .join();
    }
}
