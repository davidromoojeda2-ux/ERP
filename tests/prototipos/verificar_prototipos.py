"""Pruebas de humo de los prototipos v2 con Playwright (Chromium, sin interfaz).

Requisitos (una vez):
    pip install playwright
    playwright install chromium

Uso (desde la raíz del proyecto):
    python tests/prototipos/verificar_prototipos.py

Levanta su propio servidor estático de prototipos-v2/ en un puerto libre y lo cierra
al terminar. Con BASE_URL se usa un servidor ya levantado. CAPTURAS cambia la carpeta
de salida de las imágenes. Sale con código 1 si alguna verificación falla.
"""
import functools
import http.server
import os
import re
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[2]
PROTOTIPOS = RAIZ / "prototipos-v2"
CAPTURAS = Path(os.environ.get("CAPTURAS", Path(__file__).parent / "capturas"))


class _Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def levantar_servidor():
    """Servidor estático en un hilo; puerto 0 = el sistema elige uno libre."""
    handler = functools.partial(_Silencioso, directory=str(PROTOTIPOS))
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    return servidor, f"http://127.0.0.1:{servidor.server_address[1]}"

PANTALLAS = {
    "web-garantias.html": (1440, 900),
    "web-servicio.html": (1440, 900),
    "pos-venta-voz.html": (1280, 800),
    "pos-contingencia.html": (1280, 800),
    "pos-quien-vendio.html": (1280, 800),
    "app-pin.html": (412, 915),
    "app-garantia.html": (412, 915),
    "app-proyecciones.html": (412, 915),
    "app-comisiones.html": (412, 915),
}

# Reglas de texto de la dirección visual v2 (docs/04-direccion-visual-v2.md, principio 5)
PROHIBIDOS = {"·": "punto medio para unir metadatos", "→": "flecha", "←": "flecha", "↗": "flecha", "⟶": "flecha"}

# Hosts externos que se ignoran si fallan (las pruebas pueden correr sin internet)
EXTERNOS_TOLERADOS = ("fonts.googleapis.com", "fonts.gstatic.com", "mcp.figma.com")

JS_DESBORDES = """
() => {
  const s = document.querySelector('.screen').getBoundingClientRect();
  const out = [];
  for (const el of document.querySelectorAll('.screen *')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (el.closest('.ticket__teeth')) continue;
    if (r.right > s.right + 1 || r.bottom > s.bottom + 1 || r.left < s.left - 1) {
      out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} (${Math.round(r.right)}x${Math.round(r.bottom)})`);
    }
  }
  return out.slice(0, 5);
}
"""

JS_TEXTO_RECORTADO = """
() => [...document.querySelectorAll('.cell-main, .order__dev, .tag__name, .prod__name, .rs__name, .person__name, .mv__name, .mv__sub')]
  .filter(el => el.scrollWidth > el.clientWidth + 1)
  .map(el => el.textContent.trim())
"""

JS_MAYUSCULAS = """
() => [...document.querySelectorAll('.screen *')]
  .filter(el => getComputedStyle(el).textTransform === 'uppercase' && el.textContent.trim())
  .map(el => el.textContent.trim()).slice(0, 5)
"""


def soles(texto: str) -> float:
    return float(re.sub(r"[^\d.]", "", texto))


def verificar_regla(page, fallas):
    for regla in page.locator(".ruler").all():
        ticks = regla.locator(".ruler__tick").count()
        if ticks != 13:
            fallas.append(f"regla de garantía con {ticks} marcas (se esperan 13, una por mes)")


def verificar_ticket(page, fallas):
    if page.locator(".ticket").count() == 0:
        return
    lineas = sum(soles(t) for t in page.locator(".ticket .line__amt").all_inner_texts())
    total = soles(page.locator(".ticket__total b").inner_text())
    gravada, igv = (soles(t) for t in page.locator(".ticket__sums div span:last-child").all_inner_texts())
    if abs(lineas - total) > 0.01:
        fallas.append(f"ticket: la suma de líneas S/ {lineas:.2f} no es el total S/ {total:.2f}")
    if abs(gravada + igv - total) > 0.01:
        fallas.append(f"ticket: gravada + IGV = {gravada + igv:.2f}, total {total:.2f}")
    if abs(round(total / 1.18, 2) - gravada) > 0.01:
        fallas.append(f"ticket: la base gravada debería ser {total / 1.18:.2f} (IGV 18 %)")
    cobrar = page.locator(".pay__go").inner_text()
    if "S/" in cobrar and abs(soles(cobrar) - total) > 0.01:
        fallas.append(f"botón Cobrar ({cobrar}) no coincide con el total")


def verificar_reparto(page, fallas):
    """La venta compartida reparte el 100 % entre sus vendedores."""
    if page.locator(".split").count() == 0:
        return
    pcts = [soles(t) for t in page.locator(".split__pct").all_inner_texts()]
    if abs(sum(pcts) - 100) > 0.01:
        fallas.append(f"reparto de vendedores suma {sum(pcts)} %, se espera 100 %")


def verificar_comision(page, fallas):
    """El aviso de comisión coincide con la fila de esa boleta."""
    if page.locator(".toast").count() == 0:
        return
    aviso = page.locator(".toast b").inner_text()
    boleta = re.search(r"B\d{3}-\d{6}", aviso).group(0)
    fila = page.locator(".mv", has_text=boleta).locator(".mv__amt").inner_text()
    if abs(soles(aviso.split("con")[0]) - soles(fila)) > 0.01:
        fallas.append(f"aviso de comisión ({aviso}) no coincide con la fila {boleta} ({fila})")


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    CAPTURAS.mkdir(parents=True, exist_ok=True)
    servidor = None
    base_url = os.environ.get("BASE_URL", "").rstrip("/")
    if not base_url:
        servidor, base_url = levantar_servidor()
    resultados = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        for archivo, (ancho, alto) in PANTALLAS.items():
            fallas = []
            page = browser.new_page(viewport={"width": ancho, "height": alto})
            errores_consola = []
            page.on("console", lambda m: m.type == "error" and errores_consola.append(m.text))
            page.on("pageerror", lambda e: errores_consola.append(str(e)))
            recursos_fallidos = []
            page.on(
                "requestfailed",
                lambda r: not any(h in r.url for h in EXTERNOS_TOLERADOS) and recursos_fallidos.append(r.url),
            )
            page.on(
                "response",
                lambda r: r.status >= 400 and not any(h in r.url for h in EXTERNOS_TOLERADOS)
                and recursos_fallidos.append(f"{r.status} {r.url}"),
            )

            page.goto(f"{base_url}/{archivo}")
            try:
                page.wait_for_load_state("networkidle", timeout=15000)
            except Exception:
                pass  # sin internet las fuentes pueden no terminar; se sigue con lo cargado

            caja = page.locator(".screen").bounding_box()
            if not caja or (round(caja["width"]), round(caja["height"])) != (ancho, alto):
                fallas.append(f"tamaño de pantalla {caja and (round(caja['width']), round(caja['height']))}, se espera {ancho}x{alto}")

            fallas += [f"error de consola: {e}" for e in errores_consola if "mcp.figma.com" not in e]
            fallas += [f"recurso no cargó: {u}" for u in recursos_fallidos]
            fallas += [f"se sale de la pantalla: {d}" for d in page.evaluate(JS_DESBORDES)]
            fallas += [f"texto recortado: «{t}»" for t in page.evaluate(JS_TEXTO_RECORTADO)]
            fallas += [f"texto en mayúsculas forzadas: «{t}»" for t in page.evaluate(JS_MAYUSCULAS)]

            texto = page.locator(".screen").inner_text()
            for signo, motivo in PROHIBIDOS.items():
                if signo in texto:
                    fallas.append(f"usa «{signo}» ({motivo})")

            verificar_regla(page, fallas)
            verificar_ticket(page, fallas)
            verificar_reparto(page, fallas)
            verificar_comision(page, fallas)

            page.locator(".screen").screenshot(path=str(CAPTURAS / archivo.replace(".html", ".png")))
            page.close()
            resultados[archivo] = fallas
        browser.close()
    if servidor:
        servidor.shutdown()

    total_fallas = 0
    for archivo, fallas in resultados.items():
        estado = "OK" if not fallas else f"{len(fallas)} falla(s)"
        print(f"{archivo:26} {estado}")
        for f in fallas:
            print(f"    - {f}")
        total_fallas += len(fallas)
    print(f"\nCapturas en {CAPTURAS}")
    return 1 if total_fallas else 0


if __name__ == "__main__":
    sys.exit(main())
