-- Lo que otros módulos leen de una variante (data-model.md, «Vistas publicadas»). Nunca lleva costos.
-- Las columnas nuevas van al final: Flyway la reemplaza en cada cambio y PostgreSQL no deja mover las demás.
CREATE OR REPLACE VIEW catalog.pub_variant_ref AS
SELECT variant.id                                                AS variant_id,
       product.id                                                AS product_id,
       variant.sku,
       variant.barcode,
       concat_ws(' ', product.name, nullif(variant.label, ''))   AS name,
       brand.id                                                  AS brand_id,
       brand.name                                                AS brand_name,
       category.id                                               AS category_id,
       category.name                                             AS category_name,
       category.parent_id                                        AS parent_category_id,
       product.tracking_mode,
       variant.active AND product.status = 'ACTIVO' AND product.deleted_at IS NULL AS active,
       variant.search_text
FROM catalog.variant
JOIN catalog.product ON product.id = variant.product_id
JOIN catalog.brand ON brand.id = product.brand_id
JOIN catalog.category ON category.id = product.category_id;
