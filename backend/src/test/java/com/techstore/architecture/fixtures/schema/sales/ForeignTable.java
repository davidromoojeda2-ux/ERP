package com.techstore.architecture.fixtures.schema.sales;

@jakarta.persistence.Table(schema = "inventory", name = "stock")
public class ForeignTable {
    static final String NATIVE = "select * from inventory.stock s join sales.sale x on x.id = s.id";
    static final String WRITE = """
            insert into
              inventory.movement values (1)
            """;
    static final String PUBLISHED = "select * from inventory.pub_available";
}
