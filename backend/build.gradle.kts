import com.github.spotbugs.snom.Effort
import com.github.spotbugs.snom.SpotBugsTask
import javax.xml.parsers.DocumentBuilderFactory
import org.openapitools.generator.gradle.plugin.tasks.GenerateTask
import org.w3c.dom.Element

plugins {
    java
    jacoco
    checkstyle
    id("org.springframework.boot") version "4.2.0"
    id("com.diffplug.spotless") version "8.12.0"
    id("com.github.spotbugs") version "6.5.15"
    id("org.openapi.generator") version "7.28.0"
}

group = "com.techstore"
version = "0.1.0"

java { toolchain { languageVersion = JavaLanguageVersion.of(25) } }

repositories { mavenCentral() }

val cpd: Configuration by configurations.creating

dependencies {
    implementation(platform(org.springframework.boot.gradle.plugin.SpringBootPlugin.BOM_COORDINATES))
    implementation(platform("org.springframework.modulith:spring-modulith-bom:2.2.0"))
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-security")
    implementation("org.springframework.boot:spring-boot-starter-security-oauth2-client")
    implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.springframework.boot:spring-boot-starter-data-mongodb")
    implementation("org.mongodb:mongodb-spring-session:4.0.0")
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.flywaydb:flyway-database-postgresql")
    implementation("org.springframework.modulith:spring-modulith-starter-core")
    // Entrega asegurada de eventos y trabajos en una sola réplica (specs/007, R9)
    implementation("org.springframework.modulith:spring-modulith-starter-jdbc")
    implementation("net.javacrumbs.shedlock:shedlock-spring:7.12.0")
    implementation("net.javacrumbs.shedlock:shedlock-provider-jdbc-template:7.12.0")
    runtimeOnly("org.postgresql:postgresql")

    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation("org.springframework.boot:spring-boot-testcontainers")
    testImplementation("org.springframework.modulith:spring-modulith-starter-test")
    testImplementation("org.springframework.modulith:spring-modulith-events-core")
    testImplementation("org.testcontainers:testcontainers-postgresql")
    testImplementation("org.testcontainers:testcontainers-mongodb")
    testImplementation("com.tngtech.archunit:archunit-junit5:1.5.1")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")

    cpd("net.sourceforge.pmd:pmd-cli:7.30.0")
    cpd("net.sourceforge.pmd:pmd-java:7.30.0")
}

// ---------- Interfaces desde el contrato ----------
// Van fuera de com.techstore para que Spring Modulith no las tome por un módulo

val contratos = layout.projectDirectory.dir("../contracts/openapi")
val generado = layout.buildDirectory.dir("generated/contract")

val generarContratos = listOf("admin", "mobile").map { canal ->
    tasks.register<GenerateTask>("generate${canal.replaceFirstChar(Char::uppercase)}Api") {
        generatorName = "spring"
        inputSpec = contratos.file("$canal-api.yaml")
        outputDir = generado.map { it.dir(canal) }
        apiPackage = "contract.$canal.api"
        modelPackage = "contract.$canal.model"
        // El cierre de sesión (Session) lo atiende la cadena de seguridad (ADR-004)
        globalProperties = mapOf(
            "apis" to if (canal == "admin") "Me,Authorization,Profiles,Users,Delegations,History" else "Me",
            "models" to "",
            "supportingFiles" to "false",
        )
        configOptions = mapOf(
            "interfaceOnly" to "true",
            "skipDefaultInterface" to "true",
            "useTags" to "true",
            "useSpringBoot4" to "true",
            "useJackson3" to "true",
            "openApiNullable" to "false",
            "documentationProvider" to "none",
            "annotationLibrary" to "none",
            "hideGenerationTimestamp" to "true",
        )
    }
}
sourceSets.main {
    java { generarContratos.forEach { t -> srcDir(t.flatMap { it.outputDir.dir("src/main/java") }) } }
}

// ---------- Compilar, probar y arrancar ----------

tasks.withType<JavaCompile>().configureEach {
    options.encoding = "UTF-8"
    options.compilerArgs.add("-parameters")
}

tasks.test {
    useJUnitPlatform()
    // CrossSchemaArchTest lee el código fuente y las migraciones
    inputs.dir("src/main").withPathSensitivity(PathSensitivity.RELATIVE)
    // Las pruebas de contrato comparan las respuestas y los eventos con los del contrato
    inputs.dir("../contracts/examples").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.dir("../contracts/events").withPathSensitivity(PathSensitivity.RELATIVE)
    finalizedBy(tasks.jacocoTestReport)
}

tasks.bootRun { systemProperty("spring.profiles.active", System.getProperty("spring.profiles.active") ?: "local") }

// ---------- Puertas de calidad (RNF-24, docs/02 §11.1) ----------

spotless {
    java {
        target("src/*/java/**/*.java")
        palantirJavaFormat("2.103.0")
        removeUnusedImports()
    }
}

checkstyle {
    toolVersion = "14.5.0"
    maxWarnings = 0
}
tasks.withType<Checkstyle>().configureEach { exclude { it.file.startsWith(generado.get().asFile) } }

spotbugs {
    toolVersion = "4.10.5"
    effort = Effort.MAX
    onlyAnalyze = listOf("com.techstore.-")
}
tasks.withType<SpotBugsTask>().configureEach { reports.create("html") { required = true } }
tasks.spotbugsTest { enabled = false }

jacoco { toolVersion = "0.8.16" }
tasks.jacocoTestCoverageVerification {
    dependsOn(tasks.test)
    classDirectories.setFrom(sourceSets.main.get().output.classesDirs.map {
        fileTree(it) { include("com/techstore/shared/**", "com/techstore/*/domain/**", "com/techstore/*/application/**") }
    })
    violationRules { rule { limit { minimum = "0.80".toBigDecimal() } } }
}

val cpdReporte = tasks.register<JavaExec>("cpdReport") {
    val salida = layout.buildDirectory.file("reports/cpd/cpd.xml")
    inputs.dir("src/main/java").withPathSensitivity(PathSensitivity.RELATIVE)
    outputs.file(salida)
    classpath = cpd
    mainClass = "net.sourceforge.pmd.cli.PmdCli"
    args("cpd", "--language", "java", "--minimum-tokens", "100", "--format", "xml", "--dir", "src/main/java",
        "--report-file", salida.get().asFile.path, "--no-fail-on-violation")
}
val cpdVerificacion = tasks.register("cpdVerification") {
    description = "Falla si más del 3 % del código está duplicado"
    val reporte = files(cpdReporte)
    inputs.files(reporte)
    doLast {
        val raiz = DocumentBuilderFactory.newInstance().apply { isNamespaceAware = true }.newDocumentBuilder().parse(reporte.singleFile).documentElement
        fun Element.todos(nombre: String) = getElementsByTagNameNS("*", nombre).let { n -> (0 until n.length).map { n.item(it) as Element } }
        val archivos = raiz.todos("file")
        val total = archivos.filter { it.hasAttribute("totalNumberOfTokens") }.sumOf { it.getAttribute("totalNumberOfTokens").toInt() }
        // Un tramo repetido en varias duplicaciones cuenta una sola vez
        val repetidos = archivos.filter { it.hasAttribute("begintoken") }
            .flatMap { f -> (f.getAttribute("begintoken").toInt()..f.getAttribute("endtoken").toInt()) }.toSet().size
        check(total > 0) { "CPD no leyó ningún archivo" }
        val porcentaje = 100.0 * repetidos / total
        logger.lifecycle("Duplicación: %.1f %%".format(porcentaje))
        check(porcentaje <= 3.0) { "Duplicación de %.1f %%, el máximo es 3 %%. Detalle: ${reporte.singleFile}".format(porcentaje) }
    }
}

tasks.check { dependsOn(tasks.jacocoTestCoverageVerification, cpdVerificacion) }
