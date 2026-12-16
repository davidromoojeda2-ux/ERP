# Simulacro: falla una actualización de Keycloak

| | |
|---|---|
| **Estado** | **Tarea futura. No ejecutar todavía** |
| Cuándo | Cuando staging tenga respaldos automáticos y siempre antes de la salida a producción (Sprint 14) |
| Dónde | Solo en staging, con cuentas ficticias. Nunca en producción |
| Duración | Media jornada; el límite de recuperación es de 4 horas |
| Requisitos | RNF-07 (respaldo y restauración), ADR-015 |
| Responsable | Por definir |

## Qué queremos comprobar

1. Podemos recuperar el ingreso en menos de 4 horas (RTO).
2. Perdemos como máximo 15 minutos de cambios (RPO).
3. Recuperar Keycloak no daña los datos del ERP.
4. Otra persona puede hacerlo solo con esta guía.

## El caso

Lunes, 8:40. Anoche se actualizó Keycloak. Las tiendas abren a las 9:00 y nadie puede entrar: la web muestra «No se puede entrar ahora». La versión nueva ya cambió su base de datos, así que volver a la versión anterior no alcanza: hay que restaurar el respaldo.

Ana, que ya había entrado, sigue trabajando. Luis no puede entrar.

## Antes de empezar

Si falta uno de estos puntos, el simulacro no se hace.

- [ ] Staging funciona y tiene la página de ingreso propia (T081 de `specs/005-h1-esqueleto-andante/tasks.md`).
- [ ] Hay respaldos automáticos de PostgreSQL fuera del servidor, y el último terminó bien.
- [ ] Está escrita y revisada la guía de restauración con los comandos reales. Los pasos 5 y 6 dependen de ella.
- [ ] Una persona aprobó la fecha y se avisó en `#techstore-avisos`.
- [ ] Están anotadas la versión actual de Keycloak y la versión a la que se volverá.
- [ ] Nadie más usa staging durante el simulacro.

| Papel | Qué hace | Persona |
|---|---|---|
| Coordina | Da la salida, mide los tiempos y decide si se detiene | |
| Recupera | Sigue esta guía, sin ayuda de quien la escribió | |
| Comprueba | Prueba el ingreso como Ana y como Luis | |

## Preparación

1. Ana entra en la web y deja su sesión abierta.
2. Crea la cuenta ficticia `prueba-antes` y anota la hora.
3. Espera a que esa hora quede cubierta por el respaldo.
4. Anota la **hora de corte**: es el momento al que se restaurará.
5. Crea la cuenta ficticia `prueba-despues`. Debe perderse al restaurar: así se ve qué se pierde de verdad.
6. En el ERP, haz un cambio ficticio y anótalo. **No** debe perderse.

## Provocar la falla

Coordina quien dirige el simulacro. Sube la versión de Keycloak en staging, espera a que actualice su base y detén el servicio. Desde ese momento corre el reloj.

## Recuperación

| # | Paso | Cómo se sabe que salió bien | Hora |
|---|---|---|---|
| 1 | Avisar en `#techstore-avisos`: qué pasa, desde cuándo y quién lo atiende | El aviso llegó | |
| 2 | Confirmar el alcance | Luis ve «No se puede entrar ahora» y Ana sigue trabajando | |
| 3 | Revisar los registros de Keycloak | La causa está anotada, sin contraseñas ni datos personales | |
| 4 | Dejar Keycloak detenido y guardar una copia de su base tal como quedó | La copia existe y no está vacía | |
| 5 | Restaurar el respaldo, a la hora de corte, en un PostgreSQL **aparte** | La copia aparte tiene `prueba-antes` y no tiene `prueba-despues` | |
| 6 | Pasar **solo** la base `keycloak` desde la copia aparte | La base `techstore` no se tocó | |
| 7 | Iniciar Keycloak con la versión **anterior** | Responde como disponible y sin errores | |
| 8 | Hacer las comprobaciones de abajo | Todas pasan | |
| 9 | Avisar que el ingreso volvió | Aviso enviado con la duración total | |

> **Cuidado con el paso 5.** Keycloak y el ERP comparten el mismo PostgreSQL, y una restauración a un momento dado devuelve el servidor completo. Hacerla encima del que está en uso borraría también las ventas y el stock posteriores a esa hora.

## Comprobaciones

- [ ] Luis entra y ve su sucursal.
- [ ] Aparece la página de ingreso de TechStore, no la original de Keycloak.
- [ ] Una contraseña equivocada muestra el aviso de siempre.
- [ ] `pedro`, desactivado, sigue sin poder entrar.
- [ ] `prueba-antes` existe y `prueba-despues` no.
- [ ] El cambio hecho en el ERP sigue ahí.
- [ ] Se revisaron las altas, bajas y cambios de contraseña posteriores a la hora de corte. Una cuenta **desactivada** después de esa hora vuelve a estar activa: hay que desactivarla otra vez.

## Cuándo detenerse

- Se toca, o está por tocarse, algo que no es de staging.
- La base `techstore` cambia sin que esté previsto.
- Pasan 4 horas. El simulacro no se aprueba, pero igual se registra.

## Al terminar

1. Borra las cuentas de prueba, la copia aparte y la copia del paso 4.
2. Completa el resultado.
3. Corrige esta guía donde haya hecho falta improvisar.
4. Abre una tarea por cada problema encontrado.

## Resultado

| Dato | Meta | Obtenido |
|---|---|---|
| Fecha y participantes | | |
| Versión probada y versión anterior | | |
| Tiempo sin ingreso | 4 horas o menos | |
| Cambios perdidos | 15 minutos o menos | |
| Datos del ERP afectados | Ninguno | |
| Pasos en los que hubo que improvisar | Ninguno | |
| ¿Aprobado? | Sí | |
