CREATE TABLE sales.sale_line (product_id uuid REFERENCES catalog.product (id));
