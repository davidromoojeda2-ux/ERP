package com.techstore.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/**
 * Los permisos y módulos se leen de {@code identity.v_permission}, que deja fuera lo no contratado. Una consulta a la
 * tabla lo mostraría (RF-LIC-03, specs/008 research R1).
 *
 * <p>Lo asignado a perfiles y personas incluye lo no contratado, así que quien lo lea debe unirlo a una vista. La lista
 * es corta a propósito: antes de agregar una clase, comprueba que lo haga.
 */
class PermissionViewArchTest {

    private static final Pattern TABLE = Pattern.compile("\\bidentity\\.(permission|app_module)\\b");

    private static final Pattern ASSIGNED =
            Pattern.compile("\\bidentity\\.(profile_permission|profile_limit|profile_delegation)\\b");

    @Test
    void onlyReviewedClassesReadWhatIsAssigned() throws IOException {
        assertThat(readers(ASSIGNED, Path.of("src/main/java")))
                .containsExactlyInAnyOrder(
                        "JdbcPermissionCatalogStore.java",
                        "JdbcProfileAssignments.java",
                        "JdbcProfileListing.java",
                        "JdbcProfileStore.java",
                        "JdbcUserAccountStore.java");
        assertThat(ASSIGNED.matcher("from identity.v_profile_limit").find()).isFalse();
    }

    @Test
    void onlyTheCatalogSyncReadsTheTables() throws IOException {
        assertThat(readers(TABLE, Path.of("src/main/java"))).containsExactly("JdbcPermissionCatalogStore.java");
    }

    @Test
    void recognizesTheTablesAndNotTheViewNorOtherNames() {
        assertThat(TABLE.matcher("from identity.permission p").find()).isTrue();
        assertThat(TABLE.matcher("join identity.app_module").find()).isTrue();
        assertThat(TABLE.matcher("from identity.v_permission").find()).isFalse();
        assertThat(TABLE.matcher("import com.techstore.identity.api.Permission;")
                        .find())
                .isFalse();
    }

    private static List<String> readers(Pattern table, Path root) throws IOException {
        try (Stream<Path> files = Files.walk(root)) {
            return files.filter(file -> file.toString().endsWith(".java"))
                    .filter(file -> table.matcher(read(file)).find())
                    .map(file -> file.getFileName().toString())
                    .toList();
        }
    }

    private static String read(Path file) {
        try {
            return Files.readString(file);
        } catch (IOException failure) {
            throw new java.io.UncheckedIOException(failure);
        }
    }
}
