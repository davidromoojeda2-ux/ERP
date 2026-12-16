# ADR-014 Perfiles configurables con permisos por módulo y acción en `identity`; Keycloak solo autentica

| Campo | Valor |
|---|---|
| Estado | Aceptada |
| Fecha | 2026-12-03 |
| Requisitos | RF-SEC-02..05, RF-SEC-15..20, CU-19, RN-23..28, RNF-22 |

## Contexto
El negocio pide que el Administrador decida, desde una pantalla del ERP, qué módulos ve cada perfil y qué acciones puede hacer en cada uno (ver, crear, editar, eliminar, anular, aprobar, exportar, imprimir y acciones propias), sin desplegar y con auditoría. El diseño anterior dejaba los roles en Keycloak y los permisos en `identity`, con roles fijos. Restricciones:
- Los permisos se validan en la capa de aplicación, por sucursal y con límites por monto (RF-SEC-04, RF-SEC-05).
- La app debe aplicar la misma autorización sin conexión hasta 72 h, y el servidor revalida lo sincronizado.
- El equipo es pequeño; no conviene mantener dos fuentes de verdad de la autorización.

Si no se decide, cada pantalla y cada caso de uso inventa su propia verificación y los roles fijos obligan a desplegar para cada cambio de permisos.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Roles fijos en Keycloak (realm/client roles) | Estándar, viajan en el token | Cambiar permisos exige tocar Keycloak; los límites por monto y por sucursal no encajan; el token crece; sin matriz de módulos × acciones para el negocio | Pantalla de Keycloak poco usable para el Administrador; desalineación con `identity` |
| Keycloak Authorization Services (políticas UMA) | Motor de políticas completo, centralizado | Complejidad alta; latencia extra o caché propia; difícil de reproducir sin conexión en la app; curva de aprendizaje | Riesgo de que el POS en contingencia no pueda aplicar las mismas reglas |
| **Perfiles y permisos en `identity`; Keycloak solo autentica** | Una sola fuente de verdad; pantalla propia (CU-19) con matriz, límites, versión y auditoría; se replica a la app por la sincronización ya prevista; catálogo de permisos declarado en el código y verificable en pruebas | Hay que construir la pantalla, la caché y la invalidación; Keycloak y `identity` deben coordinar el MFA | Errores en la caché de autorización (mitigado con vida máxima de 60 s, eventos de invalidación y pruebas) |

## Decisión
Se elige **perfiles y permisos en el módulo `identity`**, con Keycloak limitado a identidad, contraseña y MFA:
- El catálogo de módulos y permisos lo declara cada módulo del backend en su API pública y se sincroniza al arrancar; el Administrador solo combina permisos existentes.
- Los perfiles se asignan por usuario y sucursal, con límites por monto; varios perfiles suman permisos y en los límites rige el mayor (RN-23).
- Los cambios publican `ProfileChanged` / `UserProfilesChanged`, que invalidan la caché del contexto de autorización (≤ 60 s) y llegan a la app en la siguiente sincronización.
- Un permiso sensible agrega al usuario al grupo de Keycloak que exige TOTP.
- El Administrador puede designar a otros usuarios para administrar perfiles, por sucursal (RF-SEC-20). La designación no se puede volver a delegar, y un designado nunca otorga más de lo que tiene (RN-28), lo que evita la escalada de privilegios.

**Precisión del 2026-12-16 (plan de CU-19), por aprobar con ese plan:** el contexto de autorización se lee de PostgreSQL en cada solicitud, sin caché. Reemplaza lo que esta decisión dice de la caché y su invalidación: un cambio rige en la solicitud siguiente. Motivo y condición para revisarlo en `specs/007-cu-19-usuarios-perfiles/research.md` R2.

Aceptada por la persona responsable del proyecto el 3 de diciembre de 2026, incluida la regla de que solo el Administrador designa a quién más administra perfiles. ADR-004 (Keycloak + BFF) se aceptó después, el 2026-12-05; si cambiara el proveedor de identidad, esta decisión se mantiene porque Keycloak solo autentica.

## Consecuencias
- Más fácil: cambiar permisos sin desplegar; probar automáticamente que todo puerto de entrada declara su permiso; armar menú y botones desde una sola respuesta; auditar cada cambio.
- Más difícil: mantener la caché y su invalidación; migrar el catálogo cuando un módulo renombra un permiso (se marca obsoleto, no se borra).
- Vigilar: tamaño de la autorización replicada a la app; permisos huérfanos; que nadie valide permisos solo en la interfaz.
- Revisar al cierre del Sprint 3 y antes de la fase 3 (clientes del e-commerce, que no usan estos perfiles).
