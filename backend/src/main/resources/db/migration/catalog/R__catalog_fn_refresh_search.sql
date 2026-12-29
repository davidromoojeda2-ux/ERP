-- Rehace el texto de búsqueda de las variantes de estos productos (research R15). La llama quien cambia el nombre, la
-- marca, la categoría, los valores o los códigos.
CREATE OR REPLACE FUNCTION catalog.fn_refresh_search(product_ids uuid[]) RETURNS void
    LANGUAGE sql
AS $$
    UPDATE catalog.variant
    SET search_text = catalog.fn_search_key(concat_ws(' ', product.name, brand.name, category.name, parent.name,
        (SELECT string_agg(attribute_value.name, ' ' ORDER BY attribute_value.name)
         FROM catalog.variant_value
         JOIN catalog.attribute_value ON attribute_value.id = variant_value.value_id
         WHERE variant_value.variant_id = variant.id),
        variant.sku, variant.barcode))
    FROM catalog.product
    JOIN catalog.brand ON brand.id = product.brand_id
    JOIN catalog.category ON category.id = product.category_id
    LEFT JOIN catalog.category AS parent ON parent.id = category.parent_id
    WHERE product.id = variant.product_id AND product.id = ANY (product_ids)
$$;
