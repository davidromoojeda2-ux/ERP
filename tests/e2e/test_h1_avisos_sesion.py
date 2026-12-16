"""H1-11: sesión vencida, cuenta sin acceso y servicio de ingreso caído, con el sistema completo (specs/005, T065)."""
import datetime
import time

import psycopg
import pymongo
import pytest
from playwright.sync_api import expect

from conftest import escribir
from entorno_prueba import docker
from sistema import responde
from test_h1_web import PERSONAS, TEXTOS, ingresar, pagina_de_ingreso, revisar_accesibilidad

AVISOS = TEXTOS["session"]["notices"]


def ve_el_aviso(erp, codigo, ruta, captura=None):
    """La vista aprobada, sin menú ni datos de nadie."""
    aviso = AVISOS[codigo]
    expect(erp.get_by_role("heading", level=1)).to_have_text(aviso["heading"])
    expect(erp.get_by_text(aviso["message"])).to_be_visible()
    expect(erp.get_by_role("navigation")).to_have_count(0)
    assert erp.url.endswith(ruta)
    assert not [p for p in PERSONAS if p in erp.inner_text("body")]
    if captura:
        revisar_accesibilidad(erp, captura)
        erp.set_viewport_size({"width": 1440, "height": 900})
    return erp.get_by_role("button", name=aviso["action"])


def confirmar_cierre(erp):
    """Keycloak conserva la sesión anterior y pide confirmar que se cierra (research R5, plan B)."""
    erp.locator("#kc-logout, #kc-login").first.wait_for()
    if erp.locator("#kc-logout").count():
        erp.click("#kc-logout")


def pasar_31_minutos(keycloak):
    """Atrasa el último uso de las sesiones guardadas, como si nadie hubiera tocado la web."""
    clave = keycloak.entorno.valores()["TECHSTORE_MONGO_ERP_PASSWORD"]
    with pymongo.MongoClient("127.0.0.1", keycloak.entorno.mongo, username="techstore", password=clave,
                             authSource="techstore") as cliente:
        ahora = datetime.datetime.now(datetime.timezone.utc)
        cambio = cliente.techstore.web_session.update_many({}, {"$set": {
            "accessed": ahora - datetime.timedelta(minutes=31), "expireAt": ahora - datetime.timedelta(minutes=1)}})
        assert cambio.modified_count


def poner_estado(keycloak, nombre, estado):
    clave = keycloak.entorno.valores()["TECHSTORE_PG_ERP_PASSWORD"]
    try:
        base = psycopg.connect(host="127.0.0.1", port=keycloak.entorno.pg, user="techstore", password=clave,
                               dbname="techstore")
    except psycopg.OperationalError:
        # El error repetiría la contraseña en la salida de la prueba
        raise AssertionError("No se pudo abrir la base del ERP") from None
    with base:
        cambio = base.execute("UPDATE identity.app_user SET status = %s WHERE display_name = %s", (estado, nombre))
        assert cambio.rowcount == 1


@pytest.fixture
def ingreso_caido(keycloak):
    contenedor = keycloak.entorno.contenedor("keycloak")

    def encender():
        docker("start", contenedor)
        limite = time.monotonic() + 120
        while not responde(f"{keycloak.url}/realms/techstore"):
            assert time.monotonic() < limite, "Keycloak no volvió a responder"
            time.sleep(1)

    docker("stop", contenedor)
    # El servidor recuerda 5 segundos la última respuesta de Keycloak (LoginAvailabilityFilter)
    time.sleep(6)
    try:
        yield encender
    finally:
        encender()


def test_H1_E16_tras_30_minutos_sin_uso_lee_que_su_sesion_vencio(keycloak, erp):
    ingresar(keycloak, erp, "ana")
    pasar_31_minutos(keycloak)
    erp.reload()
    boton = ve_el_aviso(erp, "SESSION_EXPIRED", "/sesion/vencida", "sesion-vencida")
    assert erp.title() == TEXTOS["session"]["tabs"]["expired"]
    boton.click()
    confirmar_cierre(erp)
    pagina_de_ingreso(erp)
    # Puede entrar otra persona
    assert erp.input_value("#username") == ""
    escribir(erp, "luis", keycloak.clave("luis"))
    expect(erp.get_by_role("heading", level=1)).to_have_text("Hola, Luis Rojas")


def test_H1_E16_atras_no_devuelve_los_datos(keycloak, erp_real):
    """En Edge o Chrome, que sí muestran la página guardada."""
    erp = erp_real
    ingresar(keycloak, erp, "ana")
    pasar_31_minutos(keycloak)
    erp.reload()
    ve_el_aviso(erp, "SESSION_EXPIRED", "/sesion/vencida")
    erp.go_back(wait_until="commit")
    confirmar_cierre(erp)
    pagina_de_ingreso(erp)


def test_H1_E20_al_desactivar_la_cuenta_pierde_el_acceso(keycloak, erp):
    """Y no lo recupera sola si la activan: en esa caja puede haber ya otra persona."""
    ingresar(keycloak, erp, "luis")
    poner_estado(keycloak, "Luis Rojas", "INACTIVO")
    try:
        erp.reload()
        ve_el_aviso(erp, "NO_ACCESS", "/sesion/sin-acceso")
    finally:
        poner_estado(keycloak, "Luis Rojas", "ACTIVO")
    erp.goto("/")
    confirmar_cierre(erp)
    pagina_de_ingreso(erp)


def test_una_cuenta_que_no_esta_en_el_erp_puede_entrar_con_otra(keycloak, erp):
    erp.goto("/")
    escribir(erp, "solo-keycloak", keycloak.clave("solo-keycloak"))
    boton = ve_el_aviso(erp, "NO_ACCESS", "/sesion/sin-acceso", "cuenta-sin-acceso")
    assert erp.title() == TEXTOS["session"]["tabs"]["noAccess"]
    boton.click()
    confirmar_cierre(erp)
    pagina_de_ingreso(erp)
    escribir(erp, "ana", keycloak.clave("ana"))
    expect(erp.get_by_role("heading", level=1)).to_have_text("Hola, Ana Torres")


def test_FR_010_servicio_de_ingreso_caido_y_reintentar(keycloak, erp, ingreso_caido):
    erp.goto("/")
    boton = ve_el_aviso(erp, "LOGIN_UNAVAILABLE", "/ingreso?error=LOGIN_UNAVAILABLE", "ingreso-caido")
    with erp.expect_request("**/oauth2/start"):
        boton.click()
    boton = ve_el_aviso(erp, "LOGIN_UNAVAILABLE", "/ingreso?error=LOGIN_UNAVAILABLE")
    ingreso_caido()
    time.sleep(6)
    boton.click()
    pagina_de_ingreso(erp)


def test_quien_ya_ingreso_sigue_trabajando_con_el_ingreso_caido(keycloak, erp, request):
    ingresar(keycloak, erp, "ana")
    request.getfixturevalue("ingreso_caido")
    erp.reload()
    expect(erp.get_by_role("heading", level=1)).to_have_text("Hola, Ana Torres")
