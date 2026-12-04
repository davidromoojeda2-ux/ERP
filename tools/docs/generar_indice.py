"""Genera docs/indice-spec.md: mapa de secciones e índice de IDs (RF, RNF, CU, RN, ADR).

Sirve para que los agentes lean solo la parte de la especificación que necesitan
en lugar de cargar los documentos completos (optimización de tokens).

Uso:
    python tools/docs/generar_indice.py           # regenera el índice
    python tools/docs/generar_indice.py --check   # falla (código 1) si está desactualizado

No edites docs/indice-spec.md a mano: se regenera con este script.
"""

from __future__ import annotations

import re
import sys
from dataclasses import dataclass
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
SALIDA = RAIZ / "docs" / "indice-spec.md"

# Documentos cuyo mapa de secciones se publica.
DOCUMENTOS = [
    "docs/01-especificacion-tecnica.md",
    "docs/02-diseno-sistema.md",
    "docs/03-plan-orquestacion.md",
    "docs/04-direccion-visual-v2.md",
]
# Documento del que se extraen las definiciones de IDs.
FUENTE_IDS = "docs/01-especificacion-tecnica.md"

RE_TITULO = re.compile(r"^(#{1,3}) (.+?)\s*$")
RE_FILA_ID = re.compile(r"^\|\s*((?:RF|RNF|RN)-[A-Z0-9-]*\d+)\s*\|(.+)$")
RE_CU = re.compile(r"^#{2,4} (CU-\d+)\s+(.+?)\s*$")
RE_FENCE = re.compile(r"^\s*(```|~~~)")
RE_MD = re.compile(r"\*\*|__|`|\[([^\]]*)\]\([^)]*\)")
LARGO_RESUMEN = 60


@dataclass
class Seccion:
    nivel: int
    titulo: str
    inicio: int
    fin: int = 0


@dataclass
class Entrada:
    id: str
    resumen: str
    linea: int
    seccion: str


def leer(ruta: str) -> list[str]:
    return (RAIZ / ruta).read_text(encoding="utf-8").splitlines()


def secciones(lineas: list[str]) -> list[Seccion]:
    """Títulos de nivel 1 a 3 con su rango de líneas, ignorando bloques de código."""
    res: list[Seccion] = []
    en_codigo = False
    for n, linea in enumerate(lineas, start=1):
        if RE_FENCE.match(linea):
            en_codigo = not en_codigo
            continue
        if en_codigo:
            continue
        m = RE_TITULO.match(linea)
        if m:
            res.append(Seccion(len(m.group(1)), m.group(2), n))
    for i, s in enumerate(res):
        siguiente = next((t.inicio for t in res[i + 1:] if t.nivel <= s.nivel), None)
        s.fin = (siguiente - 1) if siguiente else len(lineas)
    return res


def limpiar(texto: str) -> str:
    texto = RE_MD.sub(lambda m: m.group(1) or "", texto)
    texto = " ".join(texto.split())
    if len(texto) > LARGO_RESUMEN:
        texto = texto[: LARGO_RESUMEN - 1].rstrip(" ,;:.") + "…"
    return texto.replace("|", "/")


def seccion_de(n: int, secs: list[Seccion]) -> str:
    actual = ""
    for s in secs:
        if s.inicio <= n and s.nivel >= 2:
            actual = s.titulo
    return actual


def entradas_ids(lineas: list[str], secs: list[Seccion]) -> list[Entrada]:
    res: list[Entrada] = []
    vistos: set[str] = set()
    for n, linea in enumerate(lineas, start=1):
        m = RE_FILA_ID.match(linea)
        if m:
            celdas = [c.strip() for c in m.group(2).split("|")]
            resumen = celdas[0]
            if m.group(1).startswith("RNF-") and len(celdas) > 1:
                resumen = f"{celdas[0]}: {celdas[1]}"  # atributo: requisito medible
            ident = m.group(1)
        else:
            m = RE_CU.match(linea)
            if not m:
                continue
            ident, resumen = m.group(1), m.group(2)
        if ident in vistos:
            continue  # la primera aparición como definición manda
        vistos.add(ident)
        res.append(Entrada(ident, limpiar(resumen), n, seccion_de(n, secs)))
    return res


def adrs() -> list[tuple[str, str]]:
    res = []
    for ruta in sorted((RAIZ / "docs" / "adr").glob("ADR-*.md")):
        titulo = ruta.stem
        for linea in ruta.read_text(encoding="utf-8").splitlines():
            m = RE_TITULO.match(linea)
            if m:
                titulo = m.group(2)
                break
        res.append((ruta.relative_to(RAIZ).as_posix(), limpiar(titulo)))
    return res


def clave_grupo(ident: str) -> str:
    partes = ident.split("-")
    return "-".join(partes[:2]) if partes[0] == "RF" else partes[0]


def generar() -> str:
    out: list[str] = [
        "# Índice de la especificación (generado)",
        "",
        "> Generado por `python tools/docs/generar_indice.py`. No lo edites a mano.",
        "> Compruébalo con `--check` antes de cerrar una historia que toque `docs/`.",
        "",
        "## Cómo usarlo (agentes)",
        "",
        "No leas este índice completo ni los documentos completos:",
        "",
        "1. **Un ID conocido** (RF, RNF, CU, RN): `Grep \"| RF-SEC-13 |\" docs/indice-spec.md`"
        " → te da la línea; luego `Read` del documento con `offset` = esa línea y `limit` ≈ 5"
        " (o el rango del CU en el mapa de secciones).",
        "2. **Un tema** (módulo, sección del diseño): lee solo el *Mapa de secciones*"
        " (hasta el título «IDs definidos», unas 150 líneas) y después `Read` con el rango de líneas de la sección.",
        "3. Si la línea no coincide con lo que esperas, el índice está viejo:"
        " ejecuta `python tools/docs/generar_indice.py` y repite.",
        "4. Lee un documento completo solo para auditar su coherencia (`revisar-consistencia`).",
        "",
        "## Mapa de secciones",
        "",
    ]
    for ruta in DOCUMENTOS:
        if not (RAIZ / ruta).exists():
            continue
        lineas = leer(ruta)
        out += [f"### `{ruta}` ({len(lineas)} líneas)", "", "| Líneas | Sección |", "|---|---|"]
        for s in secciones(lineas):
            if s.nivel == 1:
                continue
            sangria = "  " * (s.nivel - 2)
            out.append(f"| {s.inicio}–{s.fin} | {sangria}{limpiar(s.titulo)} |")
        out.append("")

    lineas = leer(FUENTE_IDS)
    secs = secciones(lineas)
    ids = entradas_ids(lineas, secs)
    out += [
        f"## IDs definidos en `{FUENTE_IDS}` ({len(ids)})",
        "",
        "Para leer la definición: `Read` en la línea indicada (una fila de tabla o el título del CU).",
        "",
    ]
    grupo_actual = None
    for e in ids:
        grupo = clave_grupo(e.id)
        if grupo != grupo_actual:
            grupo_actual = grupo
            out += ["", f"### {grupo}", "", "| ID | Línea | Resumen |", "|---|---|---|"]
        out.append(f"| {e.id} | {e.linea} | {e.resumen} |")
    out.append("")

    lista_adr = adrs()
    if lista_adr:
        out += ["## ADR en `docs/adr/`", "", "| Archivo | Título |", "|---|---|"]
        out += [f"| `{r}` | {t} |" for r, t in lista_adr]
        out.append("")
    return "\n".join(out)


def main() -> int:
    contenido = generar()
    if "--check" in sys.argv[1:]:
        actual = SALIDA.read_text(encoding="utf-8") if SALIDA.exists() else ""
        actual = actual.replace("\r\n", "\n")  # git en Windows puede convertirlo a CRLF
        if actual != contenido:
            print("docs/indice-spec.md está desactualizado: ejecuta python tools/docs/generar_indice.py")
            return 1
        print("docs/indice-spec.md al día.")
        return 0
    SALIDA.write_text(contenido, encoding="utf-8", newline="\n")
    print(f"Escrito {SALIDA.relative_to(RAIZ).as_posix()} ({len(contenido.splitlines())} líneas).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
