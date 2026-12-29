"""CU-19, historia 6: cuidar las cuentas desde la ficha, y el cambio de celular (specs/007, T078)."""
import json
import re
import time

import pytest
from playwright.sync_api import expect

from conftest import RAIZ, escribir, pagina_erp, sql
from test_cu19_ingreso import (BEATRIZ, beatriz_sin_celular, clave_manual, codigo, fallar,  # noqa: F401 (fixtures)
                               secreto_elena, teclear)
from test_cu19_menu import MIRAFLORES, titulo
from test_cu19_usuarios import FORMULARIO, USUARIOS, entrar_elena, interruptor, ventana
from test_h1_keycloak import APP, canjear, direccion, escuchar_vuelta, esperar, pedir, tokens
from test_h1_web import pagina_de_ingreso, revisar_accesibilidad

TEXTOS = json.loads((RAIZ / "web/projects/erp-admin/src/i18n/es-PE.json").read_text(encoding="utf-8"))
FICHA, CELULAR, BAJA, CREADA = (USUARIOS[x] for x in ("panel", "phoneDialog", "deactivateDialog", "created"))
ELENA = "01940000-0000-7000-8000-000000000005"
PROPIA = "mesa-cable-lima-sol-74"


@pytest.fixture
def otra(chromium_erp):
    """El navegador de la otra persona."""
    yield from pagina_erp(chromium_erp)


@pytest.fixture
def celular(chromium):
    """El navegador de su celular, donde entra a la app."""
    contexto = chromium.new_context(locale="en-US")
    yield contexto.new_page()
    contexto.close()


def abrir_ficha(erp, nombre):
    erp.goto("/usuarios")
    erp.get_by_role("table", name=USUARIOS["list"]).get_by_role("button", name=nombre).click()
    ficha = erp.get_by_role("complementary", name=FICHA["label"])
    expect(ficha.get_by_role("heading", name=nombre)).to_be_visible()
    return ficha


def boton(zona, nombre):
    return zona.get_by_role("button", name=nombre, exact=True)


def tocar_apagado(zona, nombre):
    """Se ve apagado, pero al tocarlo dice qué falta (docs/04, regla 8)."""
    expect(boton(zona, nombre)).to_have_attribute("aria-disabled", "true")
    boton(zona, nombre).click(force=True)


def dice(erp, texto, nombre):
    expect(erp.locator("ts-toaster")).to_have_text(texto.format(name=nombre))


def leer_contrasena(erp, nombre):
    """Se ve una sola vez: al cerrar la ventana ya no está en la página."""
    dialogo = ventana(erp, f"Contraseña de {nombre}")
    expect(dialogo.get_by_text(CREADA["message"])).to_be_visible()
    temporal = dialogo.locator("ts-secret-box .secret").inner_text().strip()
    boton(dialogo, CREADA["done"]).click()
    expect(dialogo).to_be_hidden()
    # Solo el sí o no: si falla, la contraseña no sale en la salida
    larga, sigue = len(temporal) >= 12, temporal in erp.content()
    assert larga and not sigue, "la contraseña es corta o sigue en la página"
    return temporal


def crear(erp, nombre):
    usuario = f"{nombre.split()[0].lower()}{int(time.time()) % 1_000_000}"
    erp.goto("/usuarios")
    erp.get_by_role("button", name=USUARIOS["create"]).click()
    dialogo = ventana(erp, USUARIOS["createDialog"]["heading"])
    dialogo.get_by_label(FORMULARIO["displayName"]).fill(nombre)
    dialogo.get_by_label(FORMULARIO["username"]).fill(usuario)
    dialogo.get_by_label(FORMULARIO["profile"]).select_option(label="Cajero")
    interruptor(dialogo, "Miraflores").check()
    boton(dialogo, USUARIOS["createDialog"]["submit"]).click()
    return usuario, leer_contrasena(erp, nombre)


def ingreso_limpio(pagina):
    """Sin la sesión de ingreso anterior, como en otro equipo."""
    pagina.context.clear_cookies()
    pagina.goto("/")
    pagina_de_ingreso(pagina)


def estrenar(pagina, usuario, temporal, nombre):
    ingreso_limpio(pagina)
    escribir(pagina, usuario, temporal)
    expect(pagina.get_by_role("heading", level=1)).to_have_text("Crea tu contraseña")
    pagina.fill("#password-new", PROPIA)
    pagina.fill("#password-confirm", PROPIA)
    pagina.click("#kc-update-password")
    expect(titulo(pagina)).to_have_text(f"Hola, {nombre}")


def entrar_a_la_app(keycloak, celular, usuario):
    vueltas = escuchar_vuelta(celular, APP)
    celular.goto(direccion(keycloak, APP))
    escribir(celular, usuario, PROPIA)
    return tokens(keycloak, APP, esperar(celular, vueltas))


def datos_de_la_app(servidor, sesion):
    return pedir(f"http://localhost:{servidor.puerto}/mobile/me", token=sesion["access_token"])


def la_web_queda_fuera(pagina, nombre):
    pagina.goto("/")
    expect(pagina).to_have_url(re.compile(r"/sesion/(vencida|sin-acceso)$"))
    assert nombre not in pagina.inner_text("body")


def no_renueva(keycloak, sesion):
    estado, error = canjear(keycloak, APP, grant_type="refresh_token", refresh_token=sesion["refresh_token"])
    assert (estado, error["error"]) == (400, "invalid_grant")


def la_app_queda_fuera(keycloak, servidor, sesion):
    """En un minuto como máximo no recibe datos, y no puede renovar."""
    limite = time.time() + 60
    while datos_de_la_app(servidor, sesion)[0] == 200:
        assert time.time() < limite, "la app sigue recibiendo datos"
        time.sleep(2)
    no_renueva(keycloak, sesion)


def rechaza(pagina, usuario, clave):
    ingreso_limpio(pagina)
    escribir(pagina, usuario, clave)
    expect(pagina.get_by_role("alert")).to_be_visible()
    expect(pagina.locator("#kc-login")).to_be_visible()


def test_CU_19_E38_a_E41_desbloquear_cerrar_sesiones_y_dar_contrasena(
        keycloak, servidor, erp, otra, celular, secreto_elena):  # noqa: F811
    marco = "Marco Díaz"
    entrar_elena(keycloak, erp, secreto_elena)
    usuario, temporal = crear(erp, marco)
    estrenar(otra, usuario, temporal, marco)

    # CU-19-E38: al quinto fallo no entra, ni con la correcta
    ingreso_limpio(otra)
    fallar(otra, usuario, 5)
    expect(otra.get_by_role("heading", level=1)).to_have_text("Espera 15 minutos")
    otra.get_by_role("link", name="Volver").click()
    escribir(otra, usuario, PROPIA)
    expect(otra.get_by_role("heading", level=1)).to_have_text("Espera 15 minutos")

    # CU-19-E39: Elena ve desde qué hora y hasta cuál, y lo desbloquea
    ficha = abrir_ficha(erp, marco)
    expect(ficha.get_by_text(re.compile(r"Falló varias veces y se desbloquea a las \d\d:\d\d\."))).to_be_visible()
    expect(ficha.get_by_text(re.compile(r"Se bloqueó a las \d\d:\d\d")).first).to_be_visible()
    revisar_accesibilidad(erp, "cu-19-bloqueado")
    erp.set_viewport_size({"width": 1440, "height": 900})
    boton(ficha, FICHA["unlock"]).click()
    dice(erp, FICHA["unlocked"], marco)
    expect(boton(ficha, FICHA["unlock"])).to_have_count(0)
    expect(ficha.get_by_role("heading", name=marco)).to_be_focused()
    otra.get_by_role("link", name="Volver").click()
    escribir(otra, usuario, PROPIA)
    expect(titulo(otra)).to_have_text(f"Hola, {marco}")

    # CU-19-E41: la web y la app, cerradas de una vez
    sesion = entrar_a_la_app(keycloak, celular, usuario)
    assert datos_de_la_app(servidor, sesion)[0] == 200
    ficha = abrir_ficha(erp, marco)
    expect(ficha.get_by_role("heading", name=re.compile(r"\d sesiones abiertas"))).to_be_visible()
    revisar_accesibilidad(erp, "cu-19-sesiones")
    erp.set_viewport_size({"width": 1440, "height": 900})
    boton(ficha, FICHA["closeSessions"]).click()
    dice(erp, FICHA["sessionsClosed"], marco)
    expect(ficha.get_by_role("heading", name=FICHA["noSessions"])).to_be_visible()
    la_web_queda_fuera(otra, marco)
    la_app_queda_fuera(keycloak, servidor, sesion)

    # CU-19-E40: la anterior deja de servir y la nueva pide crear otra
    ingreso_limpio(otra)
    escribir(otra, usuario, PROPIA)
    expect(titulo(otra)).to_have_text(f"Hola, {marco}")
    # Insistir con Esc mientras responde no la pierde: el navegador cierra la ventana y vuelve a abrirse
    detenidas = []
    erp.route("**/temporary-password", lambda ruta: detenidas.append(ruta))
    boton(ficha, FICHA["givePassword"]).click()
    expect(ventana(erp, f"Contraseña de {marco}").get_by_text(USUARIOS["passwordDialog"]["giving"])).to_be_visible()
    for _ in range(4):
        erp.keyboard.press("Escape")
        erp.wait_for_timeout(200)
    detenidas[0].continue_()
    nueva = leer_contrasena(erp, marco)
    la_web_queda_fuera(otra, marco)
    rechaza(otra, usuario, PROPIA)
    ingreso_limpio(otra)
    escribir(otra, usuario, nueva)
    expect(otra.get_by_role("heading", level=1)).to_have_text("Crea tu contraseña")


def test_CU_19_E42_y_E43_dar_de_baja_y_reactivar(
        keycloak, servidor, erp, otra, celular, secreto_elena):  # noqa: F811
    jorge = "Jorge Ramos"
    entrar_elena(keycloak, erp, secreto_elena)
    usuario, temporal = crear(erp, jorge)
    estrenar(otra, usuario, temporal, jorge)
    sesion = entrar_a_la_app(keycloak, celular, usuario)
    assert datos_de_la_app(servidor, sesion)[0] == 200

    # CU-19-E42: el interruptor no cambia hasta que se confirma con un motivo
    ficha = abrir_ficha(erp, jorge)
    cuenta = interruptor(ficha, FICHA["account"])
    cuenta.click()
    baja = ventana(erp, f"Dar de baja a {jorge}")
    expect(baja.get_by_text(BAJA["effect"])).to_be_visible()
    expect(cuenta).to_be_checked()
    tocar_apagado(baja, BAJA["submit"])
    expect(baja.get_by_text(USUARIOS["errors"]["reason"])).to_be_visible()
    revisar_accesibilidad(erp, "cu-19-baja")
    erp.set_viewport_size({"width": 1440, "height": 900})
    baja.get_by_label(FORMULARIO["reason"]).fill("Dejó la empresa")
    boton(baja, BAJA["submit"]).click()
    expect(baja).to_be_hidden()
    dice(erp, BAJA["saved"], jorge)
    expect(cuenta).not_to_be_checked()

    la_web_queda_fuera(otra, jorge)
    la_app_queda_fuera(keycloak, servidor, sesion)
    rechaza(otra, usuario, PROPIA)
    assert sql(keycloak, f"select status from identity.app_user where username = '{usuario}'").strip() == "INACTIVO"

    # CU-19-E43: vuelve con sus perfiles y una contraseña nueva
    cuenta.click()
    dialogo = ventana(erp, f"Contraseña de {jorge}")
    expect(dialogo.get_by_text(USUARIOS["passwordDialog"]["restored"].format(name=jorge))).to_be_visible()
    revisar_accesibilidad(erp, "cu-19-reactivado")
    erp.set_viewport_size({"width": 1440, "height": 900})
    nueva = leer_contrasena(erp, jorge)
    expect(cuenta).to_be_checked()
    expect(ficha.get_by_text("Cajero")).to_be_visible()
    # Ninguna sesión anterior revive, tampoco con la cuenta activa otra vez
    no_renueva(keycloak, sesion)
    assert datos_de_la_app(servidor, sesion)[0] != 200
    rechaza(otra, usuario, PROPIA)
    estrenar(otra, usuario, nueva, jorge)


def conectar(pagina, keycloak):
    ingreso_limpio(pagina)
    escribir(pagina, "beatriz", keycloak.clave("beatriz"))
    expect(pagina.get_by_role("heading", level=1)).to_have_text("Conecta tu celular")
    teclear(pagina, codigo(clave_manual(pagina)))
    pagina.keyboard.press("Enter")
    expect(titulo(pagina)).to_have_text("Hola, Beatriz Luna")


def test_CU_19_E36_quitar_el_celular_anterior(keycloak, erp, otra, secreto_elena, beatriz_sin_celular):  # noqa: F811
    beatriz = "Beatriz Luna"
    conectar(otra, keycloak)
    entrar_elena(keycloak, erp, secreto_elena)
    ficha = abrir_ficha(erp, beatriz)
    boton(ficha, FICHA["changedPhone"]).click()
    dialogo = ventana(erp, f"{beatriz} cambió de celular")
    tocar_apagado(dialogo, CELULAR["submit"])
    expect(dialogo.get_by_text(USUARIOS["errors"]["identityChecked"])).to_be_visible()
    expect(dialogo.get_by_text(USUARIOS["errors"]["reason"])).to_be_visible()
    revisar_accesibilidad(erp, "cu-19-celular")
    erp.set_viewport_size({"width": 1440, "height": 900})
    interruptor(dialogo, CELULAR["checked"].format(name=beatriz)).check()
    dialogo.get_by_label(FORMULARIO["reason"]).fill("Perdió su celular")
    boton(dialogo, CELULAR["submit"]).click()
    expect(dialogo).to_be_hidden()
    dice(erp, CELULAR["saved"], beatriz)
    expect(boton(ficha, FICHA["changedPhone"])).to_have_count(0)

    # Sus sesiones se cerraron y al entrar conecta el nuevo: el código viejo ya no se pide
    la_web_queda_fuera(otra, beatriz)
    conectar(otra, keycloak)


@pytest.fixture
def beatriz_cuida_cuentas(keycloak):
    """Recibe Usuarios sin ser Administradora; al terminar vuelve a serlo."""
    perfil = "01940000-0000-7000-8000-0000000009e4"
    sql(keycloak, f"""
        insert into identity.profile (id, name, name_key, status)
            values ('{perfil}', 'Cuida cuentas', 'cuida cuentas', 'ACTIVO');
        insert into identity.profile_permission (profile_id, permission_code)
            select '{perfil}', unnest(array['user:view', 'user:edit', 'user:deactivate', 'user:revoke_sessions']);
        delete from identity.user_profile where user_id = '{BEATRIZ}';
        insert into identity.user_profile (id, user_id, profile_id, branch_id)
            select gen_random_uuid(), '{BEATRIZ}', '{perfil}', id from identity.branch;
        -- Sin una sucursal, Elena no le saldría en la lista
        insert into identity.user_profile (id, user_id, profile_id, branch_id)
            select gen_random_uuid(), '{ELENA}', id, '{MIRAFLORES}' from identity.profile where name_key = 'cajero'""")
    yield
    sql(keycloak, f"""
        delete from identity.user_profile where user_id = '{BEATRIZ}';
        insert into identity.user_profile (id, user_id, profile_id)
            select gen_random_uuid(), '{BEATRIZ}', id from identity.profile where code = 'ADMIN';
        delete from identity.user_profile where user_id = '{ELENA}' and branch_id is not null;
        delete from identity.profile_permission where profile_id = '{perfil}';
        delete from identity.profile where id = '{perfil}'""")


def test_CU_19_E44_solo_el_administrador_maneja_las_cuentas_delicadas(
        keycloak, erp, otra, secreto_elena, beatriz_sin_celular, beatriz_cuida_cuentas):  # noqa: F811
    # Elena con celular, una sesión abierta y bloqueada: todo lo que se le podría hacer
    entrar_elena(keycloak, otra, secreto_elena)
    ingreso_limpio(otra)
    fallar(otra, "elena", 5)
    conectar(erp, keycloak)
    elena = abrir_ficha(erp, "Elena Paredes")
    expect(elena.get_by_text(re.compile(r"se desbloquea a las"))).to_be_visible()
    expect(elena.get_by_role("heading", name=re.compile(r"sesi(ón|ones) abierta"))).to_be_visible()
    for accion in ("editData", "givePassword", "changedPhone", "closeSessions", "unlock"):
        expect(boton(elena, FICHA[accion])).to_have_count(0)
    expect(interruptor(elena, FICHA["account"])).to_have_count(0)

    luis = abrir_ficha(erp, "Luis Rojas")
    expect(boton(luis, FICHA["givePassword"])).to_be_visible()
    expect(interruptor(luis, FICHA["account"])).to_be_visible()
