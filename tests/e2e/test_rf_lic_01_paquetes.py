"""RF-LIC-01: una instalación que contrató solo el Básico (specs/008, T025).

El programa todavía no tiene ningún módulo de otro paquete. Por eso la diferencia entre «no contratado» y «sin
permiso» se comprueba apagando Perfiles en la base, como quedaría un módulo cuyo paquete no se contrató. La primera
prueba protege desde ahora al Básico; con el primer módulo que se venda aparte cubrirá también E3 y E16 con uno real.
"""
import re

import pytest
from playwright.sync_api import expect

from conftest import sql
from test_cu19_ingreso import secreto_elena  # noqa: F401 (fixture)
from test_cu19_menu import CUENTA, SIN_ACCESO, entrar, menu, titulo
from test_cu19_usuarios import INICIO, USUARIOS, entrar_elena

# Los nombres de los otros paquetes (FR-004) y de sus módulos
AJENOS = re.compile(r"\b(compras|garantías|taller|finanzas|remuneraciones|marketing|campañas|reportes)\b", re.I)


@pytest.fixture(scope="module", autouse=True)
def solo_el_basico(servidor):
    """El mismo servidor, reiniciado con los paquetes de este cliente. Al terminar vuelve a los de siempre."""
    antes = servidor.env.get("TECHSTORE_PACKAGES")
    servidor.detener()
    servidor.env["TECHSTORE_PACKAGES"] = "BASIC"
    servidor.iniciar()
    yield
    servidor.detener()
    if antes is None:
        del servidor.env["TECHSTORE_PACKAGES"]
    else:
        servidor.env["TECHSTORE_PACKAGES"] = antes
    servidor.iniciar()


@pytest.fixture
def perfiles_sin_contratar(keycloak):
    cambiar = "update identity.app_module set available = {} where code = 'profiles'"
    yield lambda: sql(keycloak, cambiar.format("false"))
    sql(keycloak, cambiar.format("true"))


def sin_ajenos(erp):
    assert not AJENOS.search(f"{erp.title()} {erp.inner_text('body')}")


def test_RF_LIC_01_E3_E9_E16_solo_con_el_basico_usuarios_funciona_y_nada_nombra_otro_paquete(
        keycloak, erp, secreto_elena):  # noqa: F811
    errores = []
    entrar_elena(keycloak, erp, secreto_elena)
    erp.on("console", lambda m: errores.append(m.text) if m.type in ("error", "warning") else None)
    erp.on("pageerror", lambda e: errores.append(str(e)))

    assert menu(erp) == [INICIO, "Usuarios", "Perfiles y permisos", "Dispositivos", CUENTA]
    sin_ajenos(erp)

    # E9: Usuarios se abre y muestra la ficha de una persona
    erp.get_by_role("navigation").get_by_role("link", name="Usuarios").click()
    expect(titulo(erp)).to_have_text(USUARIOS["title"])
    erp.get_by_role("table", name=USUARIOS["list"]).get_by_role("button", name="Luis Rojas").click()
    ficha = erp.get_by_role("complementary", name=USUARIOS["panel"]["label"])
    expect(ficha.get_by_role("heading", name="Luis Rojas")).to_be_visible()
    sin_ajenos(erp)

    # E3: la dirección de Compras hace lo mismo que una que no existe
    for ruta in ("/no-existe", "/compras", "/compras/ordenes/1"):
        with erp.expect_response("**/api/me/authorization") as respuesta:
            erp.goto(ruta)
        # E16: lo que llega del servidor tampoco nombra otro módulo, aunque la pantalla no lo muestre
        assert respuesta.value.json()["availableModules"] == ["users", "profiles", "devices"]
        assert not AJENOS.search(respuesta.value.text())
        expect(titulo(erp)).to_have_text("Hola, Elena Paredes")
        assert erp.url.endswith(":4200/")
        assert menu(erp) == [INICIO, "Usuarios", "Perfiles y permisos", "Dispositivos", CUENTA]
        sin_ajenos(erp)
    assert not errores


def test_RF_LIC_01_E3_E4_contratado_sin_permiso_dice_sin_acceso_y_sin_contratar_lleva_a_inicio(
        keycloak, erp, perfiles_sin_contratar):
    entrar(keycloak, erp, "luis")
    erp.goto("/perfiles")
    expect(titulo(erp)).to_have_text(SIN_ACCESO["heading"])

    # La persona sigue en esa dirección cuando el paquete se quita: al volver a la pestaña llega a Inicio
    perfiles_sin_contratar()
    erp.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(titulo(erp)).to_have_text("Hola, Luis Rojas")
    assert erp.url.endswith(":4200/")

    erp.goto("/perfiles")
    expect(titulo(erp)).to_have_text("Hola, Luis Rojas")
    assert erp.url.endswith(":4200/")
