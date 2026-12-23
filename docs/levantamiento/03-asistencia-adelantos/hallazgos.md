# Hallazgos: asistencia, descuentos y adelantos de sueldo

| ID | Fuente (técnica, cargo, fecha) | Hallazgo literal o cifra | Tipo | Requisito afectado | Estado |
|---|---|---|---|---|---|
| H-01 | Conversación, persona responsable del proyecto, 2026-12-23 | «El ERP aun no contempla un sistema de asistencias y descuentos y cálculos automaticos, propón un plan para estos casos.» | Necesidad | RF-ASI-01 a 10, RF-REM-15 a 18 | Nuevo |
| H-02 | Conversación, persona responsable del proyecto, 2026-12-23 | Entre tres alcances (asistencia y adelantos; incluir AFP y ONP; planilla completa) eligió «Asistencia y adelantos» | Regla | ADR-011, `docs/01` §3.11 | Confirma que la planilla legal queda fuera |
| H-03 | Conversación, persona responsable del proyecto, 2026-12-23 | «En cuanto a temporalidad, el sistema debe dar la opcion de elegir entre 30 y 31, segun se elija» | Regla | RF-REM-15, RN-18 | Nuevo |
| H-04 | Conversación, persona responsable del proyecto, 2026-12-23 | «Contempla el uso de perifericos de manera opcional para marcar asistencia» | Necesidad | RF-ASI-04 | Nuevo |
| H-05 | Análisis documental, 2026-12-23 | La remuneración mínima es S/ 1 230 desde el 01/10/2026 ([D.S. 015-2026-TR](https://img.lpderecho.pe/wp-content/uploads/2026/09/DS-015-2026-TR-LPDerecho.pdf)); se anunció S/ 1 300 para 2027 con otro decreto | Dato | RF-REM-09, RN-19 | Contradice el S/ 1 130 del cuestionario 01, ya corregido |
| H-06 | Análisis documental, 2026-12-23 | Una marca de asistencia no se modifica ni se anula después ([Cas. 4636-2023 Arequipa](https://elperuano.pe/noticia/289440-registro-de-asistencia-suprema-exige-resguardar-su-integridad), D.S. 004-2006-TR art. 3) | Restricción | RF-ASI-06 | Nuevo |
| H-07 | Análisis documental, 2026-12-23 | Quedarse después de la salida hace presumir horas extra autorizadas; admite prueba en contrario ([El Peruano](https://www.elperuano.pe/noticia/225775-tfl-precisa-alcances-de-la-presuncion-de-horas-extras)) | Restricción | RF-ASI-08 | Nuevo |
| H-08 | Análisis documental, 2026-12-23 | El sueldo mensual se calcula sobre 30 días, según los informes 305 y [513-2023-MTPE](https://img.lpderecho.pe/wp-content/uploads/2023/08/Informe-513-2023-MTPE-LPDerecho.pdf) | Dato | RF-REM-15 | Por validar con el contador si los días reales también se aceptan |
| H-09 | Análisis documental, 2026-12-23 | Dos fórmulas para el descanso semanal que se pierde por una falta: 1/30 del valor del día (reglamento del D.Leg. 713) y [1/6 del valor del día](https://web.talana.com/es-pe/blog/calcular-el-descuento-por-inasistencias-en-planilla-en-peru) | Regla | RF-REM-16 | Se contradicen; decide el contador |
| H-10 | Análisis documental, 2026-12-23 | Los datos biométricos son sensibles (Ley 29733). Se sancionó a una empresa que tenía otra forma de registrar y no demostró que la huella fuera necesaria | Restricción | RF-ASI-04 | Nuevo |
| H-11 | Conversación (sesión lateral), persona responsable del proyecto, 2026-12-23 | «la correccion de montos automaticos tambien, tambien, puede ser delegado a un rango inferior, como por ejemplo: el encargado de la tienda. Pero esa atribucion debe ser configurable desde el panel de autenticacion.» Ante la propuesta de dos permisos y un tope de 60 minutos: «Esta bien el planteamiento de montos automaticos.» | Regla | RF-ASI-11, RF-REM-19, CU-19 | Nuevo; aceptado. No aprueba el diseño completo |
| H-12 | Conversación (sesión lateral), persona responsable del proyecto, 2026-12-23 | «con tablet tambien te refieres a algun celular maestro?» y «Cambia el termino generico de tablets por dispositivo maestro» | Regla | RF-ASI-02, glosario | Nuevo; aceptado |
| H-13 | Conversación (sesión lateral), persona responsable del proyecto, 2026-12-23 | «El ERP tambien debe poder designar un celular maestro cuando registre el dispositivo?» | Necesidad | Ninguno | Descartado el mismo día (H-16) |
| H-14 | Conversación (sesión lateral), persona responsable del proyecto, 2026-12-23 | «Pero ese inconveniente se podria manejar si se agrega la direccion IP con la que se registro/marco su asistencia?» | Necesidad | Ninguno | Descartado el mismo día (H-16) |
| H-15 | Conversación (sesión lateral), persona responsable del proyecto, 2026-12-23 | «Y se podria registrar las asistencias utilizando el huellero del mismo equipo?» | Necesidad | Ninguno | Descartado el mismo día (H-16); el reloj marcador con huella sigue opcional |
| H-16 | Conversación (sesión lateral), persona responsable del proyecto, 2026-12-23 | «Descartando los ultimos cambios, como se plantea el sistema de asistencia?» Ante el resumen sin la IP, la designación ni el huellero: «Esta bien hasta este punto.» Ante la pregunta de si aprobaba el diseño así: «Ok, entonces pasale estos ajustes» | Regla | `diseno.md` | Nuevo; visto bueno al resumen. Aprobación del documento en H-17 |
| H-17 | Conversación, persona responsable del proyecto, 2026-12-23 | «Apruebo el diseño» | Regla | `diseno.md` completo | Nuevo; aceptado |
| H-18 | Conversación, persona responsable del proyecto, 2026-12-23 | «Acepto el ADR-027» | Regla | ADR-027; `docs/02` §2.1 y §2.4 | Nuevo; aceptado |

Los hallazgos H-05 a H-10 salen de resúmenes, notas y copias publicadas por terceros, no del portal oficial de cada norma. El contador los confirma antes de usarlos.

## Interpretación, por validar
- **H-01:** el motivo parece ser dejar de calcular a mano faltas, tardanzas, horas extra y adelantos, y poder explicar cada monto. No lo dijo así.
- **H-03:** «30 y 31» se entiende como elegir entre un mes de 30 días y los días reales de cada mes (28, 29, 30 o 31), no como dividir siempre entre 31.
- **H-04:** «periféricos» se entiende como lector de códigos, lector de tarjetas y reloj marcador. «Opcional» significa que la tienda funciona igual sin ninguno.
- **H-11:** «panel de autenticación» se entiende como Administración › Perfiles y permisos, y «encargado de la tienda», como el perfil Supervisor o uno que cree el Administrador.
- **H-12:** «dispositivo maestro» se entiende como un equipo compartido de la tienda, tablet o celular, registrado y sin persona asignada.
- **H-14:** «ese inconveniente» se entiende como que alguien marque fuera de la tienda con el equipo.
- **H-16:** «los últimos cambios» se entiende como la IP, la designación al registrar el equipo y el huellero, porque fueron los últimos temas de esa conversación. «Dispositivo maestro» se mantiene.
