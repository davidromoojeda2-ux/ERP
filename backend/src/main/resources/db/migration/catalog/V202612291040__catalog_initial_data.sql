-- Con lo que empieza la tienda: 7 atributos y 11 categorías (research R5). Se cambian desde la pantalla.
INSERT INTO catalog.attribute (id, name)
SELECT uuidv7(), name
FROM unnest(ARRAY ['Almacenamiento', 'Color', 'Memoria', 'Pantalla', 'Potencia', 'Para qué equipo', 'Conexión']) AS name;

INSERT INTO catalog.attribute_value (id, attribute_id, name, position)
SELECT uuidv7(), attribute.id, value.name, value.position
FROM (VALUES
    ('Almacenamiento', ARRAY ['128 GB', '256 GB', '512 GB']),
    ('Color', ARRAY ['Negro', 'Azul', 'Rosado', 'Verde']),
    ('Memoria', ARRAY ['8 GB', '12 GB', '16 GB']),
    ('Pantalla', ARRAY ['13"', '15"', '24"']),
    ('Potencia', ARRAY ['25 W', '30 W', '33 W']),
    ('Para qué equipo', ARRAY ['iPhone 15', 'Galaxy S21']),
    ('Conexión', ARRAY ['Cable', 'Bluetooth'])
) AS item (attribute, names)
JOIN catalog.attribute ON attribute.name = item.attribute
CROSS JOIN LATERAL unnest(item.names) WITH ORDINALITY AS value (name, position);

INSERT INTO catalog.category (id, name, default_tracking_mode, icon_key, updated_by_name)
VALUES
    (uuidv7(), 'Celulares', 'DUAL_IMEI', 'PHONE', 'Sistema'),
    (uuidv7(), 'Computadoras', 'SERIAL', 'LAPTOP', 'Sistema'),
    (uuidv7(), 'Accesorios', 'NONE', 'ACCESSORY', 'Sistema'),
    (uuidv7(), 'Audio', 'SERIAL', 'HEADPHONES', 'Sistema');

INSERT INTO catalog.category (id, parent_id, name, default_tracking_mode, icon_key, updated_by_name)
SELECT uuidv7(), parent.id, item.name, item.tracking_mode, item.icon_key, 'Sistema'
FROM (VALUES
    ('Computadoras', 'Laptops', 'SERIAL', 'LAPTOP'),
    ('Computadoras', 'Monitores', 'SERIAL', 'MONITOR'),
    ('Accesorios', 'Cargadores y cables', 'NONE', 'CHARGER'),
    ('Accesorios', 'Fundas y micas', 'NONE', 'CASE'),
    ('Accesorios', 'Mouse y teclados', 'NONE', 'MOUSE'),
    ('Audio', 'Audífonos', 'SERIAL', 'HEADPHONES'),
    ('Audio', 'Parlantes', 'SERIAL', 'SPEAKER')
) AS item (parent, name, tracking_mode, icon_key)
JOIN catalog.category AS parent ON parent.name = item.parent;

INSERT INTO catalog.category_attribute (category_id, attribute_id, position)
SELECT category.id, attribute.id, chosen.position
FROM (VALUES
    ('Celulares', ARRAY ['Almacenamiento', 'Color', 'Memoria']),
    ('Computadoras', ARRAY ['Memoria', 'Pantalla']),
    ('Laptops', ARRAY ['Memoria', 'Almacenamiento', 'Pantalla']),
    ('Monitores', ARRAY ['Pantalla']),
    ('Accesorios', ARRAY ['Color']),
    ('Cargadores y cables', ARRAY ['Potencia']),
    ('Fundas y micas', ARRAY ['Para qué equipo', 'Color']),
    ('Mouse y teclados', ARRAY ['Conexión', 'Color']),
    ('Audio', ARRAY ['Conexión', 'Color']),
    ('Audífonos', ARRAY ['Conexión', 'Color']),
    ('Parlantes', ARRAY ['Color'])
) AS item (category, names)
JOIN catalog.category ON category.name = item.category
CROSS JOIN LATERAL unnest(item.names) WITH ORDINALITY AS chosen (name, position)
JOIN catalog.attribute ON attribute.name = chosen.name;
