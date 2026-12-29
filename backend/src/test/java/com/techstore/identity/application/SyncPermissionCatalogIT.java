package com.techstore.identity.application;

import static com.techstore.identity.application.CatalogData.withSamples;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

import com.techstore.ContainersTestConfig;
import com.techstore.fixtures.SampleModules;
import com.techstore.identity.AccessData;
import com.techstore.identity.api.AppModuleDefinition;
import com.techstore.identity.api.IdentityPermissions;
import com.techstore.identity.api.IncompatiblePair;
import com.techstore.identity.api.PermissionDefinition;
import com.techstore.identity.api.events.ProfileChanged;
import com.techstore.identity.application.port.out.PermissionCatalogStore;
import com.techstore.identity.infrastructure.persistence.CatalogStoreData;
import com.techstore.shared.event.Actor;
import com.techstore.shared.event.FieldChange;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.function.UnaryOperator;
import java.util.stream.IntStream;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Llegada y retiro de módulos al publicar una versión (FR-006, FR-009, research R4). */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(ContainersTestConfig.class)
class SyncPermissionCatalogIT {

    @Autowired
    List<AppModuleDefinition> published;

    @Autowired
    PermissionCatalogStore store;

    @Autowired
    TransactionTemplate transaction;

    @Autowired
    DataSource dataSource;

    @Autowired
    JdbcClient db;

    private final List<ProfileChanged> events = Collections.synchronizedList(new ArrayList<>());

    @BeforeEach
    void load() {
        AccessData.clear(dataSource);
        AccessData.load(dataSource);
    }

    @AfterEach
    void clear() {
        CatalogData.clear(dataSource);
    }

    @Test
    void FR_009_onlyWhatIsBuiltIsPublished() {
        assertThat(published).containsExactlyInAnyOrderElementsOf(IdentityPermissions.modules());
        assertThat(db.sql("select code from identity.app_module where retired_at is null order by menu_order")
                        .query(String.class)
                        .list())
                .containsExactly("users", "profiles", "devices");
        assertThat(permissionsOf("Administrador"))
                .containsExactlyInAnyOrder(
                        "user:view",
                        "user:create",
                        "user:edit",
                        "user:deactivate",
                        "user:revoke_sessions",
                        "profile:view",
                        "profile:create",
                        "profile:edit",
                        "profile:deactivate",
                        "profile:assign",
                        "profile:delegate",
                        "device:view",
                        "device:create",
                        "device:approve",
                        "device:revoke");
        assertThat(db.sql("select bool_and(sensitive) from identity.permission")
                        .query(Boolean.class)
                        .single())
                .as("FR-024")
                .isTrue();
        assertThat(db.sql("select code from identity.permission where administrator_only")
                        .query(String.class)
                        .list())
                .containsExactly("profile:delegate");
    }

    /** Los cuatro son delicados y de inicio solo los tiene el Administrador (specs/009, FR-031). */
    @Test
    void CU08_FR_031_devicesAreAdministeredOnlyByWhoTheAdministratorChooses() {
        assertThat(db.sql("""
                        select concat_ws('|', app_module.name, menu_group, menu_order, package_code, permission.code,
                            action, label, sensitive, administrator_only)
                        from identity.permission join identity.app_module on app_module.code = module_code
                        where app_module.code = 'devices' and permission.retired_at is null order by position
                        """).query(String.class).list())
                .containsExactly(
                        "Dispositivos|Administración|160|BASIC|device:view|VIEW|Ver|t|f",
                        "Dispositivos|Administración|160|BASIC|device:create|CREATE|Crear|t|f",
                        "Dispositivos|Administración|160|BASIC|device:approve|APPROVE|Aprobar|t|f",
                        "Dispositivos|Administración|160|BASIC|device:revoke|OWN|Quitar equipos|t|f");
        assertThat(db.sql("""
                        select distinct profile.name from identity.profile_permission
                        join identity.profile on profile.id = profile_id where permission_code like 'device:%'
                        """).query(String.class).list()).containsExactly("Administrador");
    }

    /** Lo tiene el equipo que probó su clave, no una persona: en un perfil no serviría (specs/009, research R4). */
    @Test
    void CU08_R4_enrollingADeviceIsNotOfferedInAnyProfile() {
        assertThat(IdentityPermissions.DEVICE_ENROLL).isEqualTo("device:enroll");
        assertThat(published)
                .flatExtracting(AppModuleDefinition::permissions)
                .extracting(PermissionDefinition::code)
                .doesNotContain(IdentityPermissions.DEVICE_ENROLL);
        assertThat(db.sql("select count(*) from identity.permission where code = 'device:enroll'")
                        .query(Integer.class)
                        .single())
                .isZero();
    }

    @Test
    void FR_009_aNewModuleReachesTheInitialProfilesAndNotThoseOfTheStore() {
        long version = version("Cajero");

        sync(withSamples());

        assertThat(permissionsOf("Cajero"))
                .contains("sale:create", "customer:view")
                .doesNotContain("sale:void");
        assertThat(permissionsOf("Jefe de tienda")).isEmpty();
        assertThat(version("Cajero")).isEqualTo(version + 1);
        assertThat(eventOf("Cajero").kind()).isEqualTo(ProfileChanged.Kind.CATALOG);
        assertThat(eventOf("Cajero").actor()).isEqualTo(Actor.system());
        assertThat(eventOf("Cajero").changes()).contains(new FieldChange("Ventas: Crear", null, "Sí"));
        assertThat(events).extracting(ProfileChanged::profileName).doesNotContain("Jefe de tienda", "Técnico");
    }

    @Test
    void repeatingItChangesNothing() {
        sync(withSamples());
        long version = version("Cajero");
        events.clear();

        sync(withSamples());

        assertThat(events).isEmpty();
        assertThat(version("Cajero")).isEqualTo(version);
    }

    @Test
    void aRetiredModuleLeavesEveryProfileAndComesBackAsTheStoreLeftIt() {
        sync(withSamples());
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, 'sale:view' from identity.profile where name = 'Jefe de tienda'
                """).update();
        db.sql("""
                delete from identity.profile_permission using identity.profile
                where profile.id = profile_id and name = 'Supervisor' and permission_code = 'sale:void'
                """).update();
        events.clear();

        sync(IdentityPermissions.modules());

        assertThat(permissionsOf("Jefe de tienda")).isEmpty();
        assertThat(permissionsOf("Cajero")).isEmpty();
        assertThat(eventOf("Jefe de tienda").changes()).containsExactly(new FieldChange("Ventas: Ver", "Sí", null));
        assertThat(db.sql("select retired_at is not null from identity.app_module where code = 'sales'")
                        .query(Boolean.class)
                        .single())
                .isTrue();

        events.clear();
        sync(withSamples());
        assertThat(permissionsOf("Cajero")).contains("sale:create");
        assertThat(permissionsOf("Jefe de tienda")).containsExactly("sale:view");
        assertThat(permissionsOf("Supervisor"))
                .as("la tienda se lo había quitado")
                .contains("sale:view")
                .doesNotContain("sale:void");
        assertThat(eventOf("Jefe de tienda").changes()).containsExactly(new FieldChange("Ventas: Ver", null, "Sí"));
    }

    @Test
    void aNewActionDoesNotReturnAModuleThatTheStoreRemoved() {
        List<AppModuleDefinition> smallSales = new ArrayList<>(IdentityPermissions.modules());
        AppModuleDefinition sales = SampleModules.SALES;
        smallSales.add(new AppModuleDefinition(
                sales.code(),
                sales.name(),
                sales.packageCode(),
                null,
                sales.menuOrder(),
                List.of(sales.view()),
                Set.of(),
                List.of()));
        sync(smallSales);
        db.sql("""
                delete from identity.profile_permission using identity.profile
                where profile.id = profile_id and name = 'Cajero'
                """).update();

        sync(withSamples());

        assertThat(permissionsOf("Cajero")).noneMatch(code -> code.startsWith("sale:"));
        assertThat(permissionsOf("Supervisor")).contains("sale:void");
    }

    @Test
    void RN_28_whatBecomesOnlyOfTheAdministratorLeavesTheOtherProfiles() {
        sync(withSamples());
        events.clear();

        sync(withSales(permission -> permission.code().equals("sale:void")
                ? new PermissionDefinition("sale:void", permission.action(), "Anular", true, true, Set.of())
                : permission));

        assertThat(permissionsOf("Supervisor")).contains("sale:view").doesNotContain("sale:void");
        assertThat(eventOf("Supervisor").changes()).containsExactly(new FieldChange("Ventas: Anular", "Sí", null));
        assertThat(events).extracting(ProfileChanged::profileName).containsExactly("Supervisor");
    }

    @Test
    void RN_24_noActionRemainsWithoutItsPermissionToSee() {
        sync(withSamples());
        db.sql("""
                insert into identity.profile_permission (profile_id, permission_code)
                select id, unnest(array['sale:view', 'sale:create'])
                from identity.profile where name = 'Jefe de tienda'
                """).update();
        events.clear();

        sync(withSales(permission -> permission.code().equals("sale:view")
                ? new PermissionDefinition(
                        "pos:view", permission.action(), "Ver", false, false, permission.initialProfiles())
                : permission));

        assertThat(permissionsOf("Jefe de tienda")).isEmpty();
        assertThat(eventOf("Jefe de tienda").changes())
                .containsExactlyInAnyOrder(
                        new FieldChange("Ventas: Ver", "Sí", null), new FieldChange("Ventas: Crear", "Sí", null));
        assertThat(permissionsOf("Cajero")).contains("pos:view", "sale:create").doesNotContain("sale:view");
    }

    /** Un servidor que arranca mientras alguien guarda un perfil: los dos esperan el mismo turno. */
    @Test
    void R6_itSharesTheTurnWithEveryOtherAccessChange() {
        new TransactionTemplate(new DataSourceTransactionManager(dataSource)).executeWithoutResult(status -> {
            CatalogStoreData.of(dataSource).lock();
            Boolean free = CompletableFuture.supplyAsync(() -> JdbcClient.create(dataSource)
                            .sql("select pg_try_advisory_xact_lock(190001)")
                            .query(Boolean.class)
                            .single())
                    .join();
            assertThat(free).isFalse();
        });
    }

    @Test
    void twoServersStartingAtOnceDoItOnlyOnce() {
        CompletableFuture<?>[] servers = IntStream.range(0, 2)
                .mapToObj(i -> CompletableFuture.runAsync(() -> sync(withSamples())))
                .toArray(CompletableFuture[]::new);
        CompletableFuture.allOf(servers).join();

        assertThat(events)
                .extracting(ProfileChanged::profileName)
                .contains("Cajero")
                .doesNotHaveDuplicates();
    }

    @Test
    void rejectsModulesThatContradictEachOther() {
        AppModuleDefinition sales = SampleModules.SALES;
        AppModuleDefinition lonelyPair = new AppModuleDefinition(
                "other",
                "Otro",
                sales.packageCode(),
                null,
                1,
                SampleModules.CUSTOMERS.permissions(),
                Set.of(),
                List.of(new IncompatiblePair("customer:view", "no:existe", "Crear y aprobar")));

        assertThatIllegalStateException()
                .isThrownBy(() -> useCase(List.of(sales, sales)).execute());
        assertThatIllegalStateException()
                .isThrownBy(() -> useCase(List.of(lonelyPair)).execute());
    }

    /** Los módulos de muestra, con otra versión de Ventas. */
    private static List<AppModuleDefinition> withSales(UnaryOperator<PermissionDefinition> change) {
        AppModuleDefinition sales = SampleModules.SALES;
        AppModuleDefinition changed = new AppModuleDefinition(
                sales.code(),
                sales.name(),
                sales.packageCode(),
                sales.menuGroup(),
                sales.menuOrder(),
                sales.permissions().stream().map(change).toList(),
                sales.limits(),
                sales.incompatiblePairs());
        List<AppModuleDefinition> all = new ArrayList<>(withSamples());
        all.replaceAll(module -> module.equals(sales) ? changed : module);
        return all;
    }

    private SyncPermissionCatalog useCase(List<AppModuleDefinition> modules) {
        return new SyncPermissionCatalog(modules, code -> true, store, event -> events.add((ProfileChanged) event));
    }

    private void sync(List<AppModuleDefinition> modules) {
        transaction.executeWithoutResult(status -> useCase(modules).execute());
    }

    private ProfileChanged eventOf(String profile) {
        return events.stream()
                .filter(event -> event.profileName().equals(profile))
                .findFirst()
                .orElseThrow();
    }

    private List<String> permissionsOf(String profile) {
        return db.sql("""
                        select permission.code from identity.profile_permission
                        join identity.profile on profile.id = profile_id
                        join identity.permission on permission.code = permission_code and retired_at is null
                        where name = ?
                        """).param(profile).query(String.class).list();
    }

    private long version(String profile) {
        return db.sql("select version from identity.profile where name = ?")
                .param(profile)
                .query(Long.class)
                .single();
    }
}
