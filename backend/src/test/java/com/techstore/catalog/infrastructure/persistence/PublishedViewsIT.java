package com.techstore.catalog.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.catalog.ProductData;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

/** Lo que otros módulos leen de catalog y pricing (data-model.md, «Vistas publicadas»). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
@Transactional
class PublishedViewsIT {

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @BeforeEach
    void load() {
        ProductData.clear(dataSource);
        ProductData.load(dataSource);
    }

    @Test
    void aVariantIsNamedWithItsProduct() {
        assertThat(variant(ProductData.IPHONE_15_128_NEGRO))
                .containsEntry("product_id", ProductData.IPHONE_15)
                .containsEntry("sku", "IP15-128-NG")
                .containsEntry("barcode", "2001000079193")
                .containsEntry("name", "iPhone 15 128 GB negro")
                .containsEntry("brand_name", "Apple")
                .containsEntry("category_name", "Celulares")
                .containsEntry("parent_category_id", null)
                .containsEntry("tracking_mode", "DUAL_IMEI")
                .containsEntry("active", true);
        assertThat(variant(ProductData.id("3113")))
                .as("con una sola variante")
                .containsEntry("name", "Cargador Samsung 25 W USB-C");
    }

    @Test
    void aVariantIsActiveOnlyIfItsProductIsToo() {
        assertThat(variant(ProductData.id("3109"))).containsEntry("active", false);
        assertThat(variant(ProductData.id("3125"))).as("eliminado").containsEntry("active", false);

        db.sql("update catalog.variant set active = false where id = ?")
                .param(ProductData.IPHONE_15_128_NEGRO)
                .update();

        assertThat(variant(ProductData.IPHONE_15_128_NEGRO)).containsEntry("active", false);
    }

    @ParameterizedTest
    @ValueSource(strings = {"iphone", "apple", "celulares", "azul", "128 gb", "ip15-128-az", "2001000158386"})
    void RFCAT_E1_searchCoversNameBrandCategoryValuesAndCodes(String word) {
        assertThat(variant(ProductData.id("3102")).get("search_text").toString())
                .contains(word);
    }

    @Test
    void RFCAT_E1_andTheCategoryItIsIn() {
        assertThat(variant(ProductData.id("3113")).get("search_text").toString())
                .contains("cargadores y cables", "accesorios");
    }

    @Test
    void searchIsRefreshedOnlyForTheGivenProducts() {
        db.sql("update catalog.brand set name = 'Manzana' where name = 'Apple'").update();
        db.sql("select catalog.fn_refresh_search(array[?]::uuid[])")
                .param(ProductData.IPHONE_15)
                .query()
                .listOfRows();

        assertThat(variant(ProductData.IPHONE_15_128_NEGRO).get("search_text").toString())
                .contains("manzana")
                .doesNotContain("apple");
        assertThat(variant(ProductData.id("3110")).get("search_text").toString())
                .contains("apple");
    }

    @Test
    void aPriceComesWithTheCurrencyAndTaxOfItsList() {
        assertThat(db.sql("""
                        select concat_ws(' ', list_code, amount, currency, tax_included, revision)
                        from pricing.pub_variant_price where variant_id = ?
                        """)
                        .param(ProductData.IPHONE_15_128_NEGRO)
                        .query(String.class)
                        .list())
                .containsExactlyInAnyOrder(
                        "PUBLICO 3599.00 PEN t 1", "MAYORISTA 760.00 USD f 1", "WEB 3599.00 PEN t 1");
    }

    @Test
    void FR_028_theHistoryHasPricesAndAlsoListsAndRates() {
        db.sql("""
                        insert into pricing.price_change_set
                            (id, kind, request_hash, detail, changed_count, reason, actor_name)
                        values ('01940000-0000-7000-8000-000000004001', 'PRICES', repeat('0', 64), null, 1, 'Oferta',
                                'Elena Paredes'),
                               ('01940000-0000-7000-8000-000000004002', 'EXCHANGE_RATE', null,
                                '{"day": "2027-02-22", "changes": []}', 1, null, 'Elena Paredes')
                        """).update();
        db.sql("""
                        insert into pricing.price_change
                            (change_set_id, variant_id, list_code, before, after, currency, tax_included)
                        values ('01940000-0000-7000-8000-000000004001', ?, 'PUBLICO', 3699, 3599, 'PEN', true)
                        """).param(ProductData.IPHONE_15_128_NEGRO).update();

        assertThat(db.sql("""
                        select concat_ws(' ', kind, variant_id, list_code, before, after, currency, detail, reason, actor_name)
                        from pricing.pub_price_change
                        """).query(String.class).list())
                .containsExactlyInAnyOrder(
                        "PRICES 01940000-0000-7000-8000-000000003101 PUBLICO 3699.00 3599.00 PEN Oferta Elena Paredes",
                        "EXCHANGE_RATE {\"day\": \"2027-02-22\", \"changes\": []} Elena Paredes");
    }

    private Map<String, Object> variant(UUID id) {
        return db.sql("select * from catalog.pub_variant_ref where variant_id = ?")
                .param(id)
                .query()
                .singleRow();
    }
}
