---
name: nuevo-caso-uso
description: Implementa un caso de uso del backend TechStore con TDD - puerto de entrada, comando, servicio de aplicación, reglas de dominio, permiso, auditoría, evento y pruebas unitarias y de integración con Testcontainers. Úsala para cualquier historia de backend que agregue o cambie comportamiento (por ejemplo /nuevo-caso-uso sales ConfirmSale).
argument-hint: <modulo> <NombreCasoUso>
---

# /nuevo-caso-uso

Argumentos: `<modulo> <NombreCasoUso>` (`$ARGUMENTS`).

## Antes de codificar
1. Carga la skill `dominio-techstore`. Identifica RF, CU y RN de la historia y los criterios Gherkin del issue.
2. Si el caso de uso expone o cambia API, el contrato en `contracts/openapi/` debe existir y estar aprobado (skill `endpoint`). No inventes campos.
3. Decide: permiso requerido, límites por perfil, filtro de sucursal, evento a publicar, entradas de auditoría.

## Orden (TDD)
1. **Dominio:** prueba unitaria pura (JUnit 5 + AssertJ) por cada regla y caso borde de los criterios; luego el código mínimo en `domain/`. Nombra la prueba con la regla: `rechaza_venta_sin_verificacion_del_vendedor_RN20`.
2. **Puerto de entrada** `application/port/in/<Nombre>UseCase` con un `record <Nombre>Command` validado (Jakarta Validation).
3. **Servicio** `application/service/<Nombre>Service`:
   - `@Transactional`; `@PreAuthorize("hasPermission(#cmd.branchId(), 'Branch', '<permiso>')")`.
   - Reglas de límite dentro del caso de uso (p. ej. `DiscountPolicy.check(ctx, discount)`).
   - Publica eventos con `ApplicationEventPublisher` dentro de la transacción (outbox de Modulith).
   - Registra auditoría para acciones sensibles.
   - Idempotencia: si el comando trae `idempotencyKey`, devuelve el resultado anterior en vez de repetir.
   - De Spring solo lo anterior y `@Service`; nada de JPA ni HTTP (`docs/02` §2.2). Un listener o job va en `infrastructure/event/` o `infrastructure/scheduling/` y solo llama al puerto de entrada.
4. **Puerto de salida y adaptador JPA** en `infrastructure/persistence/` con su migración Flyway si cambia el esquema, incluidos los índices de sus consultas (ADR-009).
5. **Prueba de integración** con Testcontainers (PostgreSQL real), cubriendo el camino feliz, el error de permiso, la idempotencia y un comando inválido (`422` con errores por campo).
6. **Prueba de módulo** (`@ApplicationModuleTest` + `Scenario`) cuando el caso de uso publica o escucha eventos.

## Errores
- Errores de negocio como excepciones de dominio con código estable; el adaptador web las convierte a `ProblemDetail` (RFC 9457) con `type`, `title`, `status`, `code` (p. ej. `SELLER_VERIFICATION_REQUIRED`, `REQUIRES_SUPERVISOR`, `UNIT_NOT_AVAILABLE`).
- Nunca devuelvas trazas, SQL ni datos de otra sucursal en el mensaje.
- Validación en dos capas (RNF-29, `docs/02` §11.2): el servidor no confía en el cliente. Forma del dato en el adaptador (Bean Validation), invariantes y RN en el dominio, permiso y sucursal en la aplicación, restricciones en la base (`CHECK`, `UNIQUE`) para las RN críticas. Una operación sincronizada pasa por las mismas validaciones.

## Criterios de terminado
- Todos los escenarios Gherkin tienen una prueba que pasa.
- `./gradlew test` y la verificación de módulos en verde; cobertura de dominio ≥ 80 %.
- Permiso, filtro de sucursal y auditoría presentes (o justificado por qué no aplican).
- PR con RF/CU/RN, qué se probó y qué quedó fuera.
