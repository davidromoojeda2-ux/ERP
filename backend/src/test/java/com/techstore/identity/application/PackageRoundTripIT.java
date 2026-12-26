package com.techstore.identity.application;

import static org.assertj.core.api.Assertions.assertThat;

import com.techstore.ContainersTestConfig;
import com.techstore.fixtures.SampleModules;
import com.techstore.identity.AccessData;
import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.PackageCode;
import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.application.port.in.system.ModuleAvailabilityChanged;
import java.util.ArrayList;
import java.util.List;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Quitar y devolver un paquete no pierde nada ni lo nombra (specs/008, historia 3). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class PackageRoundTripIT {

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    private final List<Object> events = new ArrayList<>();

    @BeforeEach
    void load() {
        CatalogData.load(dataSource);
    }

    @AfterEach
    void clear() {
        db.sql("update identity.profile set updated_by = null where code is not null")
                .update();
        CatalogData.clear(dataSource);
    }

    @Test
    void RFLIC01_E11_whatEachProfileHadComesBackTheSame() {
        List<String> before = everythingAssigned();
        List<String> effective = effectiveAccess();
        assertThat(effective).anyMatch(access -> access.contains("purchase:"));

        contract(PackageCode.BASIC);

        assertThat(everythingAssigned()).isEqualTo(before);
        assertThat(effectiveAccess()).isNotEmpty().noneMatch(access -> access.contains("purchase:"));

        contract(PackageCode.BASIC, PackageCode.PURCHASING, PackageCode.FINANCE_PAYROLL);

        assertThat(everythingAssigned()).isEqualTo(before);
        assertThat(effectiveAccess()).isEqualTo(effective);
        assertThat(events)
                .as("ningún perfil cambió y el aviso interno no dice qué módulo es")
                .hasSize(2)
                .allMatch(ModuleAvailabilityChanged.class::isInstance);
    }

    @Test
    void RFLIC01_E12_aChangeMadeMeanwhileIsKept() {
        contract(PackageCode.BASIC);
        db.sql("""
                delete from identity.profile_permission using identity.profile
                where profile.id = profile_id and code = 'COMPRADOR' and permission_code = 'product:export'
                """).update();

        contract(PackageCode.BASIC, PackageCode.PURCHASING);

        assertThat(effectiveAccess())
                .anyMatch(access -> access.endsWith("purchase:approve"))
                .noneMatch(access -> access.startsWith("jramos") && access.endsWith("product:export"));
    }

    @Test
    void restartingWithTheSamePackagesTellsNothing() {
        contract(PackageCode.BASIC);
        events.clear();

        contract(PackageCode.BASIC);

        assertThat(events).isEmpty();
    }

    /** Una versión nueva trae un módulo que el cliente no contrató: el historial de sus perfiles no lo nombra. */
    @Test
    void RFLIC01_E16_aNewModuleThatIsNotContractedArrivesInSilence() {
        CatalogData.clear(dataSource);
        AccessData.load(dataSource);

        contract(PackageCode.BASIC);

        assertThat(events)
                .isNotEmpty()
                .allSatisfy(event -> assertThat(((ProfileChanged) event).changes())
                        .noneMatch(change -> change.toString().matches(".*(Compras|Finanzas|Personal).*")));

        contract(PackageCode.BASIC, PackageCode.PURCHASING);
        assertThat(effectiveAccess())
                .as("al contratarlo, cada perfil inicial ya tiene lo suyo")
                .anyMatch(access -> access.startsWith("jramos") && access.endsWith("purchase:approve"));
    }

    /** Si no, el perfil diría que alguien lo cambió hoy, sin nada que lo explique. */
    @Test
    void RFLIC01_E16_aProfileThatOnlyReceivedWhatIsNotContractedDoesNotLookChanged() {
        CatalogData.clear(dataSource);
        AccessData.load(dataSource);
        db.sql("update identity.profile set updated_by = gen_random_uuid() where code in ('CONTADOR', 'COMPRADOR')")
                .update();
        String contador = lastChange("CONTADOR");
        String comprador = lastChange("COMPRADOR");

        contract(PackageCode.BASIC);

        assertThat(lastChange("CONTADOR")).as("solo recibió Finanzas").isEqualTo(contador);
        assertThat(lastChange("COMPRADOR")).as("también recibió Catálogo").isNotEqualTo(comprador);
    }

    /** En el mismo arranque se quita el paquete y la versión nueva ya no trae una de sus acciones. */
    @Test
    void RFLIC01_E16_whatIsRetiredTogetherWithItsPackageIsNotNamed() {
        AppModuleDefinition purchasing = SampleModules.PURCHASING;
        AppModuleDefinition smaller = new AppModuleDefinition(
                purchasing.code(),
                purchasing.name(),
                purchasing.packageCode(),
                purchasing.menuGroup(),
                purchasing.menuOrder(),
                purchasing.permissions().stream()
                        .filter(permission -> !permission.code().equals("purchase:approve"))
                        .toList(),
                purchasing.limits(),
                List.of());
        List<AppModuleDefinition> modules = CatalogData.withSamples().stream()
                .map(module -> module.equals(purchasing) ? smaller : module)
                .toList();

        CatalogData.sync(dataSource, modules, code -> code == PackageCode.BASIC, events::add);

        assertThat(events).hasSize(1).allMatch(ModuleAvailabilityChanged.class::isInstance);
    }

    private void contract(PackageCode... packages) {
        CatalogData.contract(dataSource, events::add, packages);
    }

    private String lastChange(String profile) {
        return db.sql("select concat_ws(' ', version, updated_at, updated_by) from identity.profile where code = ?")
                .param(profile)
                .query(String.class)
                .single();
    }

    private List<String> everythingAssigned() {
        return db.sql("""
                        select profile.name || ' ' || version || ' ' || permission_code
                        from identity.profile_permission join identity.profile on profile.id = profile_id
                        union all
                        select profile.name || ' ' || limit_type || ' ' || value
                        from identity.profile_limit join identity.profile on profile.id = profile_id
                        order by 1
                        """).query(String.class).list();
    }

    private List<String> effectiveAccess() {
        return db.sql("""
                        select username || ' ' || branch_id || ' ' || permission_code
                        from identity.v_user_access join identity.app_user on app_user.id = user_id order by 1
                        """).query(String.class).list();
    }
}
