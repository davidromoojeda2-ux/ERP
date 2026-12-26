"""Pruebas de adelantos de sueldo, quincena opcional y entrega en caja (RF-REM-17, H-22 y H-23).

Usa las revisiones comunes de verificar_prototipos.py y suma las de estas pantallas. Va aparte
mientras otra rama cambia ese archivo; después se une a él.

Uso: python tests/prototipos/verificar_adelantos.py [expresión para elegir vistas]
"""

import re
import sys
from pathlib import Path

import verificar_prototipos as comun

PROTOTIPOS = Path(__file__).resolve().parents[2] / "prototipos-v2"
PANTALLAS = {
    "web-adelantos.html": ("web/adelantos.js", (1440, 900), ""),
    "web-sueldos.html": ("web/sueldos.js", (1440, 900), "quincena|mes-siguiente"),
    "web-sueldos-reglas.html": ("web/sueldos-reglas.js", (1440, 900), "quincena|falta"),
    "pos-caja.html": ("app/pos-caja.js", (1280, 800), "adelanto|mi-caja"),
}


def vistas(js):
    """Las vistas que declara la pantalla en su tabla VISTAS."""
    texto = (PROTOTIPOS / js).read_text(encoding="utf-8")
    tabla = texto[texto.index("const VISTAS = {"):]
    return re.findall(r"^    '([\w-]+)':", tabla[: tabla.index("\n  };")], re.M)


def probar(v, page, fallas):
    verificar_adelantos(v, page, fallas)
    verificar_quincena(v, page, fallas)
    verificar_adelanto_caja(v, page, fallas)


def _espera(page, fallas):
    vista = page.locator(".screen").get_attribute("data-vista")

    def espera(si, frase):
        if not si:
            fallas.append(f"{vista}: {frase}")
    return vista, espera


def _t(page, sel):
    return page.locator(sel).first.inner_text().replace("\u00a0", " ")


def verificar_adelantos(v, page, fallas):
    """RF-REM-17: autorización firmada, quién aprueba, cómo se entrega, cuotas y tope."""
    if "web-adelantos.html" not in page.url:
        return
    vista, espera = _espera(page, fallas)
    rojo = lambda: v._campos_en_rojo(page)
    apagado = lambda: page.locator("#dlg [data-ok][aria-disabled=true], #dlg [data-sigue][aria-disabled=true]").count() == 1
    # Regla 8 de docs/04: apagado hasta completar, sin rojo hasta que lo toquen
    if vista in ("nuevo", "nuevo-buscar", "nuevo-firma", "no-aprobar", "anular", "entregar"):
        espera(apagado() and rojo() == [], "el botón no espera apagado o marca en rojo antes de tiempo")
    if vista in ("nuevo-cuanto", "entregar-caja"):
        page.wait_for_timeout(50)
        espera(not apagado(), "todo está completo y el botón sigue apagado")
    if vista == "nuevo":
        page.check("#dlg [name=n-q][value=ktorres]", force=True)
        page.wait_for_timeout(50)
        espera(not apagado() and rojo() == [], "elegir a la persona no enciende el botón")
        page.click("[data-sigue]")
        page.fill("#n-monto", "abc")
        page.check("#dlg [name=n-cuotas][value='2']", force=True)
        page.wait_for_timeout(120)
        espera(apagado() and rojo() == ["n-monto"], "un monto mal escrito no sale en rojo al dejarlo")
        page.fill("#n-monto", "300")
        page.wait_for_timeout(50)
        espera(not apagado() and rojo() == [], "corregir el monto no enciende el botón")
    if vista == "entregar":
        page.fill("#e-op", "00429107")
        page.wait_for_timeout(50)
        espera(not apagado(), "el número de operación no enciende el botón")
    if vista == "anular":
        page.check("#dlg [name=an-mot][value=Otro]", force=True)
        page.wait_for_timeout(50)
        espera(apagado() and rojo() == [], "«Otro» sin escribir enciende el botón")
        page.fill("#an-mot-otro", "Cambió de idea")
        page.wait_for_timeout(50)
        espera(not apagado(), "el motivo escrito no enciende el botón")
    if vista == "adelantos":
        espera(page.locator("[data-si], [data-no]").count() == 0, "recursos humanos aprueba lo que registró (RN-26)")
        espera(page.evaluate("ADELANTOS.filter((a) => a.est === 'descuenta').every((a) => { const c = CUOTAS['2027-07'][a.q]; return c.total === a.monto && c.de === a.n && c.monto === talonario(a).find((x) => x.e === 'va').monto; })"), "las cuotas no son las que descuenta Sueldos")
        espera(page.evaluate("[[100000, 3], [10, 3], [45000, 6]].every(([m, n]) => partir(m, n).reduce((s, x) => s + x, 0) === m)"), "las cuotas no suman el adelanto")
        espera(v.soles(_t(page, ".ad-cab b")) == 850, "lo que falta devolver no suma")
        page.focus("[data-a=a4]")
        page.keyboard.press("Enter")
        espera(_t(page, ".su-yo h2") == "Pedro Huamán", "la fila no se abre con el teclado")
        page.click("[data-nuevo]")
        page.keyboard.press("Escape")
        espera(page.locator("#dlg").is_hidden() and page.evaluate("document.activeElement.hasAttribute('data-nuevo')"), "Escape no cierra o pierde el foco")
    if vista == "no-entro-toda":
        espera(page.evaluate("(() => { const a = ADELANTOS.find((x) => x.id === 'a4'), xs = talonario(a), q = pagoDe(PAGOS.find((x) => x.id === a.q), '2027-07'); return xs[0].monto === q.cuota && q.cuota <= q.bruto / 2 && q.cuota < 20000 && xs.reduce((s, x) => s + x.monto, 0) === a.monto; })()"), "la cuota pasa de la mitad o se pierde lo que no entró")
    if vista == "nuevo-quien-falta":
        espera(rojo() == ["n-q"], "deja seguir sin decir para quién")
    if vista == "nuevo-cuanto-falta":
        espera(rojo() == ["n-monto", "n-cuotas"], "no marca el monto y las cuotas que faltan (RNF-29)")
    if vista == "nuevo-pasa-el-tope":
        espera(rojo() == ["n-cuotas"], "deja una cuota mayor que el tope")
        page.check("#dlg [name=n-cuotas][value='3']", force=True)
        espera(rojo() == [], "tres cuotas de S/ 500 sí entran y sigue en rojo")
        page.click("[data-sigue]")
        espera("paso 3" in _t(page, ".ad-paso"), "no pasa al paso 3")
    if vista == "nuevo-firma-falta":
        espera(rojo() == ["n-foto"], "deja guardar sin la autorización firmada")
        espera(page.evaluate("document.activeElement.hasAttribute('data-foto')"), "el cursor no va a la foto que falta")
        page.click("[data-foto]")
        page.click("[data-sigue]")
        espera(page.locator("#dlg").is_hidden() and "Kevin Torres" in _t(page, ".su-yo") and "Por aprobar" in _t(page, ".ad-lista"), "no queda por aprobar")
    if vista == "gerente":
        espera(page.locator("[data-nuevo], [data-anular], [data-entregar]").count() == 0, "el gerente registra o entrega")
        page.click("[data-si]")
        espera("Aprobado" in _t(page, ".hecho") and page.locator("[data-entregar]").count() == 0, "aprobar no lo pasa a por entregar")
        page.click("[data-deshacer]")
        espera(page.locator("[data-si]").count() == 1, "deshacer no lo regresa")
    if vista == "no-aprobar-falta":
        espera(rojo() == ["no-mot"], "deja no aprobar sin motivo")
    if vista == "entregar-falta":
        espera(rojo() == ["e-op"], "deja entregar sin el número de operación")
    if vista == "mandado-a-caja":
        espera("Centro" in _t(page, ".hecho") and page.evaluate("ADELANTOS.find((a) => a.id === 'a2').est === 'caja' && debeDe(ADELANTOS.find((a) => a.id === 'a2')) === 0"), "se descuenta antes de que lo reciba")
        page.click("[data-sacar]")
        espera(page.locator("[data-entregar]").count() == 1, "no se puede quitar de la caja")
    if vista == "entregado":
        espera("00429107" in _t(page, ".ad-pasos") and page.locator("[data-anular]").count() == 0, "no guarda la operación o se anula ya entregado")
    if vista == "contador":
        espera(page.locator("[data-nuevo], [data-anular], [data-entregar], [data-si]").count() == 0, "quien solo mira puede cambiar")


def verificar_quincena(v, page, fallas):
    """H-23: apagada mientras nadie la encienda, cada persona puede no recibirla y a fin de mes se resta solo lo pagado."""
    if "web-sueldos" not in page.url:
        return
    vista, espera = _espera(page, fallas)
    if vista == "mes-siguiente":
        espera("recién empieza" in _t(page, "#main") and page.evaluate("reglaAsi('2027-08').quincena === 0"), "la quincena viene encendida")
    if vista == "quincena" and "reglas" not in page.url:
        antes = v.soles(_t(page, ".su-suma b"))
        espera(page.locator("[data-q=aquispe]").count() == 0, "da quincena a quien gana solo comisión")
        page.uncheck("[data-q=dramos]")
        espera(antes - v.soles(_t(page, ".su-suma b")) == 480, "apagar a una persona no baja el total")
        page.click("[data-pagarq]")
        espera(page.locator("[data-q], [data-pagarq]").count() == 0 and page.evaluate("QUINCENAS['2027-08'].dramos === 0 && QUINCENAS['2027-08'].phuaman === 60000"), "se paga dos veces o a quien no la quiso")
        page.click("[data-deshacer]")
        espera(page.locator("[data-pagarq]").count() == 1, "deshacer no la regresa")
    if vista == "con-quincena":
        espera(v.soles(_t(page, ".su-total b")) == 667.60 and page.evaluate("pagosDe('2027-07').every((q) => q.pago >= 0) && pagoDe(PAGOS.find((q) => q.id === 'phuaman'), '2027-07').bruto === 146760"), "no resta la quincena, o cambia lo que ganó")
        espera(page.evaluate("pagoDe(PAGOS.find((q) => q.id === 'raguilar'), '2027-07').quincena === 0"), "da quincena a quien entró después del 15")
    if vista == "quincena-falta":
        espera(v._campos_en_rojo(page) == ["pct"], "deja encenderla sin decir cuánto")
    if vista == "quincena-guardada":
        espera(page.evaluate("reglaAsi('2027-07').quincena === 0 && reglaAsi('2027-08').quincena === 40"), "cambia un mes anterior")


def verificar_adelanto_caja(v, page, fallas):
    """H-22: firma quien recibe, sale una sola vez y no con menos dinero, sin internet o a uno mismo."""
    if "pos-caja.html" not in page.url:
        return
    vista, espera = _espera(page, fallas)
    if vista == "mi-caja":
        espera(page.locator(".adel").count() == 0, "ofrece un adelanto que no hay")
    if vista == "adelanto":
        page.click(".adel")
        for _ in range(6):
            page.keyboard.press("0")
        espera("PIN incorrecto" in _t(page, ".pide"), "acepta un PIN malo")
        for n in "123456":
            page.keyboard.press(n)
        espera("Entrega S/ 300.00 a Diego" in _t(page, ".hecho") and page.locator(".adel").count() == 0, "no se entrega o se puede entregar otra vez")
        espera("Salió S/ 300.00" in _t(page, ".hoy"), "no queda en los movimientos de la caja")
        page.click("[data-acc=cerrar]")
        page.click("[data-foco='20000']")
        for _ in "11":
            page.keyboard.press("1")
        page.click(".sigue")
        espera("salieron S/ 340.00" in _t(page, ".pagos"), "el cierre no cuenta lo entregado")
    if vista in ("adelanto-no-alcanza", "adelanto-es-mio", "adelanto-sin-internet"):
        page.click("[data-acc=cerrar-dlg]")
        page.click(".adel")
        espera(page.locator(".dialog .ptos").count() == 0 and page.locator(".dialog").count() == 1, "deja entregarlo")


def main():
    elige = sys.argv[1] if len(sys.argv) > 1 else ""
    comun.PANTALLAS = {
        f"{html}?vista={x}": tam
        for html, (js, tam, solo) in PANTALLAS.items()
        for x in vistas(js)
        if re.search(solo, x) and re.search(elige, f"{html}?vista={x}")
    }
    antes = comun.verificar_venta

    def con_adelantos(page, fallas):
        antes(page, fallas)
        probar(comun, page, fallas)

    comun.verificar_venta = con_adelantos
    return comun.main()


if __name__ == "__main__":
    sys.exit(main())
