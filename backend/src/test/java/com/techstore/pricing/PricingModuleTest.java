package com.techstore.pricing;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.pricing.api.ListCode;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.modulith.test.ApplicationModuleTest;

/** El módulo arranca solo, sin catalog, y con una fila por cada lista (FR-010). */
@ApplicationModuleTest
@Import(ContainersTestConfig.class)
class PricingModuleTest {

    @Autowired
    JdbcClient db;

    @Test
    void FR_010_everyListIsReady() {
        assertThat(db.sql("select code from pricing.price_list")
                        .query(String.class)
                        .list())
                .containsExactlyInAnyOrderElementsOf(
                        Stream.of(ListCode.values()).map(Enum::name).toList());
    }
}
