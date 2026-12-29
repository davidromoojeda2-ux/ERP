package com.techstore.catalog.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.techstore.ContainersTestConfig;
import com.techstore.catalog.ProductData;
import javax.sql.DataSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;

/** Tablas, datos iniciales y restricciones de specs/004, data-model.md. Cada prueba deshace lo suyo. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
@Transactional
class CatalogSchemaIT {

    private static final String PHONE = "01940000-0000-7000-8000-000000003001";

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    @BeforeEach
    void load() {
        ProductData.clear(dataSource);
        ProductData.load(dataSource);
    }

    @ParameterizedTest
    @CsvSource({
        "'  AUDÍFONOS   Ñandú ', audifonos nandu",
        "'Pingüino\u00a0Çelik', pinguino celik",
        "'Cafe\u0301', cafe",
        "'IP15-128-NG', ip15-128-ng",
        "'', ''",
    })
    void FR_001_searchIgnoresAccentsCaseAndSpaces(String text, String key) {
        assertThat(db.sql("select catalog.fn_search_key(?)")
                        .param(text)
                        .query(String.class)
                        .single())
                .isEqualTo(key);
    }

    @ParameterizedTest
    @CsvSource(
            delimiter = '|',
            value = {
                "variant_sku_key         | update catalog.variant set sku = 'ip15-128-ng' where sku = 'LOG-M185'",
                "variant_sku_key         | update catalog.variant set sku = 'sm-a356-128' where sku = 'LOG-M185'",
                "variant_barcode_key     | update catalog.variant set barcode = '2001000079193' where sku = 'LOG-M185'",
                "variant_combination_key | update catalog.variant set combination_key = '' where label like '128 GB%'",
                "brand_name_key          | update catalog.brand set name = ' SAMSUNG ' where name = 'Apple'",
                "category_name_key       | update catalog.category set name = 'celulares' where name = 'Audio'",
                "category_name_key       | update catalog.category set name = 'AUDIFONOS' where name = 'Parlantes'",
                "attribute_name_key      | update catalog.attribute set name = 'conexion' where name = 'Color'",
                "attribute_value_name_key| update catalog.attribute_value set name = 'NEGRO' where name = 'Azul'",
                "warranty_policy_target_key | update catalog.warranty_policy set target_id = '01940000-0000-7000-8000-000000002202' where scope = 'BRAND'",
            })
    void FR_007_namesAndCodesAreUniqueIgnoringCase(String constraint, String change) {
        assertThatExceptionOfType(DataIntegrityViolationException.class)
                .isThrownBy(() -> db.sql(change).update())
                .withMessageContaining("\"" + constraint + "\"");
    }

    @Test
    void theSameNameIsAllowedInAnotherCategory() {
        assertThat(db.sql("update catalog.category set name = 'Audio' where name = 'Parlantes'")
                        .update())
                .isEqualTo(1);
    }

    @ParameterizedTest
    @CsvSource(
            delimiter = '|',
            quoteCharacter = '`',
            value = {
                "price_amount_check | update pricing.price set amount = 0",
                "exchange_rate_rate_check | insert into pricing.exchange_rate (day, rate, updated_by_name) values ('2027-02-23', 0.999, 'Elena')",
                "exchange_rate_rate_check | insert into pricing.exchange_rate (day, rate, updated_by_name) values ('2027-02-23', 37.42, 'Elena')",
                "price_list_code_check | insert into pricing.price_list (code, currency, tax_included, updated_by_name) values ('REMATE', 'PEN', true, 'Elena')",
                "price_change_set_detail_check | insert into pricing.price_change_set (id, kind, changed_count, actor_name) values (uuidv7(), 'LIST', 1, 'Elena')",
                "price_change_set_detail_check | insert into pricing.price_change_set (id, kind, detail, changed_count, actor_name) values (uuidv7(), 'LIST', '{\"changes\": []}', 1, 'Elena')",
                "price_change_set_detail_check | insert into pricing.price_change_set (id, kind, detail, changed_count, actor_name) values (uuidv7(), 'EXCHANGE_RATE', '{\"listCode\": \"WEB\", \"changes\": []}', 1, 'Elena')",
                "product_deleted_check | update catalog.product set status = 'ACTIVO' where deleted_at is not null",
                "product_deleted_check | update catalog.product set used_at = now() where deleted_at is not null",
                "product_deleted_check | update catalog.product set deleted_at = now(), deleted_by_name = 'Elena' where status = 'ACTIVO'",
                "product_deleted_by_check | update catalog.product set deleted_by_name = null where deleted_at is not null",
                "product_name_check | update catalog.product set name = '  '",
                "category_parent_check | update catalog.category set parent_id = id",
                "variant_sku_check | update catalog.variant set sku = 'IP15 128' where sku = 'LOG-M185'",
                "variant_barcode_check | update catalog.variant set barcode = '200100007919' where sku = 'LOG-M185'",
                "warranty_policy_store_months_check | update catalog.warranty_policy set store_months = 25",
                "warranty_policy_manufacturer_months_check | update catalog.warranty_policy set manufacturer_months = 61",
                "warranty_policy_expiring_threshold_days_check | update catalog.warranty_policy set expiring_threshold_days = 0",
                "category_attribute_position_check | insert into catalog.category_attribute (category_id, attribute_id, position) select c.id, a.id, 4 from catalog.category c, catalog.attribute a where c.name = 'Celulares' and a.name = 'Potencia'",
                "variant_value_value_fkey | update catalog.variant_value set value_id = (select id from catalog.attribute_value where name = '30 W')",
            })
    void theDatabaseRejectsWhatTheRulesForbid(String rule, String change) {
        assertThatExceptionOfType(DataIntegrityViolationException.class)
                .isThrownBy(() -> db.sql(change).update())
                .withMessageContaining(rule);
    }

    @Test
    void FR_023_photosCanSwapPlaces() {
        addPhoto(1, "image/webp", 1000);
        addPhoto(2, "image/png", 5_242_880);

        assertThat(db.sql("update catalog.product_photo set position = 3 - position")
                        .update())
                .isEqualTo(2);
    }

    @ParameterizedTest
    @CsvSource({
        "product_photo_position_check, 9, image/png, 1000",
        "product_photo_content_type_check, 1, image/gif, 1000",
        "product_photo_size_bytes_check, 1, image/png, 5242881",
        "product_photo_linked_check, , image/png, 1000",
    })
    void FR_023_photosOutOfTheRulesAreRejected(String rule, Integer position, String type, int size) {
        assertThatExceptionOfType(DataIntegrityViolationException.class)
                .isThrownBy(() -> addPhoto(position, type, size))
                .withMessageContaining(rule);
    }

    @Test
    void FR_002_theStoreStartsWithElevenCategories() {
        assertThat(db.sql("""
                        select concat_ws(' | ', coalesce(parent.name || ' > ', '') || c.name, c.default_tracking_mode,
                               c.icon_key, (select string_agg(a.name, ', ' order by ca.position)
                                            from catalog.category_attribute ca
                                            join catalog.attribute a on a.id = ca.attribute_id
                                            where ca.category_id = c.id))
                        from catalog.category c left join catalog.category parent on parent.id = c.parent_id
                        """).query(String.class).list())
                .containsExactlyInAnyOrder(
                        "Celulares | DUAL_IMEI | PHONE | Almacenamiento, Color, Memoria",
                        "Computadoras | SERIAL | LAPTOP | Memoria, Pantalla",
                        "Computadoras > Laptops | SERIAL | LAPTOP | Memoria, Almacenamiento, Pantalla",
                        "Computadoras > Monitores | SERIAL | MONITOR | Pantalla",
                        "Accesorios | NONE | ACCESSORY | Color",
                        "Accesorios > Cargadores y cables | NONE | CHARGER | Potencia",
                        "Accesorios > Fundas y micas | NONE | CASE | Para qué equipo, Color",
                        "Accesorios > Mouse y teclados | NONE | MOUSE | Conexión, Color",
                        "Audio | SERIAL | HEADPHONES | Conexión, Color",
                        "Audio > Audífonos | SERIAL | HEADPHONES | Conexión, Color",
                        "Audio > Parlantes | SERIAL | SPEAKER | Color");
    }

    @Test
    void FR_003_andSevenAttributesWithTheirValues() {
        assertThat(db.sql("""
                        select a.name || ': ' || string_agg(v.name, ', ' order by v.position)
                        from catalog.attribute a join catalog.attribute_value v on v.attribute_id = a.id
                        group by a.id
                        """).query(String.class).list())
                .containsExactlyInAnyOrder(
                        "Almacenamiento: 128 GB, 256 GB, 512 GB",
                        "Color: Negro, Azul, Rosado, Verde",
                        "Memoria: 8 GB, 12 GB, 16 GB",
                        "Pantalla: 13\", 15\", 24\"",
                        "Potencia: 25 W, 30 W, 33 W",
                        "Para qué equipo: iPhone 15, Galaxy S21",
                        "Conexión: Cable, Bluetooth");
    }

    @Test
    void FR_010_andThreeListsWithTheirCurrencyAndTax() {
        assertThat(db.sql(
                                "select concat_ws(' ', code, currency, tax_included, updated_by_name) from pricing.price_list")
                        .query(String.class)
                        .list())
                .containsExactlyInAnyOrder("PUBLICO PEN t Sistema", "MAYORISTA USD f Sistema", "WEB PEN t Sistema");
    }

    private void addPhoto(Integer position, String type, int size) {
        db.sql("""
                        insert into catalog.product_photo
                            (id, product_id, position, object_key, content_type, size_bytes, uploaded_by_name)
                        values (uuidv7(), ?::uuid, ?, gen_random_uuid()::text, ?, ?, 'Elena Paredes')
                        """).params(PHONE, position, type, size).update();
    }
}
