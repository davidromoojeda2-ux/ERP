"""CU-08, Parte B: la cuenta propia. Por ahora, «Olvidé mi contraseña» sin correo (CU-08-E57, specs/009, T085)."""
import pytest
from playwright.sync_api import expect

from test_h1_keycloak import APP, WEB, direccion, escuchar_vuelta, ingresar
from test_h1_pagina_ingreso import ingreso, rechazar, revisar  # noqa: F401  (ingreso es un fixture)

PIDE = "Pide a tu administrador una contraseña temporal"


def enlace(pagina):
    """Hay uno al lado de «Mostrar contraseña» y otro bajo el botón, para el celular: solo se ve uno."""
    return pagina.get_by_role("link", name="Olvidé mi contraseña")


def titulo(pagina):
    return pagina.get_by_role("heading", level=1)


def test_CU08_E57_dice_a_quien_pedir_una_temporal(ingreso):
    pedidos = []
    ingreso.on("request", lambda r: pedidos.append(r.url))
    enlace(ingreso).click()
    expect(titulo(ingreso)).to_have_text(PIDE)
    # El lector de pantalla lee la vista nueva
    expect(titulo(ingreso)).to_be_focused()
    expect(ingreso.get_by_text("Con ella entras y creas la tuya.")).to_be_visible()
    # Ni enlace por correo ni usuario que escribir
    expect(ingreso.get_by_text("Enviar enlace")).to_have_count(0)
    expect(ingreso.get_by_role("textbox")).to_have_count(0)
    expect(ingreso.get_by_role("button")).to_have_count(0)
    # Se muestra sin preguntar nada al servidor
    assert not pedidos
    revisar(ingreso, "olvide")


def test_CU08_E57_es_igual_para_todas_las_personas(keycloak, ingreso):
    vistas = []
    for usuario in ("ana", "pedro", "nadie"):
        ingreso.goto(direccion(keycloak, WEB))
        rechazar(ingreso, usuario)
        enlace(ingreso).click()
        expect(titulo(ingreso)).to_have_text(PIDE)
        vistas.append(ingreso.get_by_role("main").inner_text())
    assert len(set(vistas)) == 1


@pytest.mark.parametrize("como", ["Volver", "Atrás"])
def test_CU08_E57_se_regresa_al_ingreso(ingreso, como):
    ingreso.fill("#username", "ana")
    enlace(ingreso).click()
    expect(titulo(ingreso)).to_have_text(PIDE)
    if como == "Volver":
        ingreso.get_by_role("link", name="Volver").click()
        expect(ingreso.get_by_label("Usuario")).to_be_focused()
    else:
        ingreso.go_back()
    expect(titulo(ingreso)).to_have_text("Inicia sesión")
    expect(ingreso.get_by_label("Usuario")).to_have_value("ana")


def test_CU08_E57_solo_con_el_teclado(ingreso):
    enlace(ingreso).focus()
    ingreso.keyboard.press("Enter")
    expect(titulo(ingreso)).to_be_focused()
    ingreso.keyboard.press("Tab")
    volver = ingreso.get_by_role("link", name="Volver")
    expect(volver).to_be_focused()
    expect(volver).to_have_css("outline-style", "solid")
    # Gris, como el botón secundario del dibujo
    expect(volver).to_have_css("background-color", "rgb(230, 230, 231)")
    ingreso.keyboard.press("Enter")
    expect(ingreso.get_by_label("Usuario")).to_be_focused()


def test_CU08_E57_en_el_celular_desde_la_app(keycloak, pagina):
    """La app abre esta misma página: el enlace va bajo el botón y se toca con el dedo (prototipo app-acceso.html)."""
    pagina.set_viewport_size({"width": 412, "height": 915})
    pagina.goto(direccion(keycloak, APP))
    expect(enlace(pagina)).to_have_count(1)
    boton, abajo = pagina.locator("#kc-login").bounding_box(), enlace(pagina).bounding_box()
    assert abajo["y"] >= boton["y"] + boton["height"]
    assert abajo["height"] >= 48 and abajo["y"] + abajo["height"] < 915
    enlace(pagina).click()
    expect(titulo(pagina)).to_have_text(PIDE)
    expect(pagina.get_by_text("Tech Solutions", exact=True).locator("visible=true")).to_have_count(1)
    volver = pagina.get_by_role("link", name="Volver").bounding_box()
    assert volver["height"] >= 48 and volver["width"] > 340


def test_CU08_E57_sin_javascript(keycloak, chromium):
    contexto = chromium.new_context(java_script_enabled=False)
    try:
        pagina = contexto.new_page()
        pagina.goto(direccion(keycloak, WEB))
        enlace(pagina).click()
        expect(titulo(pagina)).to_have_text(PIDE)
        pagina.get_by_role("link", name="Volver").click()
        expect(titulo(pagina)).to_have_text("Inicia sesión")
    finally:
        contexto.close()


def test_CU08_E57_quien_ya_ingreso_vuelve_a_su_contrasena(keycloak, ingreso):
    """Keycloak ya sabe quién es y solo pide la contraseña."""
    ingresar(keycloak, ingreso, WEB, "ana")
    escuchar_vuelta(ingreso, WEB)
    ingreso.goto(direccion(keycloak, WEB))
    enlace(ingreso).click()
    expect(titulo(ingreso)).to_have_text(PIDE)
    ingreso.get_by_role("link", name="Volver").click()
    expect(ingreso.get_by_label("Contraseña", exact=True)).to_be_focused()
