# ADR-025 Rama `develop` para integrar cada historia y `main` solo para versiones

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-21 por la persona responsable del proyecto. El punto 2 lo modifica ADR-026 |
| Fecha | 2026-12-21 |
| Requisitos | RNF-24, `docs/03` §5.3.1, constitución (calidad y versionado) |
| Relacionados | ADR-013 (Spec Kit), ADR-015 (despliegue), ADR-019 (tres repositorios) |

## Contexto
Hasta ahora cada rama `feat/<historia>`, `fix/<id>` o `chore/<tema>` nacía de `main` y volvía a `main` por PR. Así, `main` recibía cada historia apenas terminaba, aunque la versión no estuviera completa ni probada en conjunto. No había un lugar donde juntar varias historias y probarlas juntas antes de una versión.

La persona responsable pidió una rama de integración entre las historias y `main`, y que la regla valga para los tres repositorios.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| A. Seguir integrando cada historia en `main` | Un paso menos | `main` mezcla trabajo listo y a medio probar; no hay dónde probar varias historias juntas | Bajo hoy, crece con más historias en paralelo |
| B. `develop` solo en local: cada historia se une ahí y `develop` va a `main` por PR | Pocas ramas en GitHub | Un PR a `main` mezcla varias historias; la verificación de GitHub llega tarde y solo una vez; `develop` vive en una sola PC, sin respaldo | Alto: se pierde el PR por historia |
| **C. `develop` en GitHub: cada historia entra por PR a `develop`, y `develop` entra a `main` por PR en cada versión** | Un PR por historia con verificación y revisión; `develop` respaldada; `main` solo con versiones | Un PR más por versión; hay que traer `main` a `develop` después de cada versión o arreglo urgente | Bajo |

## Decisión
Se elige **C**, igual en la base, `techstore-web` y `techstore-app`:

1. Cada rama `feat/<historia>`, `fix/<id>` o `chore/<tema>` nace de `develop`, en su worktree.
2. Entra a `develop` por PR, con la verificación de GitHub en verde y la aprobación de una persona. *Modificado por ADR-026: sin aprobación si no toca rutas críticas.*
3. En cada versión, un PR de `develop` a `main`, aprobado por una persona, y la etiqueta `vX.Y.Z` en `main`.
4. Arreglo urgente de algo ya publicado: rama `fix/<id>` desde `main`, PR a `main` y después un PR de `main` a `develop`.
5. Tras cada versión o arreglo urgente, se trae `main` a `develop` por PR, para que `develop` no quede atrás.
6. La carpeta principal se queda en `develop`, la rama de la que nacen los worktrees.

## Consecuencias
- **Más fácil:** probar juntas las historias de una versión; `main` muestra siempre lo publicado.
- **Más difícil:** un PR más por versión, y el de vuelta de `main` a `develop`.
- **Despliegue:** staging toma `develop` y producción toma `main`, cuando exista el despliegue automático (ADR-015). Hasta entonces no cambia nada.
- **GitHub:** `develop` se protege igual que `main` en cada repositorio. Lo configura una persona.
- **Herramientas:** `tools/git/revisar_paralelo.py` compara contra `develop`, y contra `main` en un repositorio que aún no la tenga. La verificación de `.github/workflows/verificar.yml` ya corre en los PR a cualquier rama.
- **Ramas abiertas al decidirlo:** `feat/cu-19-us5` nació de `main` y entra a `develop` sin cambios, porque `develop` parte de ese mismo `main`.
- **Revisar** si las versiones se atrasan o si `develop` y `main` se separan mucho.
