package com.techstore;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.mongodb.MongoDBContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Una sola base y un solo MongoDB para toda la corrida: cada prueba limpia lo suyo. */
@TestConfiguration(proxyBeanMethods = false)
public class ContainersTestConfig {

    private static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18.7-alpine");
    private static final MongoDBContainer MONGO = new MongoDBContainer("mongo:8.0.38");

    @Bean(destroyMethod = "")
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        return POSTGRES;
    }

    @Bean(destroyMethod = "")
    @ServiceConnection
    MongoDBContainer mongoContainer() {
        return MONGO;
    }
}
