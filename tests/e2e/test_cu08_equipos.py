"""CU-08, historia 1: registrar, aprobar y rechazar un equipo con el servidor real (specs/009, T044).

El equipo es simulado y firma con su propia clave. San Isidro hace de Centro, Ana de Diego y Beatriz de Omar: por una
prueba es Cajera en Miraflores, con permiso para administrar equipos.
"""
import base64
import json
import re
import time
from datetime import datetime, timedelta, timezone

import pytest
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from playwright.sync_api import expect

from conftest import RAIZ, escribir, sql
from equipo_simulado import Equipo, base64url, palabras_de, texto_por_firmar
from test_cu19_ingreso import (  # noqa: F401 (fixtures)
    BEATRIZ, beatriz_sin_celular, clave_manual, codigo as codigo_del_celular, secreto_elena, teclear)
from test_cu19_menu import MIRAFLORES, SAN_ISIDRO, menu, titulo
from test_cu19_perfiles import beatriz_con, otra  # noqa: F401 (fixtures)
from test_cu19_usuarios import entrar_elena, ventana
from test_h1_web import pagina_de_ingreso, revisar_accesibilidad

TEXTOS = json.loads((RAIZ / "web/projects/erp-admin/src/i18n/es-PE.json").read_text(encoding="utf-8"))["devices"]
FORMULARIO, CODIGO, FICHA, ESTADOS = TEXTOS["form"], TEXTOS["code"], TEXTOS["panel"], TEXTOS["status"]
# La ventana mira cada 5 segundos si el equipo llegó
MIRA_CADA = 15_000
LIMA = timezone(timedelta(hours=-5))


@pytest.fixture
def equipos(keycloak):
    """Sin equipos de otra prueba."""
    borrar = "delete from identity.device_code; delete from identity.device; delete from identity.device_code_attempt"
    sql(keycloak, borrar)
    yield
    sql(keycloak, borrar)


@pytest.fixture
def omar(keycloak, beatriz_con, otra):  # noqa: F811
    """En otro navegador. Administrar equipos es un permiso delicado: entra conectando su celular."""
    permisos = "'device:view', 'device:create', 'device:approve'"
    cajero = "(select id from identity.profile where code = 'CAJERO')"
    beatriz_con("cajero")
    sql(keycloak, f"""insert into identity.profile_permission (profile_id, permission_code)
        select {cajero}, unnest(array[{permisos}])""")
    otra.goto("/")
    pagina_de_ingreso(otra)
    escribir(otra, "beatriz", keycloak.clave("beatriz"))
    expect(otra.get_by_role("heading", level=1)).to_have_text("Conecta tu celular")
    secreto = clave_manual(otra)
    teclear(otra, codigo_del_celular(secreto))
    otra.keyboard.press("Enter")
    expect(titulo(otra)).to_have_text("Hola, Beatriz Luna")
    yield otra
    sql(keycloak, f"""delete from identity.profile_permission
        where profile_id = {cajero} and permission_code in ({permisos})""")


@pytest.fixture
def elena(keycloak, erp, secreto_elena, equipos):  # noqa: F811
    """Elena en Dispositivos, todavía sin equipos."""
    entrar_elena(keycloak, erp, secreto_elena)
    erp.get_by_role("navigation").get_by_role("link", name=TEXTOS["title"]).click()
    expect(titulo(erp)).to_have_text(TEXTOS["title"])
    return erp


def lista(erp):
    return erp.get_by_role("table", name=TEXTOS["list"])


def fila(erp, numero):
    """Desde 1: la fila 0 es la de los títulos."""
    return lista(erp).get_by_role("row").nth(numero)


def ficha(erp):
    return erp.get_by_role("complementary", name=FICHA["label"])


def llenar(erp, sucursal, nombre, uso="CAJA"):
    erp.get_by_role("button", name=TEXTOS["create"]).click()
    formulario = ventana(erp, FORMULARIO["heading"])
    formulario.get_by_label(FORMULARIO["branch"]).select_option(label=sucursal)
    formulario.get_by_label(FORMULARIO["use"]).select_option(label=FORMULARIO["uses"][uso])
    if nombre:
        formulario.get_by_label(FORMULARIO["name"], exact=True).fill(nombre)
    return formulario


def leer_codigo(erp, sucursal, nombre):
    abierta = ventana(erp, CODIGO["heading"].format(name=nombre, branch=sucursal))
    return abierta, abierta.locator("ts-secret-box .secret").inner_text().strip()


def generar(erp, sucursal, nombre):
    llenar(erp, sucursal, nombre).get_by_role("button", name=FORMULARIO["submit"]).click()
    return leer_codigo(erp, sucursal, nombre)


def directo(pagina, ruta, cuerpo=None):
    """Una escritura sin pasar por la pantalla, con la sesión de quien usa el navegador."""
    return pagina.evaluate("""async ([ruta, cuerpo]) => {
        const token = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN=')).split('=')[1];
        const r = await fetch(ruta, { method: 'POST', body: cuerpo && JSON.stringify(cuerpo),
            headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': token } });
        return [r.status, await r.json()];
    }""", [ruta, cuerpo])


def pedir_codigo(pagina, sucursal, nombre):
    return directo(pagina, "/api/device-codes", {"branchId": sucursal, "use": "CAJA", "name": nombre})


def ya_registrado(erp, equipo, sucursal, nombre, aprobar=True):
    """Un equipo que ya estaba, sin pasar por la pantalla."""
    estado, datos = equipo.usar_codigo(pedir_codigo(erp, sucursal, nombre)[1]["code"])
    assert estado == 201, datos
    if aprobar:
        assert directo(erp, f"/api/devices/{datos['id']}/approve")[0] == 200
    return datos["id"]


def test_el_equipo_simulado_firma_como_dice_el_contrato():
    """Contra el ejemplo que también prueban el servidor y la app."""
    def bytes_de(texto):
        return base64.urlsafe_b64decode(texto + "=" * (-len(texto) % 4))

    guia = (RAIZ / "contracts/device-signature.md").read_text(encoding="utf-8")

    def dato(nombre):
        return re.search(rf"^\| {nombre} \| `([^`]+)` \|$", guia, re.M)[1]

    publica = bytes_de(dato("Clave pública"))
    metodo, ruta = dato("Solicitud").split()
    texto = texto_por_firmar(dato("`k`"), metodo, ruta, dato("`t`"), dato("`n`"), dato("Cuerpo").encode(),
                             dato("`Content-Type`"))
    serialization.load_der_public_key(publica).verify(bytes_de(dato("`s`")), texto.encode(), ec.ECDSA(hashes.SHA256()))
    assert ", ".join(palabras_de(publica)) == re.search(r"^\| Palabras \| (.+) \|$", guia, re.M)[1]
    assert base64url(publica) == dato("Clave pública")


def test_CU_08_E1_E3_y_E4_registra_un_equipo_y_lo_aprueba_desde_su_ficha(servidor, elena):
    erp, errores = elena, []
    erp.on("console", lambda m: errores.append(m.text) if m.type in ("error", "warning") else None)
    erp.on("pageerror", lambda e: errores.append(str(e)))
    ya_registrado(erp, Equipo(servidor), SAN_ISIDRO, "Caja 1")
    erp.reload()
    # La recarga pregunta otra vez por la sesión, ya con ella abierta: no debe quedar ningún error
    expect(fila(erp, 1)).to_contain_text("Caja 1")
    revisar_accesibilidad(erp, "cu-08-equipos")
    erp.set_viewport_size({"width": 1440, "height": 900})

    # RNF-29: vacío, cada dato que falta dice qué hacer
    erp.get_by_role("button", name=TEXTOS["create"]).click()
    formulario = ventana(erp, FORMULARIO["heading"])
    # Playwright no toca un botón con aria-disabled; una persona sí
    formulario.get_by_role("button", name=FORMULARIO["submit"]).click(force=True)
    expect(formulario.get_by_text(TEXTOS["errors"]["branchId"])).to_be_visible()
    expect(formulario.get_by_text(TEXTOS["errors"]["name"])).to_be_visible()
    revisar_accesibilidad(erp, "cu-08-registrar-errores")
    erp.set_viewport_size({"width": 1440, "height": 900})

    # CU-08-E1: 8 letras y números, y vence 15 minutos después
    formulario.get_by_label(FORMULARIO["branch"]).select_option(label="San Isidro")
    formulario.get_by_label(FORMULARIO["name"], exact=True).fill("Caja 3")
    with erp.expect_response("**/api/device-codes") as respuesta:
        formulario.get_by_role("button", name=FORMULARIO["submit"]).click()
    vence = datetime.fromisoformat(respuesta.value.json()["expiresAt"])
    assert abs((vence - datetime.now(timezone.utc)).total_seconds() - 15 * 60) < 10
    abierta, codigo = leer_codigo(erp, "San Isidro", "Caja 3")
    assert re.fullmatch(r"[A-Z0-9]{4} [A-Z0-9]{4}", codigo)
    hora = vence.astimezone(LIMA).strftime("%H:%M")
    expect(abierta.get_by_text(CODIGO["until"].format(time=hora))).to_be_visible()
    expect(abierta.get_by_role("img", name=CODIGO["qr"])).to_be_visible()
    revisar_accesibilidad(erp, "cu-08-codigo")
    erp.set_viewport_size({"width": 1440, "height": 900})
    abierta.get_by_role("button", name=CODIGO["done"]).click()
    expect(abierta).to_be_hidden()

    # CU-08-E3: la tablet y Elena ven las mismas tres palabras, y Caja 3 sale primera aunque llegó después
    tablet = Equipo(servidor)
    estado, datos = tablet.usar_codigo(codigo)
    assert (estado, datos["status"], datos["name"], datos["branchName"]) == (201, "PENDING", "Caja 3", "San Isidro")
    assert datos["words"] == tablet.palabras
    erp.reload()
    expect(fila(erp, 1)).to_contain_text("Caja 3")
    expect(fila(erp, 1)).to_contain_text(ESTADOS["PENDING"])
    expect(fila(erp, 2)).to_contain_text("Caja 1")
    fila(erp, 1).get_by_role("button", name="Caja 3").click()
    expect(ficha(erp).get_by_text(" ".join(tablet.palabras), exact=True)).to_be_visible()
    expect(ficha(erp).get_by_text("Lenovo Tab M11, San Isidro")).to_be_visible()
    revisar_accesibilidad(erp, "cu-08-por-aprobar")
    erp.set_viewport_size({"width": 1440, "height": 900})
    assert tablet.comprobar()[1]["status"] == "PENDING"

    # CU-08-E4: al aprobarla, «Comprobar ahora» ya la deja pasar, sin palabras
    ficha(erp).get_by_role("button", name=FICHA["approve"]).click()
    expect(erp.locator("ts-toaster")).to_have_text(FICHA["approved"].format(name="Caja 3", branch="San Isidro"))
    expect(ficha(erp).get_by_text("Elena Paredes").first).to_be_visible()
    expect(ficha(erp).get_by_role("button", name=FICHA["approve"])).to_have_count(0)
    estado, datos = tablet.comprobar()
    assert (estado, datos["status"], datos.get("words")) == (200, "ACTIVE", None)
    assert not errores


def test_CU_08_E3_con_la_ventana_abierta_las_palabras_aparecen_solas(servidor, elena):
    abierta, codigo = generar(elena, "Miraflores", "Caja 2")
    tablet = Equipo(servidor)
    assert tablet.usar_codigo(codigo)[0] == 201
    llegada = ventana(elena, TEXTOS["arrived"]["heading"].format(name="Caja 2", branch="Miraflores"))
    expect(llegada.get_by_text(" ".join(tablet.palabras), exact=True)).to_be_visible(timeout=MIRA_CADA)
    expect(abierta).to_have_count(0)
    revisar_accesibilidad(elena, "cu-08-llego")
    llegada.get_by_role("button", name=TEXTOS["arrived"]["approve"]).click()
    expect(llegada).to_be_hidden()
    assert tablet.comprobar()[1]["status"] == "ACTIVE"


def test_CU_08_E2_el_nombre_no_se_repite_en_la_sucursal_y_si_en_otra(keycloak, servidor, elena):
    ya_registrado(elena, Equipo(servidor), MIRAFLORES, "Caja 1")
    elena.reload()
    formulario = llenar(elena, "Miraflores", "caja 1")
    formulario.get_by_role("button", name=FORMULARIO["submit"]).click()
    expect(formulario.get_by_text(TEXTOS["errors"]["DEVICE_NAME_TAKEN"].format(branch="Miraflores"))).to_be_visible()
    expect(formulario.get_by_label(FORMULARIO["name"], exact=True)).to_have_attribute("aria-invalid", "true")
    assert sql(keycloak, "select count(*) from identity.device_code where used_at is null").strip() == "0"

    formulario.get_by_label(FORMULARIO["branch"]).select_option(label="San Isidro")
    formulario.get_by_role("button", name=FORMULARIO["submit"]).click()
    _, codigo = leer_codigo(elena, "San Isidro", "caja 1")
    assert len(codigo.replace(" ", "")) == 8


def test_CU_08_E5_al_rechazarlo_pierde_el_acceso_y_necesita_un_codigo_nuevo(servidor, elena):
    abierta, codigo = generar(elena, "San Isidro", "Caja 3")
    abierta.get_by_role("button", name=CODIGO["done"]).click()
    intruso = Equipo(servidor)
    assert intruso.usar_codigo(codigo)[0] == 201
    elena.reload()
    fila(elena, 1).get_by_role("button", name="Caja 3").click()
    ficha(elena).get_by_role("button", name=FICHA["reject"]).click()
    expect(elena.locator("ts-toaster")).to_have_text(FICHA["rejected"].format(name="Caja 3", branch="San Isidro"))
    expect(ficha(elena).get_by_text(ESTADOS["REJECTED"])).to_be_visible()

    estado, problema = intruso.comprobar()
    assert (estado, problema["code"]) == (401, "DEVICE_REMOVED")
    # La app borra su clave y empieza de cero: el mismo código ya no sirve, uno nuevo sí
    otra_vez = Equipo(servidor)
    estado, problema = otra_vez.usar_codigo(codigo)
    assert (estado, problema["code"]) == (409, "DEVICE_CODE_INVALID")
    _, nuevo = generar(elena, "San Isidro", "Caja 3")
    estado, datos = otra_vez.usar_codigo(nuevo)
    assert (estado, datos["status"]) == (201, "PENDING")


def test_CU_08_E9_el_celular_queda_a_nombre_de_su_duena(servidor, elena):
    formulario = llenar(elena, "San Isidro", None, uso="CELULAR")
    formulario.get_by_label(FORMULARIO["owner"]).select_option(label="Ana Torres")
    expect(formulario.get_by_label(FORMULARIO["name"], exact=True)).to_have_value("Celular de Ana Torres")
    revisar_accesibilidad(elena, "cu-08-celular")
    elena.set_viewport_size({"width": 1440, "height": 900})
    formulario.get_by_label(FORMULARIO["name"], exact=True).fill("Moto G84")
    formulario.get_by_role("button", name=FORMULARIO["submit"]).click()
    abierta, codigo = leer_codigo(elena, "San Isidro", "Moto G84")
    abierta.get_by_role("button", name=CODIGO["done"]).click()
    estado, datos = Equipo(servidor, "Motorola Moto G84").usar_codigo(codigo)
    assert (estado, datos["use"]) == (201, "CELULAR")

    elena.reload()
    nombre = TEXTOS["ownedBy"].format(name="Moto G84", owner="Ana Torres")
    fila(elena, 1).get_by_role("button", name=nombre).click()
    dueno = ficha(elena).locator("dl div").filter(has_text=FICHA["owner"])
    expect(dueno.locator("dd")).to_have_text("Ana Torres")


def test_CU_08_E10_quien_administra_miraflores_no_ve_ni_decide_en_otra_sucursal(keycloak, servidor, elena, omar):
    ajeno, propio = Equipo(servidor), Equipo(servidor)
    id_ajeno = ya_registrado(elena, ajeno, SAN_ISIDRO, "Caja 3", aprobar=False)
    ya_registrado(elena, propio, MIRAFLORES, "Caja 1", aprobar=False)
    assert TEXTOS["title"] in menu(omar)
    omar.get_by_role("navigation").get_by_role("link", name=TEXTOS["title"]).click()
    expect(fila(omar, 1)).to_contain_text("Caja 1")
    expect(lista(omar).get_by_role("row")).to_have_count(2)
    assert "San Isidro" not in omar.inner_text("main")
    omar.get_by_role("button", name=TEXTOS["create"]).click()
    sucursal = ventana(omar, FORMULARIO["heading"]).get_by_label(FORMULARIO["branch"])
    assert "San Isidro" not in sucursal.inner_text()

    # Directo al servidor, sin la pantalla
    rechazos = f"""select action from audit.audit_entry where outcome = 'DENIED' and actor_id = '{BEATRIZ}'
        order by at, seq"""
    antes = sql(keycloak, rechazos).split()
    estado, problema = pedir_codigo(omar, SAN_ISIDRO, "Caja 9")
    assert (estado, problema["code"]) == (403, "FORBIDDEN")
    estado, problema = directo(omar, f"/api/devices/{id_ajeno}/approve")
    assert (estado, problema["code"]) == (403, "OUTSIDE_BRANCHES")
    assert ajeno.comprobar()[1]["status"] == "PENDING"
    limite = time.monotonic() + 10
    while (nuevos := sql(keycloak, rechazos).split()[len(antes):]) != ["device:create", "approveDevice"]:
        assert time.monotonic() < limite, nuevos
        time.sleep(0.2)


def avanzar_hasta(erp, destino):
    """Solo con el tabulador, como quien no usa el ratón; el foco siempre debe verse."""
    for _ in range(40):
        erp.keyboard.press("Tab")
        if destino.count() and destino.evaluate("e => e === document.activeElement"):
            assert destino.evaluate("e => e.matches(':focus-visible')")
            return
    raise AssertionError(f"El tabulador no llega a {destino}")


def test_SC_010_registra_y_aprueba_un_equipo_solo_con_el_teclado(
        keycloak, erp, servidor, secreto_elena, equipos):  # noqa: F811
    entrar_elena(keycloak, erp, secreto_elena)
    avanzar_hasta(erp, erp.get_by_role("navigation").get_by_role("link", name=TEXTOS["title"]))
    erp.keyboard.press("Enter")
    expect(titulo(erp)).to_have_text(TEXTOS["title"])
    registrar = erp.get_by_role("button", name=TEXTOS["create"])
    expect(registrar).to_be_visible()

    # Escape cierra la ventana y devuelve el foco a donde estaba
    avanzar_hasta(erp, registrar)
    erp.keyboard.press("Enter")
    formulario = ventana(erp, FORMULARIO["heading"])
    expect(formulario).to_be_visible()
    erp.keyboard.press("Escape")
    expect(formulario).to_be_hidden()
    expect(registrar).to_be_focused()

    erp.keyboard.press("Enter")
    sucursal = formulario.get_by_label(FORMULARIO["branch"])
    expect(formulario).to_be_visible()
    if not sucursal.evaluate("e => e === document.activeElement"):
        avanzar_hasta(erp, sucursal)
    erp.keyboard.type("Mira")
    expect(sucursal.locator("option:checked")).to_have_text("Miraflores")
    avanzar_hasta(erp, formulario.get_by_label(FORMULARIO["name"], exact=True))
    erp.keyboard.type("Caja 7")
    erp.keyboard.press("Enter")

    _, codigo = leer_codigo(erp, "Miraflores", "Caja 7")
    tablet = Equipo(servidor)
    assert tablet.usar_codigo(codigo)[0] == 201
    llegada = ventana(erp, TEXTOS["arrived"]["heading"].format(name="Caja 7", branch="Miraflores"))
    aprobar = llegada.get_by_role("button", name=TEXTOS["arrived"]["approve"])
    expect(aprobar).to_be_visible(timeout=MIRA_CADA)
    # Al aparecer sola, el foco va a las palabras: un Enter de más no aprueba nada
    expect(aprobar).not_to_be_focused()
    erp.keyboard.press("Enter")
    assert tablet.comprobar()[1]["status"] == "PENDING"
    avanzar_hasta(erp, aprobar)
    erp.keyboard.press("Enter")
    expect(llegada).to_be_hidden()
    assert tablet.comprobar()[1]["status"] == "ACTIVE"
    # El foco no se pierde al cerrarse la ventana
    assert erp.evaluate("document.activeElement !== document.body")

    avanzar_hasta(erp, lista(erp).get_by_role("button", name="Caja 7"))
    erp.keyboard.press("Enter")
    expect(ficha(erp).get_by_role("heading", name="Caja 7")).to_be_visible()
