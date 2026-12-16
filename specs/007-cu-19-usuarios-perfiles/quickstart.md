# Quickstart: validar usuarios, perfiles y permisos

Guía para comprobar que CU-19 funciona. Contratos en [contracts/](contracts/), datos en [data-model.md](data-model.md), decisiones en [research.md](research.md).

## Requisitos previos
- Docker encendido, JDK 25 y las herramientas de [tests/README.md](../../tests/README.md).
- `TECHSTORE_KEYCLOAK_ADMIN_SECRET` (cliente de servicio) y `TECHSTORE_AUDIT_KEY` (clave del registro). En local las genera `infra/compose/entorno.ps1`; en staging y producción van en los secretos del servidor.
- Personas ficticias de la especificación: Elena y Beatriz (Administrador), Raúl, Ana, Jorge, Hugo, Patricia, Silvia, Marco y Rocío, en Centro, Miraflores y San Isidro.
- Una app de códigos en un celular, para el recorrido manual.

## Pruebas automáticas
```powershell
cd backend; .\gradlew.bat test --tests "*CU19*"
```
```powershell
cd backend; .\gradlew.bat test
```
```powershell
cd web; pnpm lint; pnpm test
```
```powershell
python -m pytest tests/e2e -k cu19
```
Resultado esperado: cada escenario `CU-19-E1` a `CU-19-E56` tiene al menos una prueba con su ID y todas pasan. También quedan en verde la verificación de módulos, la de permisos declarados y las pruebas de H1.

## Primera Administradora
```powershell
java -jar techstore.jar --techstore.admin=crear --techstore.admin.username=eparedes --techstore.admin.name="Elena Paredes"
```
Muestra una vez la contraseña temporal y termina. Repetirlo con una Administradora activa no crea otra y lo dice.

## Recorrido manual en staging

| Paso | Escenarios | Resultado esperado |
|---|---|---|
| Elena entra por primera vez con su contraseña temporal | E19, E20, E33 | Crea la suya, conecta su celular y recién entonces ve el menú |
| Elena entra otra vez y usa un código ya usado | E34 | «Código incorrecto. Espera el siguiente.» |
| Elena crea a Rocío como Cajera en San Isidro y repite con «RSalinas» | E18, E21 | Contraseña visible una vez; «ese usuario ya existe» |
| Rocío entra, sin módulos para su perfil todavía, y abre a mano la dirección de Perfiles | E1, E3 | Menú con Inicio; «Sin acceso» |
| Elena quita a Rocío su único perfil; Rocío vuelve a la pestaña | E4, E24 | «Aún no tienes perfil» en menos de un minuto |
| Elena le da a Jorge un perfil con Usuarios mientras él está dentro | E23, E35 | El resumen avisa el código; Usuarios aparece solo cuando Jorge vuelve a entrar y conecta su celular |
| Elena crea «Jefe de tienda» desde Supervisor, lo cambia, descarta, lo cambia y guarda sin motivo y con motivo | E9 a E16 | Nada se guarda al descartar ni sin motivo; el resumen nombra a Hugo y Patricia |
| Elena y Beatriz guardan el mismo perfil | E31 | Elena ve quién y a qué hora, y carga esa versión |
| Elena intenta quitarse el perfil, darse de baja y quitar acciones al Administrador | E27 a E29 | Rechazado con su razón |
| Marco falla cinco veces; una cuenta que no existe, también | E38, E39 | El mismo «Espera 15 minutos»; Elena lo desbloquea y entra |
| Jorge entra en dos navegadores; Elena cierra sus sesiones, le da contraseña, lo da de baja y lo reactiva | E40 a E43 | En menos de un minuto los dos piden entrar; la baja no entra; al volver, contraseña nueva |
| Ana pierde su celular; Elena lo quita | E36 | Sesiones cerradas; conecta el nuevo |
| Raúl, con Usuarios, intenta dar contraseña a Silvia y a Marco | E44 | Con Silvia no; con Marco sí |
| Elena designa a Ana en Miraflores; Ana prueba lo permitido y lo prohibido; Elena la retira | E45 a E51 | Cada rechazo dice por qué; sus perfiles siguen |
| Elena compara dos perfiles, usa «Ver como» con cambios sin guardar y abre los historiales | E52 a E55 | Solo diferencias; sin datos reales; antes, ahora, persona y motivo |

Lo que necesita módulos que aún no existen (E2, E5 a E7, E12, E13, E30, E37, E46 a E48) se comprueba en las pruebas automáticas con módulos de ejemplo, y se repite a mano cuando llegue cada módulo.

## Comprobaciones de seguridad
- Cada operación del contrato, llamada sin sesión, sin permiso y desde otra sucursal: 401 o 403, sin cambios y con el intento registrado (E32, E50, SC-003, SC-004).
- Cambiar con `psql` una fila de `audit.audit_entry` es rechazado; desactivando el disparador, la revisión nocturna lo detecta (E56).
- Buscar la contraseña temporal en registros del servidor, eventos e historial: no aparece.
- 50 cambios seguidos de perfil, asignación, baja y sesiones rigen en menos de 60 s (SC-002).
