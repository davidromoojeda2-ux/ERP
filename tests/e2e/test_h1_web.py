"""H1-10: ingreso, Inicio y cierre de sesión en la web, con el servidor, Keycloak y las bases reales."""
import json
import re
import time

import pytest
from playwright.sync_api import expect

from conftest import RAIZ, escribir, mensaje_de_rechazo

AXE = RAIZ / "web" / "node_modules" / "axe-core" / "axe.min.js"
REGLAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]
TEXTOS = json.loads((RAIZ / "web/projects/erp-admin/src/i18n/es-PE.json").read_text(encoding="utf-8"))
CAPTURAS = RAIZ / "test-results" / "h1-10"
PERSONAS = ("Ana Torres", "Luis Rojas", "Rocío Salinas", "Miraflores", "San Isidro", "Surco")


def pagina_de_ingreso(erp):
    expect(erp.locator("#kc-login")).to_be_visible()
    texto = erp.inner_text("body")
    assert not [p for p in PERSONAS if p in texto]


def ingresar(keycloak, erp, usuario):
    erp.goto("/")
    pagina_de_ingreso(erp)
    escribir(erp, usuario, keycloak.clave(usuario))
    expect(erp.get_by_role("heading", level=1)).to_contain_text("Hola")


def sucursales(erp):
    return [x.strip() for x in erp.get_by_role("main").get_by_role("listitem").all_inner_texts()]


def cerrar(erp):
    erp.get_by_role("button", name=TEXTOS["session"]["close"]).click()
    pagina_de_ingreso(erp)


def revisar_accesibilidad(erp, nombre):
    """Sin faltas de WCAG 2.2 AA ni contenido que se salga, en escritorio y en un celular (RNF-13)."""
    erp.add_script_tag(path=str(AXE))
    for ancho, alto in ((1440, 900), (320, 640)):
        erp.set_viewport_size({"width": ancho, "height": alto})
        faltas = erp.evaluate("reglas => axe.run({ runOnly: reglas })", REGLAS)["violations"]
        assert not [(f["id"], [n["target"] for n in f["nodes"]]) for f in faltas]
        assert not erp.evaluate("document.documentElement.scrollWidth > innerWidth")
        CAPTURAS.mkdir(parents=True, exist_ok=True)
        erp.screenshot(path=CAPTURAS / f"{nombre}-{ancho}.png")


@pytest.mark.parametrize("ruta", ["/", "/ventas/123", "/ingreso"])
def test_H1_E1_sin_sesion_toda_direccion_pide_ingresar(erp, ruta):
    erp.goto(ruta)
    pagina_de_ingreso(erp)


def test_H1_E2_ana_ve_su_nombre_y_sus_sucursales(keycloak, erp):
    errores = []
    ingresar(keycloak, erp, "ana")
    erp.on("console", lambda m: errores.append(m.text) if m.type in ("error", "warning") else None)
    erp.on("pageerror", lambda e: errores.append(str(e)))
    erp.reload()
    expect(erp.get_by_role("heading", level=1)).to_have_text("Hola, Ana Torres")
    assert sucursales(erp) == ["Miraflores", "San Isidro"]
    assert not errores
    assert erp.title() == TEXTOS["home"]["tab"]
    # El navegador solo conserva el token CSRF (ADR-004)
    assert erp.evaluate("[localStorage.length, sessionStorage.length]") == [0, 0]
    assert erp.evaluate("document.cookie.split('; ').map(c => c.split('=')[0])") == ["XSRF-TOKEN"]
    revisar_accesibilidad(erp, "inicio")


def test_H1_E3_mismo_mensaje_y_nadie_ingresa(erp):
    mensajes = []
    for usuario in ("nadie", "luis"):
        erp.goto("/")
        pagina_de_ingreso(erp)
        mensajes.append(mensaje_de_rechazo(erp, usuario))
    assert mensajes[0] and mensajes[0] == mensajes[1]
    erp.goto("/")
    pagina_de_ingreso(erp)


def test_H1_E4_luis_ve_solo_miraflores(keycloak, erp):
    ingresar(keycloak, erp, "luis")
    expect(erp.get_by_role("heading", level=1)).to_have_text("Hola, Luis Rojas")
    assert sucursales(erp) == ["Miraflores"]


def test_H1_E6_rocio_lee_que_avise_al_administrador(keycloak, erp):
    ingresar(keycloak, erp, "rocio")
    expect(erp.get_by_text(TEXTOS["home"]["noBranches"]["heading"])).to_be_visible()
    expect(erp.get_by_text(TEXTOS["home"]["noBranches"]["message"])).to_be_visible()
    assert sucursales(erp) == []
    revisar_accesibilidad(erp, "sin-sucursal")


def terminar_sesion(erp):
    """Terminan la del ERP y la de Keycloak; si quedara esa, Keycloak pediría confirmar (research R5)."""
    erp.context.clear_cookies(name=re.compile("^(?!XSRF-TOKEN$)"))


def anotar_si_vuelve_guardada(erp):
    erp.evaluate("addEventListener('pageshow', e => { if (e.persisted) sessionStorage.setItem('guardada', 'si'); })")


def anotado(erp, clave):
    """Lo que una página anterior dejó anotado en esta pestaña; se lee desde otra página del ERP."""
    erp.goto("/ingreso?error=SESSION_EXPIRED")
    return erp.evaluate("clave => sessionStorage.getItem(clave)", clave)


def test_H1_E13_tras_cerrar_atras_y_recargar_piden_la_contrasena(keycloak, erp_real):
    erp = erp_real
    ingresar(keycloak, erp, "ana")
    cerrar(erp)
    erp.go_back(wait_until="commit")
    pagina_de_ingreso(erp)
    erp.reload()
    pagina_de_ingreso(erp)
    erp.goto("/")
    pagina_de_ingreso(erp)
    assert erp.input_value("#username") == ""
    # En el mismo navegador, Luis ve solo lo suyo
    ingresar(keycloak, erp, "luis")
    assert sucursales(erp) == ["Miraflores"]


def test_H1_E13_atras_hacia_una_pagina_guardada_la_vuelve_a_comprobar(keycloak, erp_real):
    """Ana deja Inicio abierto y sale a otro sitio; mientras tanto su sesión termina."""
    erp = erp_real
    ingresar(keycloak, erp, "ana")
    anotar_si_vuelve_guardada(erp)
    erp.goto(f"{keycloak.url}/realms/techstore")
    erp.context.clear_cookies()
    erp.go_back(wait_until="commit")
    pagina_de_ingreso(erp)
    # Sin esto la prueba pasaría aunque el navegador no guarde la página
    assert anotado(erp, "guardada") == "si"


def test_H1_E13_cerrar_en_una_pestana_quita_los_datos_de_las_demas(keycloak, erp):
    ingresar(keycloak, erp, "ana")
    otra = erp.context.new_page()
    otra.goto("/")
    expect(otra.get_by_role("heading", level=1)).to_have_text("Hola, Ana Torres")
    cerrar(erp)
    pagina_de_ingreso(otra)


def test_H1_E13_cerrar_una_sesion_que_ya_termino_no_devuelve_los_datos(keycloak, erp):
    ingresar(keycloak, erp, "ana")
    otra = erp.context.new_page()
    otra.goto("/")
    expect(otra.get_by_role("heading", level=1)).to_have_text("Hola, Ana Torres")
    terminar_sesion(erp)
    # Con el servidor lento se nota si los datos reaparecen mientras la página se va
    erp.route("**/oauth2/start", lambda ruta: (time.sleep(1.5), ruta.continue_()))
    erp.evaluate("""() => {
        sessionStorage.setItem('vistas', '0');
        addEventListener('click', () => setTimeout(() => new MutationObserver(() => {
            if (document.body.innerText.includes('Ana Torres')) sessionStorage.setItem('vistas', '1');
        }).observe(document.body, { subtree: true, childList: true, characterData: true }), 0), { once: true });
    }""")
    cerrar(erp)
    pagina_de_ingreso(otra)
    assert anotado(erp, "vistas") == "0"


def test_H1_E13_si_se_pierde_la_respuesta_del_cierre_los_datos_se_vuelven_a_comprobar(keycloak, erp):
    ingresar(keycloak, erp, "ana")
    erp.route("**/api/logout", lambda ruta: ruta.abort())
    erp.get_by_role("button", name=TEXTOS["session"]["close"]).click()
    expect(erp.get_by_role("alert")).to_contain_text(TEXTOS["session"]["closeFailed"]["heading"])
    assert "Ana Torres" not in erp.inner_text("body")
    terminar_sesion(erp)
    erp.get_by_role("button", name=TEXTOS["session"]["keepOpen"]).click()
    pagina_de_ingreso(erp)


def test_FR_010_servidor_caido_y_reintentar(keycloak, erp, servidor):
    ingresar(keycloak, erp, "ana")
    servidor.detener()
    try:
        erp.reload()
        expect(erp.get_by_role("alert")).to_contain_text(TEXTOS["failures"]["unreachable"]["heading"])
        assert "Ana Torres" not in erp.inner_text("body")
        revisar_accesibilidad(erp, "servidor-caido")
        # Cerrar tampoco se puede: lo dice en vez de aparentar que cerró
        erp.get_by_role("button", name=TEXTOS["session"]["close"]).click()
        expect(erp.get_by_role("alert")).to_contain_text(TEXTOS["session"]["closeFailed"]["heading"])
        revisar_accesibilidad(erp, "cierre-fallido")
        erp.get_by_role("button", name=TEXTOS["session"]["keepOpen"]).click()
        expect(erp.get_by_role("alert")).to_contain_text(TEXTOS["failures"]["unreachable"]["heading"])
    finally:
        servidor.iniciar()
    erp.get_by_role("button", name=TEXTOS["failures"]["retry"]).click()
    # La sesión vive en MongoDB: sigue valiendo tras reiniciar el servidor
    expect(erp.get_by_role("heading", level=1)).to_have_text("Hola, Ana Torres")
    assert sucursales(erp) == ["Miraflores", "San Isidro"]


def test_una_cuenta_que_no_esta_en_el_erp_no_ve_datos(keycloak, erp):
    erp.goto("/")
    escribir(erp, "solo-keycloak", keycloak.clave("solo-keycloak"))
    expect(erp.get_by_role("alert")).to_contain_text(TEXTOS["session"]["notices"]["NO_ACCESS"]["heading"])
    assert erp.url.endswith("/ingreso?error=NO_ACCESS")
    revisar_accesibilidad(erp, "sin-acceso")
