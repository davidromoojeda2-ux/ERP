"""Exporta las piezas de la marca Tech Solutions desde tools/marca/marca.html.

Uso (desde la raíz del repositorio):
    python tools/marca/exportar_marca.py

Deja en prototipos-v2/compartido/marca/:
- Un SVG por pieza (logo, logo-negativo, icono, icono-negativo, icono-una-tinta, icono-app).
  Los íconos son solo formas. Los logos llevan el nombre como texto en Barlow:
  para imprimir, usar los PDF, que traen la letra incluida.
- PNG transparentes: logos a 2000 px de ancho e íconos a 512 px.
- logo.pdf y logo-negativo.pdf, vectoriales.
- favicon.ico (16, 32 y 48 px) y favicon.svg para la web.

Necesita Playwright para Python con Chromium (pip install playwright; playwright install chromium).
"""
import pathlib
import struct
import sys

from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[2]
CARPETA = RAIZ / "prototipos-v2" / "compartido" / "marca"
HTML = pathlib.Path(__file__).resolve().parent / "marca.html"


def svg_suelto(pagina, pieza):
    return pagina.locator(f'svg[data-pieza="{pieza}"]').evaluate(
        """s => {
            const c = s.cloneNode(true);
            for (const a of ['data-pieza', 'data-tipo', 'data-variante', 'width', 'height']) c.removeAttribute(a);
            c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            const vb = c.getAttribute('viewBox').split(' ').map(Number);
            c.setAttribute('width', vb[2]); c.setAttribute('height', vb[3]);
            return c.outerHTML;
        }"""
    )



def pagina_con(navegador, codigo, ancho):
    # Se abre marca.html y se deja solo la pieza: así carga la Barlow del repositorio (file:// no carga desde about:blank)
    pagina = navegador.new_page(device_scale_factor=1)
    pagina.goto(HTML.as_uri())
    pagina.wait_for_function("window.__listo === true", timeout=15000)
    pagina.evaluate(
        """codigo => { document.body.innerHTML = codigo; document.body.style.cssText = 'margin:0;background:transparent';
            document.documentElement.style.background = 'transparent'; }""",
        codigo,
    )
    pagina.evaluate(
        """ancho => { const s = document.querySelector('svg'); const w = +s.getAttribute('width'), h = +s.getAttribute('height');
            s.setAttribute('width', ancho); s.setAttribute('height', Math.round(h * ancho / w)); }""",
        ancho,
    )
    pagina.evaluate("document.fonts.ready")
    pagina.wait_for_timeout(150)
    return pagina


def png(navegador, codigo, ancho):
    pagina = pagina_con(navegador, codigo, ancho)
    datos = pagina.locator("svg").screenshot(omit_background=True)
    pagina.close()
    return datos


def pdf(navegador, codigo, destino):
    pagina = pagina_con(navegador, codigo, 800)
    caja = pagina.locator("svg").bounding_box()
    pagina.pdf(path=str(destino), width=f"{caja['width']}px", height=f"{caja['height']}px",
               print_background=False, page_ranges="1")
    pagina.close()


def ico(imagenes):
    """Arma un .ico con entradas PNG (formato válido desde Windows Vista)."""
    cabecera = struct.pack("<HHH", 0, 1, len(imagenes))
    directorio, cuerpo = b"", b""
    desplazamiento = 6 + 16 * len(imagenes)
    for lado, datos in imagenes:
        directorio += struct.pack("<BBBBHHII", lado % 256, lado % 256, 0, 0, 1, 32, len(datos), desplazamiento + len(cuerpo))
        cuerpo += datos
    return cabecera + directorio + cuerpo


def main():
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        pagina = navegador.new_page(viewport={"width": 1280, "height": 900})
        errores = []
        pagina.on("pageerror", lambda e: errores.append(str(e)))
        pagina.goto(HTML.as_uri())
        pagina.wait_for_function("window.__listo === true", timeout=15000)
        if errores:
            sys.exit(f"marca.html tiene errores: {errores}")
        piezas = pagina.eval_on_selector_all("svg[data-pieza]", "ss => ss.map(s => s.dataset.pieza)")
        for pieza in piezas:
            codigo = svg_suelto(pagina, pieza)
            (CARPETA / f"{pieza}.svg").write_text('<?xml version="1.0" encoding="UTF-8"?>\n' + codigo + "\n", encoding="utf-8")
            ancho = 2000 if pieza.startswith("logo") else 512
            (CARPETA / f"{pieza}.png").write_bytes(png(navegador, codigo, ancho))
            if pieza.startswith("logo"):
                pdf(navegador, codigo, CARPETA / f"{pieza}.pdf")
            print("exportado", pieza)
        icono = svg_suelto(pagina, "icono")
        (CARPETA / "favicon.svg").write_text(icono + "\n", encoding="utf-8")
        (CARPETA / "favicon.ico").write_bytes(ico([(n, png(navegador, icono, n)) for n in (16, 32, 48)]))
        print("exportado favicon")
        navegador.close()


if __name__ == "__main__":
    main()
