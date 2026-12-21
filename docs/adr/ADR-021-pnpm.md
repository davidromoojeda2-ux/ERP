# ADR-021 pnpm como único gestor de paquetes de Node

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-15 por la persona responsable del proyecto |
| Fecha | 2026-12-15 |
| Requisitos | RNF-08, RNF-24 |
| Relacionados | ADR-002 (Angular), ADR-019 (tres repositorios) |

## Contexto
`web/` y `tools/mocks/` (hoy `contracts/mocks/`) usaban npm. Con varios worktrees, cada uno guardaba su copia completa de las dependencias.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| npm | Viene con Node | Una copia por carpeta; ejecuta los scripts de instalación de las dependencias | Ninguno |
| **pnpm** | Guarda cada paquete una vez y lo enlaza; no deja usar dependencias sin declarar; bloquea sus scripts de instalación | Hay que instalarlo aparte | Bajo |

## Decisión
- pnpm 12, con la versión exacta en `packageManager` de cada `package.json` (12.29.0). Si el equipo tiene otra versión 12, pnpm descarga la indicada.
- `pnpm-lock.yaml` se guarda en git; no se aceptan `package-lock.json` ni `yarn.lock`. En CI y tras clonar: `pnpm install --frozen-lockfile`.
- `pnpm-workspace.yaml` niega los scripts de instalación. Permitir uno se justifica en el PR.

## Consecuencias
- Más fácil: instalar en cada worktree ocupa poco y tarda segundos.
- Comprobado el 2026-12-15: lint, pruebas, compilación, Storybook, cliente generado y mocks funcionan sin ejecutar ningún script de instalación. `axe-core` se usaba sin declararlo y ahora figura en `package.json`.
- Vigilar: una dependencia nueva que sí necesite su script.
