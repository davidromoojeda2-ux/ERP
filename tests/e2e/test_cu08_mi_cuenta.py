"""CU-08, Parte B: la cuenta propia (specs/009, T085 y T117). «Olvidé mi contraseña» va sin correo (CU-08-E57)."""
import re

import pytest
from playwright.sync_api import expect

from conftest import escribir, pagina_erp
from test_cu19_cuentas import (TEXTOS, celular, crear, datos_de_la_app, entrar_a_la_app, estrenar,  # noqa: F401
                               ingreso_limpio, la_app_queda_fuera, la_web_queda_fuera, otra)
from test_cu19_ingreso import (INCORRECTO, bloqueo, clave_manual, codigo, equivocado, esperar_codigo_nuevo,
                               pausa, secreto_elena, teclear)  # noqa: F401 (fixtures)
from test_cu19_menu import titulo as titulo_erp
from test_cu19_usuarios import entrar_elena
from test_h1_keycloak import APP, WEB, clave_admin, direccion, escuchar_vuelta, ingresar, pedir
from test_h1_pagina_ingreso import RECHAZO, ingreso, rechazar, revisar  # noqa: F401  (ingreso es un fixture)
from test_h1_web import cerrar, pagina_de_ingreso, revisar_accesibilidad

CUENTA = TEXTOS["account"]
PARA_ENTRAR, CAMBIOS, ERRORES = CUENTA["signIn"], CUENTA["back"]["changes"], CUENTA["errors"]
PRIMERA, SEGUNDA = "mesa-cable-lima-sol-74", "lampara-rio-verde-31"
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


# ---------- Mi cuenta en la web, con el servidor real (T117) ----------

def ir_con_teclado(pagina, elemento):
    """Tabulador hasta llegar, como quien no usa el ratón. Lo que tiene el foco se debe ver."""
    expect(elemento).to_be_visible()
    for _ in range(60):
        if elemento.evaluate("e => e === document.activeElement"):
            assert elemento.evaluate("e => e.matches(':focus-visible')")
            return elemento
        pagina.keyboard.press("Tab")
    raise AssertionError(f"Con el tabulador no se llega a {elemento}")


def pulsar(pagina, elemento, tecla="Enter"):
    ir_con_teclado(pagina, elemento)
    pagina.keyboard.press(tecla)


def boton(zona, nombre):
    return zona.get_by_role("button", name=nombre, exact=True)


def pide_codigo(pagina):
    return pagina.get_by_role("switch", name=PARA_ENTRAR["code"])


def aviso(pagina, texto):
    expect(titulo_erp(pagina)).to_have_text(CUENTA["title"])
    expect(pagina.locator("ts-toaster")).to_have_text(texto)
    # La dirección de regreso no queda en el historial ni enseña nada de Keycloak
    assert re.search(r"/mi-cuenta$", pagina.url)


def abrir_mi_cuenta(pagina):
    pulsar(pagina, pagina.get_by_role("navigation").get_by_role("link", name=CUENTA["title"]))
    expect(titulo_erp(pagina)).to_have_text(CUENTA["title"])
    expect(boton(pagina, PARA_ENTRAR["changePassword"])).to_be_visible()


def dice_contrasena(pagina, clave):
    """La casilla ya tiene el foco. Si falla, la contraseña no sale en la salida."""
    __tracebackhide__ = True
    expect(pagina.locator("#password")).to_be_focused()
    pagina.keyboard.type(clave)
    pagina.keyboard.press("Enter")


def pedir_cambio(pagina):
    pulsar(pagina, boton(pagina, PARA_ENTRAR["changePassword"]))
    expect(titulo(pagina)).to_have_text("Escribe tu contraseña actual")


def crear_contrasena(pagina, clave):
    expect(titulo(pagina)).to_have_text("Crea tu contraseña nueva")
    expect(pagina.locator("#password-new")).to_be_focused()
    pagina.keyboard.type(clave)
    pagina.keyboard.press("Tab")
    pagina.keyboard.type(clave)
    pagina.keyboard.press("Enter")


def entra(pagina, usuario, clave, nombre):
    ingreso_limpio(pagina)
    escribir(pagina, usuario, clave)
    expect(titulo_erp(pagina)).to_have_text(f"Hola, {nombre}")


@pytest.fixture
def administradora(chromium_erp):
    """El navegador de Elena, que crea a la persona de la prueba."""
    yield from pagina_erp(chromium_erp)


@pytest.fixture
def persona(keycloak, administradora, erp, secreto_elena):  # noqa: F811
    """Alguien nuevo por prueba, ya dentro: nadie más usa su contraseña ni su bloqueo."""
    def nueva(nombre):
        entrar_elena(keycloak, administradora, secreto_elena)
        usuario, temporal = crear(administradora, nombre)
        estrenar(erp, usuario, temporal, nombre)
        return usuario
    return nueva


def test_CU08_E34_ve_sus_perfiles_modulos_y_limites_y_no_los_cambia(keycloak, erp):
    erp.goto("/")
    pagina_de_ingreso(erp)
    escribir(erp, "ana", keycloak.clave("ana"))
    expect(titulo_erp(erp)).to_have_text("Hola, Ana Torres")
    abrir_mi_cuenta(erp)
    principal = erp.get_by_role("main")
    expect(principal.get_by_role("heading", name="Ana Torres")).to_be_visible()
    cuenta = erp.evaluate("fetch('/api/me/account').then(r => r.json())")
    acceso = erp.evaluate("fetch('/api/me/authorization').then(r => r.json())")
    filas = principal.get_by_role("list", name=CUENTA["access"]["profiles"]).get_by_role("listitem")
    expect(filas).to_have_count(len(cuenta["profiles"]))
    for fila, perfil in zip(filas.all(), cuenta["profiles"]):
        expect(fila).to_contain_text(perfil["name"])
        for sucursal in perfil["branches"]:
            expect(fila).to_contain_text(sucursal)
    for modulo in acceso["modules"]:
        expect(principal).to_contain_text(modulo["name"])
    # Solo lee: lo único que se puede tocar es lo de «Para entrar» y cerrar sesión
    nombres = [b.get_attribute("aria-label") or b.inner_text() for b in principal.get_by_role("button").all()]
    assert set(nombres) == {TEXTOS["session"]["close"], PARA_ENTRAR["changePassword"]}
    expect(principal.get_by_role("textbox")).to_have_count(0)
    assert "PIN" not in erp.inner_text("body")
    revisar_accesibilidad(erp, "cu-08-mi-cuenta")


def test_CU08_E35_y_E37_cambia_su_contrasena_y_se_cierran_sus_otras_sesiones(
        keycloak, servidor, persona, erp, otra, celular):  # noqa: F811
    marta = "Marta Salas"
    usuario = persona(marta)
    entra(otra, usuario, PRIMERA, marta)
    app = entrar_a_la_app(keycloak, celular, usuario)
    assert datos_de_la_app(servidor, app)[0] == 200

    abrir_mi_cuenta(erp)
    pedir_cambio(erp)
    revisar(erp, "cu-08-contrasena-actual")
    erp.set_viewport_size({"width": 1440, "height": 900})
    dice_contrasena(erp, PRIMERA)

    # CU-08-E37: ve qué regla falta y no puede guardar
    expect(titulo(erp)).to_have_text("Crea tu contraseña nueva")
    nueva, repetida = erp.locator("#password-new"), erp.locator("#password-confirm")
    guardar, reglas = erp.locator("#kc-update-password"), erp.locator("[data-regla]")
    casos = (("corta1", "corta1", ["largo"]), (f"{usuario}-2027", f"{usuario}-2027", ["usuario"]),
             (SEGUNDA, SEGUNDA[:-1], ["igual"]))
    for una, dos, faltan in casos:
        nueva.fill(una)
        repetida.fill(dos)
        assert [r.get_attribute("data-regla") for r in reglas.all()
                if "ok" not in (r.get_attribute("class") or "").split()] == faltan
        expect(guardar).to_be_disabled()
    revisar(erp, "cu-08-contrasena-nueva")
    erp.set_viewport_size({"width": 1440, "height": 900})
    nueva.fill("")
    repetida.fill("")
    nueva.focus()
    crear_contrasena(erp, SEGUNDA)

    # CU-08-E35: sigue dentro; lo demás se cierra y la anterior ya no sirve
    aviso(erp, CAMBIOS["PASSWORD_CHANGED"])
    la_web_queda_fuera(otra, marta)
    la_app_queda_fuera(keycloak, servidor, app)
    ingreso_limpio(otra)
    escribir(otra, usuario, PRIMERA)
    expect(otra.locator("#input-error")).to_have_text(RECHAZO)
    entra(otra, usuario, SEGUNDA, marta)
    erp.reload()
    expect(boton(erp, PARA_ENTRAR["changePassword"])).to_be_visible()


def test_CU08_E36_la_actual_equivocada_no_cambia_nada_y_cuenta_para_el_bloqueo(
        keycloak, persona, erp, otra):  # noqa: F811
    nora = "Nora Vega"
    usuario = persona(nora)
    abrir_mi_cuenta(erp)

    pedir_cambio(erp)
    dice_contrasena(erp, "equivocada-123")
    expect(erp.get_by_role("alert")).to_have_text("Esa no es tu contraseña actual.")
    revisar(erp, "cu-08-contrasena-actual-error")
    erp.set_viewport_size({"width": 1440, "height": 900})
    # Cancelar vuelve a Mi cuenta: no dice que algo cambió
    pulsar(erp, erp.get_by_role("link", name="Cancelar"))
    expect(titulo_erp(erp)).to_have_text(CUENTA["title"])
    expect(erp.locator("ts-toaster")).to_be_empty()

    pedir_cambio(erp)
    for _ in range(4):
        pausa(erp)
        with erp.expect_navigation():
            dice_contrasena(erp, "equivocada-123")
    _, cuenta = pedir(f"{keycloak.url}/admin/realms/techstore/users?username={usuario}&exact=true",
                      token=clave_admin(keycloak))
    _, estado = pedir(bloqueo(keycloak, cuenta[0]["id"]), token=clave_admin(keycloak))
    assert (estado["numFailures"], estado["disabled"]) == (5, True)
    # Con el bloqueo no entra ni con la buena, desde ningún navegador
    ingreso_limpio(otra)
    escribir(otra, usuario, PRIMERA)
    expect(otra.locator("#kc-login")).to_be_visible()
    assert nora not in otra.inner_text("body")


def conectar_celular(pagina, encabezado):
    expect(titulo(pagina)).to_have_text(encabezado)
    secreto = clave_manual(pagina)
    esperar_codigo_nuevo()
    teclear(pagina, codigo(secreto))
    pagina.keyboard.press("Enter")
    return secreto


def entra_con_codigo(pagina, usuario, clave, secreto, nombre):
    ingreso_limpio(pagina)
    escribir(pagina, usuario, clave)
    expect(titulo(pagina)).to_have_text("Escribe tu código")
    esperar_codigo_nuevo()
    teclear(pagina, codigo(secreto))
    pagina.keyboard.press("Enter")
    expect(titulo_erp(pagina)).to_have_text(f"Hola, {nombre}")


def ventana_del_codigo(pagina, texto, numeros):
    """La casilla de seis números de Mi cuenta, solo con teclado."""
    dialogo = pagina.get_by_role("dialog", name=texto["heading"])
    expect(dialogo).to_be_visible()
    ir_con_teclado(pagina, dialogo.get_by_label(CUENTA["codeForm"]["label"]))
    pagina.keyboard.press("Control+A")
    pagina.keyboard.type(numeros)
    pagina.keyboard.press("Enter")
    return dialogo


def test_CU08_E38_E39_y_E40_enciende_cambia_y_apaga_el_codigo_de_su_celular(
        keycloak, persona, erp, otra):  # noqa: F811
    marco = "Marco Díaz"
    usuario = persona(marco)
    abrir_mi_cuenta(erp)

    # CU-08-E40: si no lo conecta, sigue apagado
    expect(pide_codigo(erp)).not_to_be_checked()
    pulsar(erp, pide_codigo(erp), "Space")
    expect(titulo(erp)).to_have_text("Conecta tu celular")
    revisar(erp, "cu-08-celular-encender")
    erp.set_viewport_size({"width": 1440, "height": 900})
    pulsar(erp, erp.get_by_role("button", name="Cancelar"))
    expect(titulo_erp(erp)).to_have_text(CUENTA["title"])
    expect(pide_codigo(erp)).not_to_be_checked()

    pulsar(erp, pide_codigo(erp), "Space")
    primero = conectar_celular(erp, "Conecta tu celular")
    aviso(erp, CAMBIOS["PHONE_CONNECTED"])
    expect(pide_codigo(erp)).to_be_checked()
    # Se lo piden desde su próximo ingreso
    entra_con_codigo(otra, usuario, PRIMERA, primero, marco)

    # CU-08-E39: escribe un código del anterior y sale antes de conectar el nuevo
    pulsar(erp, boton(erp, PARA_ENTRAR["changePhone"]))
    dialogo = ventana_del_codigo(erp, CUENTA["changePhone"], equivocado(primero))
    expect(dialogo.get_by_text(ERRORES["PHONE_CODE_INVALID"])).to_be_visible()
    revisar_accesibilidad(erp, "cu-08-celular-codigo-error")
    erp.set_viewport_size({"width": 1440, "height": 900})
    esperar_codigo_nuevo()
    ventana_del_codigo(erp, CUENTA["changePhone"], codigo(primero))
    expect(titulo(erp)).to_have_text("Conecta tu celular nuevo")
    revisar(erp, "cu-08-celular-nuevo")
    erp.set_viewport_size({"width": 1440, "height": 900})
    pulsar(erp, erp.get_by_role("button", name="Cancelar"))
    expect(titulo_erp(erp)).to_have_text(CUENTA["title"])
    entra_con_codigo(otra, usuario, PRIMERA, primero, marco)

    # CU-08-E38: ahora sí lo conecta; el anterior deja de servir y la otra sesión se cierra
    pulsar(erp, boton(erp, PARA_ENTRAR["changePhone"]))
    esperar_codigo_nuevo()
    ventana_del_codigo(erp, CUENTA["changePhone"], codigo(primero))
    segundo = conectar_celular(erp, "Conecta tu celular nuevo")
    aviso(erp, CAMBIOS["PHONE_CHANGED"])
    la_web_queda_fuera(otra, marco)
    ingreso_limpio(otra)
    escribir(otra, usuario, PRIMERA)
    esperar_codigo_nuevo()
    teclear(otra, codigo(primero))
    otra.keyboard.press("Enter")
    expect(otra.get_by_role("alert")).to_have_text(INCORRECTO)
    entra_con_codigo(otra, usuario, PRIMERA, segundo, marco)

    # CU-08-E35: quien usa el código también lo escribe para cambiar su contraseña
    pedir_cambio(erp)
    dice_contrasena(erp, PRIMERA)
    expect(titulo(erp)).to_have_text("Escribe tu código")
    esperar_codigo_nuevo()
    teclear(erp, codigo(segundo))
    erp.keyboard.press("Enter")
    crear_contrasena(erp, SEGUNDA)
    aviso(erp, CAMBIOS["PASSWORD_CHANGED"])

    # CU-08-E40: apagarlo pide un código bueno; el próximo ingreso ya no lo pide
    pulsar(erp, pide_codigo(erp), "Space")
    expect(erp.get_by_role("dialog", name=CUENTA["turnOff"]["heading"])).to_be_visible()
    expect(pide_codigo(erp)).to_be_checked()
    esperar_codigo_nuevo()
    dialogo = ventana_del_codigo(erp, CUENTA["turnOff"], codigo(segundo))
    expect(dialogo).to_be_hidden()
    expect(erp.locator("ts-toaster")).to_have_text(CUENTA["turnOff"]["done"])
    expect(pide_codigo(erp)).not_to_be_checked()
    entra(otra, usuario, SEGUNDA, marco)


def test_CU08_E41_y_E56_a_quien_esta_obligada_se_lo_piden_siempre(keycloak, erp, secreto_elena):  # noqa: F811
    entrar_elena(keycloak, erp, secreto_elena)
    abrir_mi_cuenta(erp)
    expect(pide_codigo(erp)).to_be_checked()
    expect(pide_codigo(erp)).to_be_disabled()
    expect(erp.get_by_text(PARA_ENTRAR["codeRequired"])).to_be_visible()
    # Enviado a mano, también se rechaza
    esperar_codigo_nuevo()
    estado, cuerpo = erp.evaluate("""async code => {
        const token = decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)[1]);
        const r = await fetch('/api/me/phone/disconnect', { method: 'POST', body: JSON.stringify({ code }),
            headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': token } });
        return [r.status, await r.json()];
    }""", codigo(secreto_elena))
    assert (estado, cuerpo["code"]) == (409, "PHONE_REQUIRED")

    # CU-08-E56: en el mismo navegador, minutos después, otra vez las dos cosas
    cerrar(erp)
    assert erp.locator("#username").input_value() == ""
    escribir(erp, "elena", keycloak.clave("elena"))
    expect(titulo(erp)).to_have_text("Escribe tu código")
    texto = erp.inner_text("body").lower()
    assert not [x for x in ("recordar", "confiar", "7 días", "no pedir") if x in texto]
    expect(erp.get_by_role("checkbox")).to_have_count(0)
    expect(erp.get_by_role("switch")).to_have_count(0)
