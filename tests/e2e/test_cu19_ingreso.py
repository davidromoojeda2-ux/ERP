"""CU-19, historia 5: conectar el celular y escribir su código para entrar (specs/007, T037 y T038)."""
import base64
import hashlib
import hmac
import json
import struct
import time

import pytest
from playwright.sync_api import expect

from conftest import KEYCLOAK, escribir, sql
from test_cu19_menu import titulo
from test_h1_pagina_ingreso import RECHAZO, ingreso, revisar  # noqa: F401  (ingreso es un fixture)
from test_h1_keycloak import WEB, clave_admin, direccion, escuchar_vuelta, esperar, leer, pedir, sub, tokens
from test_h1_web import cerrar, pagina_de_ingreso

INCORRECTO = "Código incorrecto. Espera el siguiente."
BEATRIZ = "01940000-0000-7000-8000-000000000006"


def codigo(secreto, momento=None):
    """El código que mostraría la app del celular (RFC 6238: 6 números, 30 segundos)."""
    firma = hmac.new(secreto, struct.pack(">Q", int(momento or time.time()) // 30), hashlib.sha1).digest()
    inicio = firma[-1] & 15
    return f"{(int.from_bytes(firma[inicio:inicio + 4], 'big') & 0x7FFFFFFF) % 1_000_000:06d}"


def equivocado(secreto):
    cercanos = {codigo(secreto, time.time() + salto) for salto in (-60, -30, 0, 30, 60)}
    return next(c for c in ("111111", "222222", "333333", "444444", "555555", "666666") if c not in cercanos)


def pausa(pagina):
    """Como una persona. Dos fallos en menos de un segundo bloquean por 60 segundos, por otra regla de Keycloak."""
    pagina.wait_for_timeout(1200)


def esperar_codigo_nuevo(margen=8):
    """Cada código sirve una vez: empieza uno nuevo, con tiempo para escribirlo."""
    time.sleep(30 - time.time() % 30 + 1)
    assert 30 - time.time() % 30 > margen


def bloqueo(keycloak, cuenta):
    return f"{keycloak.url}/admin/realms/techstore/attack-detection/brute-force/users/{cuenta}"


def bloqueo_elena(keycloak):
    return bloqueo(keycloak, sub("206"))


@pytest.fixture
def secreto_elena(keycloak):
    """Sin fallos de otra prueba."""
    borrar(bloqueo_elena(keycloak), clave_admin(keycloak))
    yield keycloak.valores()["TECHSTORE_ELENA_OTP_SECRET"].encode()
    print("Intentos de elena:", pedir(bloqueo_elena(keycloak), token=clave_admin(keycloak)))
    borrar(bloqueo_elena(keycloak), clave_admin(keycloak))


@pytest.fixture
def beatriz_sin_celular(keycloak):
    """Beatriz vuelve a estar por conectar su celular, en Keycloak y en el ERP."""
    base, clave = f"{keycloak.url}/admin/realms/techstore/users/{sub('207')}", clave_admin(keycloak)
    _, credenciales = pedir(f"{base}/credentials", token=clave)
    for c in credenciales:
        if c["type"] == "otp":
            borrar(f"{base}/credentials/{c['id']}", clave)
    yield


def borrar(url, clave):
    import urllib.request
    solicitud = urllib.request.Request(url, method="DELETE", headers={"Authorization": f"Bearer {clave}"})
    with urllib.request.urlopen(solicitud, timeout=30) as r:
        assert r.status == 204


def teclear(pagina, numeros):
    """Como una persona: solo teclado, desde la casilla que ya tiene el foco."""
    expect(pagina.get_by_label("Número 1 de 6")).to_be_focused()
    pagina.keyboard.type(numeros)


def clave_manual(pagina):
    """La clave que escribiría quien no puede escanear el cuadro."""
    pagina.get_by_role("link", name="No puedo escanearlo").click()
    texto = pagina.locator("#kc-totp-secret-key").inner_text().replace(" ", "")
    return base64.b32decode(texto + "=" * (-len(texto) % 8))


# ---------- Páginas de Keycloak ----------

def test_CU_19_E33_sin_celular_no_entra_hasta_conectarlo(keycloak, ingreso, beatriz_sin_celular):  # noqa: F811
    vueltas = escuchar_vuelta(ingreso, WEB)
    escribir(ingreso, "beatriz", keycloak.clave("beatriz"))
    expect(ingreso.get_by_role("heading", level=1)).to_have_text("Conecta tu celular")
    expect(ingreso.get_by_role("img", name="Código QR para conectar tu celular")).to_be_visible()
    expect(ingreso.get_by_role("alert")).to_have_count(0)
    expect(ingreso.get_by_role("status")).to_have_count(0)
    revisar(ingreso, "cu-19-conectar")
    ingreso.set_viewport_size({"width": 1440, "height": 900})

    secreto = clave_manual(ingreso)
    revisar(ingreso, "cu-19-conectar-clave")
    teclear(ingreso, equivocado(secreto))
    ingreso.keyboard.press("Enter")
    expect(ingreso.get_by_role("alert")).to_have_text(INCORRECTO)
    assert not vueltas
    revisar(ingreso, "cu-19-conectar-error")

    # Tras el error Keycloak conserva la clave: la persona no tiene que escanear otra vez
    teclear(ingreso, codigo(secreto))
    ingreso.get_by_role("button", name="Conectar").click()
    assert leer(tokens(keycloak, WEB, esperar(ingreso, vueltas))["id_token"])["sub"] == sub("207")


def test_CU_19_E34_pide_el_codigo_y_rechaza_uno_incorrecto_vencido_o_ya_usado(keycloak, ingreso, secreto_elena):  # noqa: F811
    vueltas = escuchar_vuelta(ingreso, WEB)
    escribir(ingreso, "elena", keycloak.clave("elena"))
    expect(ingreso.get_by_role("heading", level=1)).to_have_text("Escribe tu código")
    expect(ingreso.get_by_text("Cambia en")).to_be_visible()
    assert not vueltas
    revisar(ingreso, "cu-19-codigo")

    teclear(ingreso, equivocado(secreto_elena))
    ingreso.keyboard.press("Enter")
    expect(ingreso.get_by_role("alert")).to_have_text(INCORRECTO)
    expect(ingreso.get_by_label("Número 1 de 6")).to_have_attribute("aria-invalid", "true")
    revisar(ingreso, "cu-19-codigo-error")
    # Keycloak tolera el código anterior, por si el celular está un poco atrasado; más viejo, no
    pausa(ingreso)
    teclear(ingreso, codigo(secreto_elena, time.time() - 90))
    with ingreso.expect_navigation():
        ingreso.keyboard.press("Enter")
    expect(ingreso.get_by_role("alert")).to_have_text(INCORRECTO)
    assert not vueltas

    esperar_codigo_nuevo()
    usado = codigo(secreto_elena)
    teclear(ingreso, usado)
    ingreso.get_by_role("button", name="Entrar").click()
    assert "otp" in leer(tokens(keycloak, WEB, esperar(ingreso, vueltas))["id_token"])["amr"]

    # Quien lo vio por encima del hombro no puede repetirlo
    ingreso.context.clear_cookies()
    vueltas = escuchar_vuelta(ingreso, WEB)
    ingreso.goto(direccion(keycloak, WEB))
    escribir(ingreso, "elena", keycloak.clave("elena"))
    teclear(ingreso, usado)
    ingreso.keyboard.press("Enter")
    expect(ingreso.get_by_role("alert")).to_have_text(INCORRECTO)
    assert not vueltas


def espera(pagina):
    """El aviso del quinto fallo, en lugar del formulario."""
    expect(pagina.get_by_role("heading", level=1)).to_have_text("Espera 15 minutos")
    expect(pagina.get_by_text("Hubo 5 intentos fallidos en este navegador.")).to_be_visible()
    expect(pagina.locator("form")).to_have_count(0)
    expect(pagina.get_by_role("alert")).to_have_count(0)


def fallar(pagina, usuario, veces):
    for _ in range(veces):
        pausa(pagina)
        with pagina.expect_navigation():
            escribir(pagina, usuario, "equivocada-123")


@pytest.fixture
def sin_bloqueo(keycloak):
    """La cuenta que se bloquea a propósito queda libre para las demás pruebas."""
    yield
    borrar(bloqueo(keycloak, sub("205")), clave_admin(keycloak))


PAGINA_VENCIDA = """<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Vencida</title>
<script type="module" src="{tema}"></script></head><body><main class="paso">
<p class="aviso aviso--falla" role="alert"><span>Pasó mucho tiempo. Inicia sesión otra vez.</span></p>
<form id="kc-form-login" data-intento=""><input id="username"><button type="submit">Iniciar sesión</button></form>
</main></body></html>"""


def tema(pagina):
    return pagina.locator("script[src$='ingreso.js']").evaluate("e => e.src")


def test_CU_19_E38_al_quinto_fallo_dice_que_espere_exista_o_no_la_cuenta(keycloak, ingreso, sin_bloqueo):  # noqa: F811
    vueltas = escuchar_vuelta(ingreso, WEB)
    fallar(ingreso, "nadie", 4)
    expect(ingreso.get_by_role("alert")).to_have_text(RECHAZO)
    # Cada usuario lleva su cuenta: los fallos de uno no avisan a otro
    fallar(ingreso, "solo-keycloak", 4)
    expect(ingreso.get_by_role("alert")).to_have_text(RECHAZO)

    # Con mayúsculas es la misma cuenta
    fallar(ingreso, "Nadie", 1)
    espera(ingreso)
    expect(ingreso).to_have_title("Espera 15 minutos")
    expect(ingreso.get_by_role("heading", level=1)).to_be_focused()
    revisar(ingreso, "espera")
    ingreso.get_by_role("link", name="Volver").click()
    expect(ingreso.get_by_role("heading", level=1)).to_have_text("Inicia sesión")
    expect(ingreso.get_by_role("alert")).to_have_count(0)

    fallar(ingreso, "solo-keycloak", 1)
    espera(ingreso)
    ingreso.get_by_role("link", name="Volver").click()
    # Aun con la correcta
    escribir(ingreso, "solo-keycloak", keycloak.clave("solo-keycloak"))
    espera(ingreso)
    assert not vueltas


def test_CU_19_E38_volver_a_cargar_la_pagina_no_suma_y_entrar_borra_los_fallos(keycloak, pagina):
    vueltas = escuchar_vuelta(pagina, WEB)
    pagina.goto(direccion(keycloak, WEB))
    fallar(pagina, "rocio", 4)
    for _ in range(3):
        pagina.goto(direccion(keycloak, WEB))
    expect(pagina.get_by_role("heading", level=1)).to_have_text("Inicia sesión")
    escribir(pagina, "rocio", keycloak.clave("rocio"))
    assert esperar(pagina, vueltas)["code"]

    pagina.goto(direccion(keycloak, WEB, prompt="login"))
    pagina.evaluate("document.querySelector('#reset-login')?.click()")
    pagina.wait_for_selector("#username")
    fallar(pagina, "rocio", 1)
    expect(pagina.get_by_role("alert")).to_have_text(RECHAZO)


def test_CU_19_E38_una_pagina_vencida_no_borra_los_fallos(keycloak, ingreso):  # noqa: F811
    fallar(ingreso, "nadie", 4)
    # Keycloak responde así a un ingreso que venció: la página de siempre, con su aviso
    vencida = PAGINA_VENCIDA.format(tema=tema(ingreso))
    ingreso.route("**/login-actions/authenticate**", lambda ruta: ruta.fulfill(
        content_type="text/html; charset=utf-8", body=vencida))
    escribir(ingreso, "nadie", "equivocada-123")
    expect(ingreso.get_by_role("alert")).to_have_text("Pasó mucho tiempo. Inicia sesión otra vez.")
    ingreso.unroute("**/login-actions/authenticate**")
    ingreso.goto(direccion(keycloak, WEB))
    fallar(ingreso, "nadie", 1)
    espera(ingreso)


def test_CU_19_crear_la_contrasena_y_conectar_el_celular_vencen_a_los_cinco_minutos(keycloak):
    # Escrito en el realm: si Keycloak cambia su valor propio, el nuestro no cambia (research R13)
    realm = json.loads((KEYCLOAK / "realm-techstore.json").read_text(encoding="utf-8"))
    assert realm.get("accessCodeLifespanUserAction") == 300
    _, en_uso = pedir(f"{keycloak.url}/admin/realms/techstore", token=clave_admin(keycloak))
    assert en_uso["accessCodeLifespanUserAction"] == 300


def test_FR_023_cinco_codigos_incorrectos_bloquean_la_cuenta_y_dicen_que_espere(keycloak, ingreso, secreto_elena):  # noqa: F811
    vueltas = escuchar_vuelta(ingreso, WEB)
    escribir(ingreso, "elena", keycloak.clave("elena"))
    for intento in range(5):
        pausa(ingreso)
        teclear(ingreso, equivocado(secreto_elena))
        with ingreso.expect_navigation():
            ingreso.keyboard.press("Enter")
        if intento < 4:
            expect(ingreso.get_by_role("alert")).to_have_text(INCORRECTO)
    espera(ingreso)
    # Vuelve al inicio: ni la contraseña correcta sirve hasta que pase el tiempo
    ingreso.get_by_role("link", name="Volver").click()
    escribir(ingreso, "elena", keycloak.clave("elena"))
    espera(ingreso)
    assert not vueltas
    clave = clave_admin(keycloak)
    _, estado = pedir(bloqueo_elena(keycloak), token=clave)
    assert estado["disabled"] and estado["failedLoginNotBefore"] - estado["lastFailure"] // 1000 == 900
    _, eventos = pedir(f"{keycloak.url}/admin/realms/techstore/events?type=USER_DISABLED_BY_TEMPORARY_LOCKOUT"
                       f"&user={sub('206')}", token=clave)
    assert eventos

    # Desbloqueada, entra en ese momento y en la misma pestaña (CU-19-E39)
    borrar(bloqueo_elena(keycloak), clave)
    ingreso.get_by_role("link", name="Volver").click()
    escribir(ingreso, "elena", keycloak.clave("elena"))
    expect(ingreso.get_by_role("heading", level=1)).to_have_text("Escribe tu código")
    esperar_codigo_nuevo()
    teclear(ingreso, codigo(secreto_elena))
    ingreso.keyboard.press("Enter")
    assert esperar(ingreso, vueltas)["code"]


def test_las_casillas_aceptan_pegar_corregir_y_no_envian_un_codigo_incompleto(keycloak, ingreso):  # noqa: F811
    escribir(ingreso, "elena", keycloak.clave("elena"))
    casilla = [ingreso.get_by_label(f"Número {i} de 6") for i in range(1, 7)]
    valores = lambda: [c.input_value() for c in casilla]  # noqa: E731
    expect(casilla[0]).to_be_focused()

    ingreso.keyboard.type("12a3")
    assert valores() == ["1", "2", "3", "", "", ""]
    enviadas = []
    ingreso.on("request", lambda r: enviadas.append(r.url) if r.method == "POST" else None)
    ingreso.keyboard.press("Enter")
    expect(casilla[3]).to_be_focused()
    expect(ingreso.get_by_role("button", name="Entrar")).to_be_enabled()
    assert not enviadas

    ingreso.keyboard.press("Backspace")
    ingreso.keyboard.type("9")
    assert valores() == ["1", "2", "9", "", "", ""]
    ingreso.evaluate("""() => { const datos = new DataTransfer(); datos.setData('text', '408 117');
        document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: datos, bubbles: true, cancelable: true })); }""")
    assert valores() == list("408117") and ingreso.input_value("#otp") == "408117"
    # Así lo completa el celular: todo en la primera casilla
    casilla[0].fill("735204")
    assert valores() == list("735204") and ingreso.input_value("#otp") == "735204"


# ---------- Con el ERP ----------

def ve_usuarios(erp):
    permisos = erp.evaluate("fetch('/api/me/authorization').then(r => r.text())")
    return "user:view" in permisos or '"users"' in permisos


def test_CU_19_E33_beatriz_conecta_su_celular_y_recien_ve_sus_datos(keycloak, erp, beatriz_sin_celular):
    sql(keycloak, f"update identity.app_user set phone_connected_at = null where id = '{BEATRIZ}'")
    erp.goto("/")
    pagina_de_ingreso(erp)
    escribir(erp, "beatriz", keycloak.clave("beatriz"))
    expect(erp.get_by_role("heading", level=1)).to_have_text("Conecta tu celular")
    assert "Beatriz Luna" not in erp.inner_text("body")

    teclear(erp, codigo(clave_manual(erp)))
    erp.keyboard.press("Enter")
    expect(titulo(erp)).to_have_text("Hola, Beatriz Luna")
    # Conectarlo cuenta como entrar con código: sus permisos delicados ya valen (research R10)
    assert ve_usuarios(erp)
    assert sql(keycloak, f"select phone_connected_at is not null from identity.app_user where id = '{BEATRIZ}'").strip() == "t"
    cerrar(erp)


def test_CU_19_E34_elena_entra_con_contrasena_y_codigo(keycloak, erp, secreto_elena):
    erp.goto("/")
    pagina_de_ingreso(erp)
    escribir(erp, "elena", keycloak.clave("elena"))
    expect(erp.get_by_role("heading", level=1)).to_have_text("Escribe tu código")
    esperar_codigo_nuevo()
    teclear(erp, codigo(secreto_elena))
    erp.keyboard.press("Enter")
    expect(titulo(erp)).to_have_text("Hola, Elena Paredes")
    # Su celular se conectó hace meses: solo el código que escribió le da los accesos delicados
    assert ve_usuarios(erp)
    cerrar(erp)
