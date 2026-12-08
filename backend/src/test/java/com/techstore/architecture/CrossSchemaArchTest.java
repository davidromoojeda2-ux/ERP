package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.domain.JavaClasses;
import jakarta.persistence.Table;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/**
 * Cada módulo solo toca las tablas de su esquema (ADR-009). Lee también el texto del código y de las migraciones,
 * porque el SQL nativo no se ve en las clases. Las vistas y funciones que un módulo publica para otros empiezan con
 * {@code pub_}.
 */
class CrossSchemaArchTest {

    private static final Path MAIN = Path.of("src/main");
    private static final Pattern SQL_TABLE = Pattern.compile(
            "\\b(?:from|join|into|update|references|table|call|on)\\s+(?:if\\s+(?:not\\s+)?exists\\s+|only\\s+)?\"?([a-z_]+)\"?\\.\"?([a-z_]\\w*)",
            Pattern.CASE_INSENSITIVE);
    /** Solo se revisan los textos entre comillas del código Java. */
    private static final Pattern JAVA_TEXT =
            Pattern.compile("\"\"\".*?\"\"\"|\"(?:\\\\.|[^\"\\\\\\n])*\"", Pattern.DOTALL);

    @Test
    void modulesOnlyTouchTheirOwnSchema() throws IOException {
        assertThat(mappingViolations(ArchitectureClasses.production(), ArchitectureClasses.ROOT))
                .isEmpty();
        assertThat(sqlViolations(MAIN.resolve("java/com/techstore"))).isEmpty();
        assertThat(sqlViolations(MAIN.resolve("resources/db/migration"))).isEmpty();
    }

    @Test
    void detectsForeignTables() throws IOException {
        assertThat(mappingViolations(ArchitectureClasses.fixture("schema"), ArchitectureClasses.fixtureRoot("schema")))
                .containsExactlyInAnyOrder("ForeignTable: inventory", "NoSchemaTable: ");
        assertThat(sqlViolations(Path.of("src/test/java/com/techstore/architecture/fixtures/schema")))
                .containsExactlyInAnyOrder(
                        "sales usa inventory.stock", "sales usa inventory.movement", "sales usa catalog.product");
    }

    private static TreeSet<String> mappingViolations(JavaClasses classes, String root) {
        TreeSet<String> found = new TreeSet<>();
        classes.forEach(type -> type.tryGetAnnotationOfType(Table.class).ifPresent(table -> {
            String module = CodeLocation.of(type, root).orElseThrow().module();
            if (!table.schema().equals(module)) {
                found.add(type.getSimpleName() + ": " + table.schema());
            }
        }));
        return found;
    }

    /** {@code folder} tiene una subcarpeta por módulo. */
    private static TreeSet<String> sqlViolations(Path folder) throws IOException {
        TreeSet<String> found = new TreeSet<>();
        if (!Files.isDirectory(folder)) {
            return found;
        }
        List<Path> files;
        try (Stream<Path> paths = Files.walk(folder)) {
            files = paths.filter(path -> path.toString().matches(".*\\.(java|sql)"))
                    .toList();
        }
        for (Path file : files) {
            String module = folder.relativize(file).getName(0).toString();
            String content = Files.readString(file);
            if (file.toString().endsWith(".java")) {
                content = String.join(
                        "\n",
                        JAVA_TEXT.matcher(content).results().map(r -> r.group()).toList());
            }
            Matcher table = SQL_TABLE.matcher(content);
            while (table.find()) {
                String schema = table.group(1).toLowerCase();
                // "join s.lines" es un alias de JPQL, no un esquema
                boolean isSchema = schema.equals("public") || ModuleOrderTest.isModule(schema);
                if (isSchema && !schema.equals(module) && !table.group(2).startsWith("pub_")) {
                    found.add(module + " usa " + schema + "." + table.group(2));
                }
            }
        }
        return found;
    }
}
