package com.techstore.catalog;

import java.util.UUID;
import javax.sql.DataSource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

/** Productos, precios y garantías de los escenarios de RF-CAT ({@code seed/rf-cat.sql}). */
public final class ProductData {

    public static final UUID IPHONE_15 = id("3001");
    public static final UUID IPHONE_15_128_NEGRO = id("3101");

    /** El único eliminado. */
    public static final UUID GALAXY_A35 = id("3021");

    private ProductData() {}

    public static UUID id(String end) {
        return UUID.fromString("01940000-0000-7000-8000-00000000" + end);
    }

    /** Deja solo lo que traen las migraciones: categorías, atributos y las tres listas. */
    public static void clear(DataSource dataSource) {
        JdbcClient db = JdbcClient.create(dataSource);
        db.sql("""
                truncate catalog.product, catalog.variant, catalog.variant_value, catalog.product_photo, catalog.brand,
                    catalog.warranty_policy, catalog.change_log, catalog.product_import, catalog.product_import_row,
                    pricing.price, pricing.exchange_rate, pricing.price_change_set, pricing.price_change
                """).update();
        db.sql("update pricing.price_list set revision = 0").update();
    }

    public static void load(DataSource dataSource) {
        ResourceDatabasePopulator script = new ResourceDatabasePopulator(new ClassPathResource("seed/rf-cat.sql"));
        script.setSqlScriptEncoding("UTF-8");
        script.execute(dataSource);
    }
}
