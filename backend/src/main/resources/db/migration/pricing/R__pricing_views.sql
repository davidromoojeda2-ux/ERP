-- Lo que catalog lee de los precios y de su historial (data-model.md, «Vistas publicadas»).
-- Las columnas nuevas van al final: Flyway las reemplaza en cada cambio y PostgreSQL no deja mover las demás.
CREATE OR REPLACE VIEW pricing.pub_variant_price AS
SELECT price.variant_id, price.list_code, price.amount, price_list.currency, price_list.tax_included, price.revision
FROM pricing.price
JOIN pricing.price_list ON price_list.code = price.list_code;

-- Los cambios de una lista o del tipo de cambio van sin variante y con su detalle
CREATE OR REPLACE VIEW pricing.pub_price_change AS
SELECT price_change_set.id AS change_set_id,
       price_change_set.kind,
       price_change.variant_id,
       price_change.list_code,
       price_change.before,
       price_change.after,
       price_change.currency,
       price_change_set.detail,
       price_change_set.reason,
       price_change_set.actor_id,
       price_change_set.actor_name,
       price_change_set.at
FROM pricing.price_change_set
LEFT JOIN pricing.price_change ON price_change.change_set_id = price_change_set.id;
