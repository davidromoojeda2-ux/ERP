"""CU-19, historia 3: crear a una persona, su primer ingreso y sus perfiles (specs/007, T053).

Solo el Administrador tiene hoy los permisos de usuarios: Elena entra con su contraseña y su código.
Luis, sin esos permisos, no ve el módulo ni su dirección (CU-19-E1 a CU-19-E3, nota de T027).
"""
import json
import time

from playwright.sync_api import expect

from conftest import RAIZ, escribir, sql
from test_cu19_ingreso import codigo, esperar_codigo_nuevo, secreto_elena, teclear  # noqa: F401 (fixture)
from test_cu19_menu import entrar, menu, titulo
from test_h1_web import cerrar, pagina_de_ingreso, revisar_accesibilidad

TEXTOS = json.loads((RAIZ / "web/projects/erp-admin/src/i18n/es-PE.json").read_text(encoding="utf-8"))
USUARIOS, SIN_ACCESO, INICIO = TEXTOS["users"], TEXTOS["denied"], TEXTOS["menu"]["home"]
FORMULARIO, ERRORES = USUARIOS["form"], USUARIOS["errors"]


def entrar_elena(keycloak, erp, secreto):
    erp.goto("/")
    pagina_de_ingreso(erp)
    escribir(erp, "elena", keycloak.clave("elena"))
    expect(erp.get_by_role("heading", level=1)).to_have_text("Escribe tu código")
    esperar_codigo_nuevo()
    teclear(erp, codigo(secreto))
    erp.keyboard.press("Enter")
    expect(titulo(erp)).to_have_text("Hola, Elena Paredes")


def ventana(erp, nombre):
    return erp.get_by_role("dialog", name=nombre)


def interruptor(zona, nombre):
    return zona.get_by_role("switch", name=nombre, exact=True)


def test_CU_19_E18_a_E26_crea_a_una_persona_le_da_perfiles_y_ella_crea_su_contrasena(
        keycloak, erp, secreto_elena):  # noqa: F811
    errores = []
    # El 409 del usuario repetido es parte de la prueba; el navegador lo anota igual
    esperado = "the server responded with a status of 409"
    erp.on("console", lambda m: errores.append(m.text) if m.type in ("error", "warning") and esperado not in m.text
           else None)
    erp.on("pageerror", lambda e: errores.append(str(e)))
    usuario = f"cquispe{int(time.time()) % 100000}"

    entrar_elena(keycloak, erp, secreto_elena)
    # Antes de entrar, la web pregunta por la sesión y recibe 401: eso no es un error de la pantalla
    errores.clear()
    # CU-19-E1: con el permiso, el módulo sale en su menú y se abre
    assert "Usuarios" in menu(erp)
    erp.get_by_role("navigation").get_by_role("link", name="Usuarios").click()
    expect(titulo(erp)).to_have_text(USUARIOS["title"])
    lista = erp.get_by_role("table", name=USUARIOS["list"])
    expect(lista.get_by_role("button", name="Luis Rojas")).to_be_visible()
    assert erp.title() == USUARIOS["tab"]
    revisar_accesibilidad(erp, "cu-19-usuarios")
    erp.set_viewport_size({"width": 1440, "height": 900})

    # CU-19-E2: la búsqueda filtra la lista
    erp.get_by_label(USUARIOS["search"]).fill("rojas")
    expect(lista.get_by_role("button", name="Ana Torres")).to_have_count(0)
    expect(lista.get_by_role("button", name="Luis Rojas")).to_be_visible()
    erp.get_by_label(USUARIOS["search"]).fill("")

    # RNF-29: vacío, cada dato que falta dice qué hacer junto al campo
    erp.get_by_role("button", name=USUARIOS["create"]).click()
    crear = ventana(erp, USUARIOS["createDialog"]["heading"])
    crear.get_by_role("button", name=USUARIOS["createDialog"]["submit"]).click()
    expect(crear.get_by_text(ERRORES["displayName"])).to_be_visible()
    expect(crear.get_by_text(ERRORES["profile"])).to_be_visible()
    expect(crear.get_by_text(ERRORES["branches"])).to_be_visible()
    revisar_accesibilidad(erp, "cu-19-crear-errores")
    erp.set_viewport_size({"width": 1440, "height": 900})

    # CU-19-E21: un usuario que ya existe se corrige en su campo, con la respuesta del servidor
    crear.get_by_label(FORMULARIO["displayName"]).fill("Carla Quispe")
    crear.get_by_label(FORMULARIO["username"]).fill("luis")
    crear.get_by_label(FORMULARIO["profile"]).select_option(label="Cajero")
    interruptor(crear, "Miraflores").check()
    crear.get_by_role("button", name=USUARIOS["createDialog"]["submit"]).click()
    expect(crear.get_by_text(ERRORES["USERNAME_TAKEN"])).to_be_visible()
    expect(crear.get_by_label(FORMULARIO["username"])).to_have_attribute("aria-invalid", "true")

    # CU-19-E18: se crea con su perfil y la contraseña temporal se ve una sola vez
    crear.get_by_label(FORMULARIO["username"]).fill(usuario)
    crear.get_by_role("button", name=USUARIOS["createDialog"]["submit"]).click()
    contrasena = ventana(erp, "Contraseña de Carla Quispe")
    expect(contrasena.get_by_text(USUARIOS["created"]["message"])).to_be_visible()
    temporal = contrasena.locator("ts-secret-box .secret").inner_text()
    assert len(temporal.strip()) >= 12
    revisar_accesibilidad(erp, "cu-19-contrasena-temporal")
    erp.set_viewport_size({"width": 1440, "height": 900})
    contrasena.get_by_role("button", name=USUARIOS["created"]["done"]).click()
    expect(contrasena).to_be_hidden()
    assert temporal not in erp.inner_text("body")

    ficha = erp.get_by_role("complementary", name=USUARIOS["panel"]["label"])
    expect(ficha.get_by_role("heading", name="Carla Quispe")).to_be_visible()
    expect(ficha.get_by_text("Miraflores")).to_be_visible()
    assert sql(keycloak, f"select count(*) from identity.app_user where username = '{usuario}'").strip() == "1"

    # CU-19-E23 y CU-19-E24: otro perfil en otra sucursal, con lo que eso le abre antes de guardar
    ficha.get_by_role("button", name=USUARIOS["panel"]["assign"]).click()
    perfiles = ventana(erp, "Perfiles de Carla Quispe")
    perfiles.get_by_label(USUARIOS["assignDialog"]["add"]).select_option(label="Vendedor")
    interruptor(perfiles, "San Isidro").check()
    perfiles.get_by_role("button", name=USUARIOS["assignDialog"]["addButton"]).click()
    expect(perfiles.get_by_role("button", name="Quitar Vendedor")).to_be_visible()
    expect(perfiles.get_by_role("status")).not_to_have_text(USUARIOS["assignDialog"]["checking"])
    perfiles.get_by_role("button", name=USUARIOS["assignDialog"]["submit"]).click()
    expect(perfiles.get_by_text(ERRORES["reason"])).to_be_visible()
    perfiles.get_by_label(FORMULARIO["reason"]).fill("Cubre las vacaciones de marzo")
    perfiles.get_by_role("button", name=USUARIOS["assignDialog"]["submit"]).click()
    expect(perfiles).to_be_hidden()
    aviso = erp.locator("ts-toaster")  # RNF-30
    expect(aviso).to_have_text(USUARIOS["assignDialog"]["saved"].format(name="Carla Quispe"))
    expect(ficha.get_by_text("Vendedor")).to_be_visible()
    expect(ficha.get_by_text("San Isidro")).to_be_visible()

    # CU-19-E25: corregir el correo con su motivo; el usuario se ve y no cambia
    ficha.get_by_role("button", name=USUARIOS["panel"]["editData"]).click()
    datos = ventana(erp, "Corregir datos de Carla Quispe")
    expect(datos.get_by_label(USUARIOS["dataDialog"]["username"])).to_have_value(usuario)
    datos.get_by_role("button", name=USUARIOS["dataDialog"]["submit"]).click()
    expect(datos.get_by_text(ERRORES["unchanged"])).to_be_visible()
    expect(datos.get_by_text(ERRORES["reasonPick"])).to_be_visible()
    datos.get_by_label(USUARIOS["dataDialog"]["email"]).fill("cquispe@example.com")
    datos.get_by_role("radio", name="Cambió de correo").check()
    revisar_accesibilidad(erp, "cu-19-corregir-datos")
    erp.set_viewport_size({"width": 1440, "height": 900})
    datos.get_by_role("button", name=USUARIOS["dataDialog"]["submit"]).click()
    expect(datos).to_be_hidden()
    expect(aviso).to_have_text(USUARIOS["dataDialog"]["saved"].format(name="Carla Quispe"))
    expect(aviso).to_be_empty(timeout=8_000)  # se va solo
    correo = sql(keycloak, f"select email from identity.app_user where username = '{usuario}'").strip()
    assert correo == "cquispe@example.com"
    assert not errores
    # Cerrar sesión está en Inicio, como para cualquiera
    erp.get_by_role("navigation").get_by_role("link", name=INICIO).click()
    cerrar(erp)

    # CU-19-E19 y CU-19-E20: su primer ingreso pide crear una contraseña propia
    erp.goto("/")
    pagina_de_ingreso(erp)
    escribir(erp, usuario, temporal.strip())
    expect(erp.get_by_role("heading", level=1)).to_have_text("Crea tu contraseña")
    propia = "mesa-cable-lima-sol-74"
    erp.fill("#password-new", propia)
    erp.fill("#password-confirm", propia)
    erp.click("#kc-update-password")
    expect(titulo(erp)).to_have_text("Hola, Carla Quispe")
    assert not [e for e in errores if "401" not in e]
    cerrar(erp)


def test_CU_19_E1_y_E3_sin_el_permiso_no_ve_usuarios_ni_su_direccion(keycloak, erp):
    entrar(keycloak, erp, "luis")
    assert "Usuarios" not in menu(erp)
    erp.goto("/usuarios")
    expect(titulo(erp)).to_have_text(SIN_ACCESO["heading"])
    expect(erp.get_by_role("table")).to_have_count(0)
    expect(erp.get_by_role("button", name=USUARIOS["create"])).to_have_count(0)
