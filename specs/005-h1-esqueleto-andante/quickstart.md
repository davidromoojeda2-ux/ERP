# Quickstart: validar H1

Guía de validación. Los comandos existen a medida que se cierran las historias de [plan.md](plan.md). Datos: [data-model.md](data-model.md). Operaciones: [contracts/me.yaml](contracts/me.yaml).

## Requisitos
Windows con el Docker de WSL2 encendido, JDK 25, Node 24, Android SDK y un equipo o emulador con Android 10 o superior.

## Pruebas automáticas
| Dónde | Comando | Esperado |
|---|---|---|
| Base | `mvn test` en `backend/` | En verde, con `ModularityTest`, `ModuleOrderTest`, `LayerRulesTest` y `PermissionDeclaredTest` |
| Web | `pnpm lint` y `pnpm test` en `web/` | En verde, incluido el lint de límites |
| App | `gradlew.bat testDebugUnitTest ktlintCheck detekt` en `mobile/` | En verde |
| Navegador | `python -m pytest tests/e2e -k H1` | En verde contra local y staging |

## Recorrido en local
1. Levanta los servicios con la guía de H1-01, crea las cuentas con el script de H1-03 y arranca backend, web y app.
2. **Web:** ingresa con Ana y ve Miraflores y San Isidro (E2); con Luis, solo Miraflores (E4); con Rocío, el aviso sin sucursal (E6); con Pedro, no entra (E20).
3. **Cambio de persona:** con Ana, deja vencer la web (E16); ingresa Luis en el mismo navegador y ve solo lo suyo (R5).
4. **App:** ingresa con Ana (E7), activa el modo avión y ábrela otra vez: datos, hora y "Sin conexión" (E10). Reconecta: se actualiza sola (E11).
5. **Cierre sin red:** cierra en modo avión; reconecta e ingresa Luis: pide contraseña y no aparece nada de Ana (E15).
6. **Reloj:** sin red, adelanta el reloj 12 horas: pide ingresar (E17). Ingresa de nuevo, atrásalo 2 horas: también lo pide (R10).
7. **Desactivar:** con Ana dentro, dala de baja desde su ficha en Usuarios (CU-19; el comando de H1-07 ya no existe): en 60 s o menos el servidor deja de darle datos (E20).

## Seguridad (E18, E19)
Responden `401` sin datos: sin credencial; token vencido, alterado, de otro emisor o con otro `aud`; un ID token; la cookie web en `/mobile/me`; un `Bearer` en `/api/me`. Una ruta no prevista se niega con cualquier credencial. Parámetros de usuario o sucursal agregados a mano no cambian la respuesta.

## Staging
| Prueba | Esperado |
|---|---|
| Integrar un cambio visible (E21, SC-004) | Publicado en 15 min o menos, con aviso en Slack |
| Un PR con una prueba rota, otro con un límite violado y otro con un secreto falso (E22) | GitHub no deja integrarlos |
| Detener una copia o publicar con Ana dentro (E23) | Sigue sin ingresar otra vez |
| Publicar una versión que no arranca (E24) | Sigue la anterior y llega el aviso |
| Cambiar el nombre de Miraflores en la base (E5) | Se ve al recargar |
| Provocar un error y buscar su código (E25) | Se encuentra el registro, sin datos personales |

H1-23 mide SC-001 a SC-007 con las cantidades que fija la [spec](spec.md).
