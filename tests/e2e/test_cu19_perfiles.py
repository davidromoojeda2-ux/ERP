"""CU-19, historias 2 y 4: los perfiles, un módulo a la vez, y su efecto en quien los usa (specs/007, T062), y lo que
evita dejar la tienda sin control (T068).

Hoy solo existen los módulos Usuarios, Perfiles y permisos y Dispositivos, y todos piden el código del celular. Por eso
quien usa el perfil es Beatriz, que puede entrar con código: durante la prueba deja de ser Administradora.
"""
import json

import pytest
from playwright.sync_api import expect

from conftest import RAIZ, escribir, pagina_erp, sql
from test_cu19_ingreso import (  # noqa: F401 (fixtures)
    BEATRIZ, beatriz_sin_celular, clave_manual, codigo, secreto_elena, teclear)
from test_cu19_menu import MIRAFLORES, ROCIO, entrar, menu, perfil_de_rocio, titulo  # noqa: F401 (fixture)
from test_cu19_usuarios import entrar_elena, interruptor, ventana
from test_h1_web import cerrar, pagina_de_ingreso, revisar_accesibilidad

TEXTOS = json.loads((RAIZ / "web/projects/erp-admin/src/i18n/es-PE.json").read_text(encoding="utf-8"))
PERFILES = TEXTOS["profiles"]
EDITOR, NIVELES = PERFILES["editor"], PERFILES["editor"]["levels"]
REVISAR, CREAR, APAGAR = PERFILES["reviewDialog"], PERFILES["createDialog"], PERFILES["deactivateDialog"]
USUARIOS, CARGAR = TEXTOS["users"], TEXTOS["failures"]["loadTheirs"]
ELENA = "01940000-0000-7000-8000-000000000005"
INICIALES = ["Administrador", "Gerente", "Supervisor", "Cajero", "Vendedor", "Almacenero", "Técnico", "Comprador",
             "Contador", "Recursos humanos"]


def permisos(keycloak, clave):
    """Los permisos guardados de un perfil, por su nombre sin tildes ni mayúsculas."""
    return sql(keycloak, f"""select permission_code from identity.profile_permission
        join identity.profile on profile.id = profile_id where name_key = '{clave}' order by 1""").split()


def limites(keycloak, clave):
    """Los que rigen: uno de un módulo que la tienda no tiene se guarda, pero no vale ni se copia (T057)."""
    return sql(keycloak, f"""select limit_type, value from identity.v_profile_limit
        join identity.profile on profile.id = profile_id where name_key = '{clave}' order by 1""").split()


def anotar_errores(pagina, *esperados):
    """`esperados`: las respuestas que la prueba provoca a propósito; el navegador las anota igual."""
    esperados = [f"the server responded with a status of {codigo}" for codigo in esperados]
    errores = []
    pagina.on("console", lambda m: errores.append(m.text) if m.type in ("error", "warning")
              and not any(e in m.text for e in esperados) else None)
    pagina.on("pageerror", lambda e: errores.append(str(e)))
    return errores


def abrir_perfiles(erp):
    erp.get_by_role("navigation").get_by_role("link", name=PERFILES["title"]).click()
    expect(titulo(erp)).to_have_text(PERFILES["title"])
    return erp.get_by_role("table", name=PERFILES["list"])


def abrir_modulo(erp, nombre):
    erp.get_by_role("navigation", name=EDITOR["modules"]).get_by_role("button", name=nombre).click()
    modulo = erp.get_by_role("region", name=nombre, exact=True)
    expect(modulo).to_be_visible()
    return modulo


def nivel(modulo, nombre):
    return modulo.get_by_role("radio", name=NIVELES[nombre], exact=True)


def revisar(erp, nombre):
    revisar_accesibilidad(erp, nombre)
    # Termina en 320 px: nada se sale de la ventana y ningún aviso se encoge hasta esconder su texto
    anchas = "ventanas => ventanas.filter(v => v.scrollWidth > v.clientWidth).length"
    assert erp.locator("dialog[open]").evaluate_all(anchas) == 0
    cortados = "avisos => avisos.filter(a => a.scrollHeight > a.clientHeight).map(a => a.textContent)"
    assert erp.locator("ts-banner").evaluate_all(cortados) == []
    erp.set_viewport_size({"width": 1440, "height": 900})


def guardar(erp, perfil, motivo):
    erp.get_by_role("button", name=EDITOR["review"]).click()
    resumen = ventana(erp, REVISAR["heading"].format(name=perfil))
    resumen.get_by_label(PERFILES["reason"]).fill(motivo)
    resumen.get_by_role("button", name=REVISAR["submit"]).click()
    expect(resumen).to_be_hidden()
    # RNF-30: lo cuenta el aviso de resultado, sin quitarle el teclado al título
    expect(erp.locator("ts-toaster")).to_have_text(EDITOR["saved"].format(name=perfil))
    expect(titulo(erp)).to_be_focused()


@pytest.fixture
def otra(chromium_erp):
    """El navegador de la otra persona."""
    yield from pagina_erp(chromium_erp)


@pytest.fixture
def beatriz_con(keycloak, beatriz_sin_celular):  # noqa: F811
    """Cambia el perfil de Beatriz por otro, solo en Miraflores; al terminar vuelve a ser Administradora."""
    def cambiar(clave):
        sql(keycloak, f"""update identity.user_profile set branch_id = '{MIRAFLORES}',
            profile_id = (select id from identity.profile where name_key = '{clave}') where user_id = '{BEATRIZ}'""")

    sql(keycloak, f"update identity.app_user set phone_connected_at = null where id = '{BEATRIZ}'")
    yield cambiar
    sql(keycloak, f"""update identity.user_profile set branch_id = null,
        profile_id = (select id from identity.profile where code = 'ADMIN') where user_id = '{BEATRIZ}'""")


def test_CU_19_E8_E11_y_E15_ve_los_perfiles_cambia_acciones_y_las_descarta(
        keycloak, erp, secreto_elena):  # noqa: F811
    entrar_elena(keycloak, erp, secreto_elena)
    errores = anotar_errores(erp)
    antes = permisos(keycloak, "cajero")

    # CU-19-E8: los doce iniciales, con sus módulos, cuántos los usan y si están activos
    lista = abrir_perfiles(erp)
    assert erp.title() == PERFILES["tab"]
    expect(lista.locator("tbody tr")).to_have_count(12)
    expect(erp.get_by_text("12 perfiles")).to_be_visible()
    for nombre in INICIALES:
        expect(lista.get_by_role("button", name=nombre, exact=True)).to_be_visible()
        expect(interruptor(lista, f"{nombre} activo")).to_be_checked()
    fila = lista.get_by_role("row").filter(has=erp.get_by_role("button", name="Administrador", exact=True))
    expect(fila.get_by_role("cell")).to_have_text(["Usuarios, Perfiles y permisos y Dispositivos", "2 usuarios", ""])
    revisar(erp, "cu-19-perfiles")

    # El que administra no se apaga: lo dice y sigue encendido
    interruptor(lista, "Administrador activo").click()
    expect(erp.get_by_text(PERFILES["alwaysActive"].format(name="Administrador"))).to_be_visible()
    expect(interruptor(lista, "Administrador activo")).to_be_checked()

    erp.get_by_label(PERFILES["search"]).fill("tecnico")
    expect(lista.locator("tbody tr")).to_have_count(1)
    erp.get_by_label(PERFILES["search"]).fill("")

    # CU-19-E11: «Crear» enciende «Ver»; apagar «Ver» apaga el módulo entero
    lista.get_by_role("button", name="Cajero", exact=True).click()
    expect(titulo(erp)).to_have_text("Cajero")
    modulo = abrir_modulo(erp, "Usuarios")
    expect(nivel(modulo, "none")).to_be_checked()
    interruptor(modulo, "Crear").check()
    expect(interruptor(modulo, "Ver")).to_be_checked()
    expect(nivel(modulo, "custom")).to_be_checked()
    expect(erp.get_by_text(EDITOR["changes"].format(count=2))).to_be_visible()
    revisar(erp, "cu-19-perfil")
    interruptor(modulo, "Ver").uncheck()
    expect(modulo.get_by_role("switch", checked=True)).to_have_count(0)
    expect(nivel(modulo, "none")).to_be_checked()

    # El nivel también se elige solo con el teclado
    nivel(modulo, "none").focus()
    erp.keyboard.press("ArrowRight")
    expect(nivel(modulo, "view")).to_be_checked()
    expect(interruptor(modulo, "Ver")).to_be_checked()

    # CU-19-E15: descartar, o salir de la pantalla, deja el perfil como estaba
    erp.get_by_role("button", name=EDITOR["discard"]).click()
    expect(nivel(modulo, "none")).to_be_checked()
    expect(erp.get_by_text(EDITOR["unchanged"])).to_be_visible()
    expect(erp.get_by_role("button", name=EDITOR["review"])).to_be_disabled()
    interruptor(modulo, "Ver").check()
    erp.get_by_role("link", name=EDITOR["back"]).click()
    lista.get_by_role("button", name="Cajero", exact=True).click()
    modulo = abrir_modulo(erp, "Usuarios")
    expect(interruptor(modulo, "Ver")).not_to_be_checked()
    assert permisos(keycloak, "cajero") == antes
    assert not errores


def test_CU_19_E9_E14_y_E17_crea_copiando_guarda_con_motivo_y_apaga(
        keycloak, erp, otra, secreto_elena, beatriz_con):  # noqa: F811
    entrar_elena(keycloak, erp, secreto_elena)
    errores = anotar_errores(erp)
    lista = abrir_perfiles(erp)

    # CU-19-E10: el nombre repetido se avisa al salir del campo
    erp.get_by_role("button", name=PERFILES["create"]).click()
    crear = ventana(erp, CREAR["heading"])
    crear.get_by_label(CREAR["name"]).fill("CAJERO")
    crear.get_by_label(CREAR["name"]).press("Tab")
    expect(crear.get_by_text(PERFILES["errors"]["exists"].format(name="Cajero"))).to_be_visible()
    revisar(erp, "cu-19-crear-perfil")

    # CU-19-E9: nace con lo mismo que Cajero
    crear.get_by_label(CREAR["name"]).fill("Cajero de campaña")
    copiar = crear.get_by_label(CREAR["copyFrom"])
    copiar.click()
    assert copiar.evaluate("e => getComputedStyle(e, '::picker(select)').borderRadius") == "18px", "lista de la marca"
    erp.keyboard.press("Escape")
    expect(crear, "Escape cierra la lista, no la ventana").to_be_visible()
    copiar.select_option(label="Cajero")
    crear.get_by_role("button", name=CREAR["submit"]).click()
    expect(titulo(erp)).to_have_text("Cajero de campaña")
    assert permisos(keycloak, "cajero de campana") == permisos(keycloak, "cajero")
    assert limites(keycloak, "cajero de campana") == limites(keycloak, "cajero")

    # CU-19-E14: sin motivo no se guarda. El botón se anuncia apagado, pero al pulsarlo dice qué falta
    modulo = abrir_modulo(erp, "Usuarios")
    nivel(modulo, "view").check()
    erp.get_by_role("button", name=EDITOR["review"]).click()
    resumen = ventana(erp, REVISAR["heading"].format(name="Cajero de campaña"))
    expect(resumen.get_by_text(REVISAR["nobody"])).to_be_visible()
    resumen.get_by_role("button", name=REVISAR["submit"]).press("Enter")
    expect(resumen.get_by_text(PERFILES["errors"]["reason"])).to_be_visible()
    erp.keyboard.press("Escape")
    expect(resumen).to_be_hidden()
    expect(erp.get_by_role("button", name=EDITOR["review"])).to_be_focused()
    assert permisos(keycloak, "cajero de campana") == permisos(keycloak, "cajero")
    guardar(erp, "Cajero de campaña", "Revisan quién trabaja en la campaña")

    # CU-19-E9: cambiar la copia no cambia a Cajero, y copiar la copia trae sus permisos
    assert permisos(keycloak, "cajero de campana") == [*permisos(keycloak, "cajero"), "user:view"]
    assert "user:view" not in permisos(keycloak, "cajero")

    # Beatriz entra con ese perfil: ve Usuarios y no Perfiles
    beatriz_con("cajero de campana")
    otra.goto("/")
    pagina_de_ingreso(otra)
    escribir(otra, "beatriz", keycloak.clave("beatriz"))
    expect(otra.get_by_role("heading", level=1)).to_have_text("Conecta tu celular")
    teclear(otra, codigo(clave_manual(otra)))
    otra.keyboard.press("Enter")
    expect(titulo(otra)).to_have_text("Hola, Beatriz Luna")
    assert "Usuarios" in menu(otra) and PERFILES["title"] not in menu(otra)

    # CU-19-E14: al guardar, su menú cambia sin volver a entrar
    modulo = abrir_modulo(erp, PERFILES["title"])
    nivel(modulo, "view").check()
    erp.get_by_role("button", name=EDITOR["review"]).click()
    resumen = ventana(erp, REVISAR["heading"].format(name="Cajero de campaña"))
    expect(resumen.get_by_text("Beatriz Luna")).to_be_visible()
    revisar(erp, "cu-19-revisar-cambios")
    resumen.get_by_role("button", name=PERFILES["cancel"]).click()
    guardar(erp, "Cajero de campaña", "Consultan los perfiles")
    volver_a_la_pestana(otra)
    expect(otra.get_by_role("navigation").get_by_role("link", name=PERFILES["title"])).to_be_visible()

    # Beatriz lo mira, pero no puede cambiar nada
    abrir_perfiles(otra)
    expect(otra.get_by_role("button", name=PERFILES["create"])).to_have_count(0)
    otra.get_by_role("button", name="Cajero de campaña", exact=True).click()
    expect(otra.get_by_text(EDITOR["readOnly"])).to_be_visible()
    expect(otra.get_by_role("button", name=EDITOR["review"])).to_have_count(0)
    revisar(otra, "cu-19-perfil-solo-ver")

    # CU-19-E17: apagarlo nombra a quien lo usa y pide el motivo; ella pierde el acceso
    erp.get_by_role("link", name=EDITOR["back"]).click()
    activo = interruptor(lista, "Cajero de campaña activo")
    activo.click()
    apagar = ventana(erp, APAGAR["heading"].format(name="Cajero de campaña"))
    expect(apagar.get_by_text(APAGAR["one"].format(names="Beatriz Luna"))).to_be_visible()
    apagar.get_by_role("button", name=APAGAR["submit"]).press("Enter")
    expect(apagar.get_by_text(PERFILES["errors"]["reason"])).to_be_visible()
    revisar(erp, "cu-19-apagar-perfil")
    apagar.get_by_label(PERFILES["reason"]).fill("Terminó la campaña")
    apagar.get_by_role("button", name=APAGAR["submit"]).click()
    expect(apagar).to_be_hidden()
    expect(activo).not_to_be_checked()
    volver_a_la_pestana(otra)
    expect(otra.get_by_text(EDITOR["readOnly"])).to_have_count(0)
    expect(titulo(otra)).to_have_text(TEXTOS["session"]["notices"]["NO_PROFILE"]["heading"])

    # Encenderlo no pide motivo y ella lo recupera
    activo.click()
    expect(activo).to_be_checked()
    volver_a_la_pestana(otra)
    expect(otra.get_by_role("navigation").get_by_role("link", name="Usuarios")).to_be_visible()
    assert not errores

    erp.get_by_role("navigation").get_by_role("link", name=TEXTOS["menu"]["home"]).click()
    cerrar(erp)


def volver_a_la_pestana(pagina):
    """Pregunta por sus permisos sin recargar ni entrar otra vez, como al volver a la pestaña."""
    with pagina.expect_response("**/api/me/authorization"):
        pagina.evaluate("document.dispatchEvent(new Event('visibilitychange'))")


def pedir_directo(pagina, metodo, ruta, cuerpo=None):
    """Una solicitud sin pasar por la pantalla, con la sesión de quien usa el navegador y la versión de ahora."""
    return pagina.evaluate("""async ([metodo, ruta, cuerpo]) => {
        const ficha = await fetch(ruta.replace(/\\/(profiles|preview)$/, ''));
        const token = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN=')).split('=')[1];
        const r = await fetch(ruta, { method: metodo, body: JSON.stringify(cuerpo), headers: {
            'Content-Type': 'application/json', 'X-XSRF-TOKEN': token, 'If-Match': ficha.headers.get('ETag') ?? '"1"' } });
        const datos = await r.json();
        return [r.status, datos.code, (datos.errors ?? []).map((e) => e.code)];
    }""", [metodo, ruta, cuerpo])


def id_del_perfil(keycloak, clave):
    return sql(keycloak, f"select id from identity.profile where name_key = '{clave}'").strip()


def rechazados(keycloak, usuario):
    return int(sql(keycloak, f"select count(*) from audit.audit_entry where outcome = 'DENIED' and actor_id = '{usuario}'"))


def perfiles_de(keycloak, usuario):
    return sql(keycloak, f"""select name from identity.user_profile join identity.profile on profile.id = profile_id
        where user_id = '{usuario}' order by 1""").splitlines()


def abrir_ficha(pagina, nombre):
    pagina.get_by_role("navigation").get_by_role("link", name="Usuarios").click()
    pagina.get_by_role("table", name=USUARIOS["list"]).get_by_role("button", name=nombre).click()
    return pagina.get_by_role("complementary", name=USUARIOS["panel"]["label"])


def test_CU_19_E31_dos_administradoras_cambian_lo_mismo_y_nadie_pisa_a_nadie(
        keycloak, erp, otra, secreto_elena, beatriz_con, perfil_de_rocio):  # noqa: F811
    entrar_elena(keycloak, erp, secreto_elena)
    errores = anotar_errores(erp, 409)
    abrir_perfiles(erp)
    erp.get_by_role("button", name=PERFILES["create"]).click()
    crear = ventana(erp, CREAR["heading"])
    crear.get_by_label(CREAR["name"]).fill("Promotor de feria")
    crear.get_by_role("button", name=CREAR["submit"]).click()
    expect(titulo(erp)).to_have_text("Promotor de feria")

    otra.goto("/")
    pagina_de_ingreso(otra)
    escribir(otra, "beatriz", keycloak.clave("beatriz"))
    expect(otra.get_by_role("heading", level=1)).to_have_text("Conecta tu celular")
    teclear(otra, codigo(clave_manual(otra)))
    otra.keyboard.press("Enter")
    expect(titulo(otra)).to_have_text("Hola, Beatriz Luna")

    # Las dos abren el mismo perfil; Beatriz guarda primero
    interruptor(abrir_modulo(erp, "Usuarios"), "Crear").check()
    abrir_perfiles(otra).get_by_role("button", name="Promotor de feria", exact=True).click()
    nivel(abrir_modulo(otra, "Usuarios"), "view").check()
    guardar(otra, "Promotor de feria", "Consultan quién trabaja")

    erp.get_by_role("button", name=EDITOR["review"]).click()
    resumen = ventana(erp, REVISAR["heading"].format(name="Promotor de feria"))
    resumen.get_by_label(PERFILES["reason"]).fill("Registran a su gente")
    resumen.get_by_role("button", name=REVISAR["submit"]).click()
    expect(resumen).to_be_hidden()
    aviso = erp.get_by_role("alert")
    expect(aviso).to_contain_text("Beatriz Luna cambió este perfil a las ")
    expect(titulo(erp)).to_be_focused()
    expect(interruptor(abrir_modulo(erp, "Usuarios"), "Crear")).to_be_checked()
    expect(erp.get_by_role("button", name=EDITOR["review"])).to_be_disabled()
    revisar(erp, "cu-19-perfil-choque")
    assert permisos(keycloak, "promotor de feria") == ["user:view"]

    # Con su versión a la vista, el cambio se hace encima y no se pierde ninguno
    aviso.get_by_role("button", name=CARGAR).click()
    expect(aviso).to_have_count(0)
    modulo = abrir_modulo(erp, "Usuarios")
    expect(interruptor(modulo, "Ver")).to_be_checked()
    expect(interruptor(modulo, "Crear")).not_to_be_checked()
    interruptor(modulo, "Crear").check()
    guardar(erp, "Promotor de feria", "Registran a su gente")
    assert permisos(keycloak, "promotor de feria") == ["user:create", "user:view"]

    # Lo mismo con los perfiles de una persona
    ficha = abrir_ficha(erp, "Rocío")
    ficha.get_by_role("button", name=USUARIOS["panel"]["assign"]).click()
    asignar = erp.get_by_role("dialog")
    expect(asignar).to_be_visible()
    cajero = {"profileId": id_del_perfil(keycloak, "cajero"), "allBranches": False, "branchIds": [MIRAFLORES]}
    assert pedir_directo(otra, "PUT", f"/api/users/{ROCIO}/profiles",
                         {"assignments": [cajero], "reason": "Cubre la caja"})[0] == 200
    asignar.get_by_label(USUARIOS["form"]["reason"]).fill("Todavía no empieza")
    asignar.get_by_label(USUARIOS["assignDialog"]["add"]).select_option(label="Vendedor")
    interruptor(asignar, "Miraflores").check()
    asignar.get_by_role("button", name=USUARIOS["assignDialog"]["addButton"]).click()
    asignar.get_by_role("button", name=USUARIOS["assignDialog"]["submit"]).click()
    expect(asignar.get_by_role("alert")).to_contain_text("Beatriz Luna cambió esta cuenta a las ")
    expect(asignar.get_by_role("button", name=CARGAR)).to_be_focused()
    expect(asignar.get_by_role("button", name=CARGAR)).to_be_in_viewport()
    revisar(erp, "cu-19-usuario-choque")
    asignar.get_by_role("button", name=CARGAR).click()
    expect(asignar).to_be_hidden()
    expect(titulo(erp)).to_be_focused()
    expect(ficha.get_by_text("Cajero")).to_be_visible()
    assert perfiles_de(keycloak, ROCIO) == ["Cajero"]
    assert not errores


def test_CU_19_E27_a_E29_siempre_queda_quien_administre(keycloak, erp, secreto_elena, beatriz_con):  # noqa: F811
    entrar_elena(keycloak, erp, secreto_elena)
    errores = anotar_errores(erp, 403, 409, 422)
    ruta, vacio = f"/api/users/{ELENA}/profiles", {"assignments": [], "reason": "Ya no administra"}
    enviadas = []
    erp.on("request", lambda r: enviadas.append(r.url) if r.method == "PUT" else None)

    def quitarse(aviso, foto):
        ficha.get_by_role("button", name=USUARIOS["panel"]["assign"]).click()
        asignar = ventana(erp, USUARIOS["assignDialog"]["heading"].format(name="Elena Paredes"))
        asignar.get_by_role("button", name="Quitar Administrador").click()
        expect(asignar.get_by_role("alert")).to_have_text(aviso)
        asignar.get_by_label(USUARIOS["form"]["reason"]).fill("Ya no administra")
        asignar.get_by_role("button", name=USUARIOS["assignDialog"]["submit"]).press("Enter")
        revisar(erp, foto)
        assert not enviadas, "con el aviso a la vista no se envía"
        asignar.get_by_role("button", name=USUARIOS["form"]["cancel"]).click()

    # CU-19-E28: con Beatriz también de Administradora, Elena no se lo quita a sí misma
    ficha = abrir_ficha(erp, "Elena Paredes")
    antes = rechazados(keycloak, ELENA)
    quitarse(USUARIOS["errors"]["OWN_ACCOUNT"], "cu-19-propio-perfil")
    assert rechazados(keycloak, ELENA) == antes, "mirar el efecto no es un intento"
    assert pedir_directo(erp, "PUT", ruta, vacio)[:2] == [403, "OWN_ACCOUNT"]
    assert rechazados(keycloak, ELENA) == antes + 1
    enviadas.clear()

    # CU-19-E27: es la única que queda
    beatriz_con("cajero")
    quitarse(USUARIOS["errors"]["LAST_ADMINISTRATOR"], "cu-19-ultima-administradora")
    assert pedir_directo(erp, "PUT", ruta, vacio)[:2] == [409, "LAST_ADMINISTRATOR"]
    assert perfiles_de(keycloak, ELENA) == ["Administrador"]

    # CU-19-E29: su perfil conserva lo que hace falta; la pantalla no lo ofrece y el servidor lo rechaza
    abrir_perfiles(erp).get_by_role("button", name="Administrador", exact=True).click()
    for nombre in ("Usuarios", "Perfiles y permisos"):
        modulo = abrir_modulo(erp, nombre)
        expect(nivel(modulo, "none")).to_be_disabled()
        expect(modulo.get_by_role("switch", disabled=False)).to_have_count(0)
        expect(modulo.get_by_role("switch", checked=True)).not_to_have_count(0)
    antes = permisos(keycloak, "administrador")
    perfil = f"/api/profiles/{id_del_perfil(keycloak, 'administrador')}"
    sin_nada = {"permissions": [], "limits": dict.fromkeys(EDITOR["limits"], 0)}
    assert pedir_directo(erp, "POST", f"{perfil}/preview", sin_nada) == [
        422, "VALIDATION_FAILED", ["ADMINISTRATOR_PROFILE_PROTECTED"]]
    assert pedir_directo(erp, "PUT", perfil, {**sin_nada, "name": "Administrador", "reason": "Prueba"})[:2] == [
        409, "ADMINISTRATOR_PROFILE_PROTECTED"]
    assert permisos(keycloak, "administrador") == antes
    assert not errores


def test_CU_19_E32_sin_permiso_una_solicitud_directa_se_rechaza_y_queda_anotada(keycloak, erp):
    entrar(keycloak, erp, "luis")
    luis = sql(keycloak, "select id from identity.app_user where username = 'luis'").strip()
    antes, intentos = permisos(keycloak, "vendedor"), rechazados(keycloak, luis)
    cambio = {"name": "Vendedor", "permissions": ["user:view"], "limits": dict.fromkeys(EDITOR["limits"], 0),
              "reason": "Prueba"}
    estado, _, _ = pedir_directo(erp, "PUT", f"/api/profiles/{id_del_perfil(keycloak, 'vendedor')}", cambio)
    assert estado == 403
    assert permisos(keycloak, "vendedor") == antes
    # Leer la ficha y cambiarla: las dos se rechazan
    assert rechazados(keycloak, luis) == intentos + 2
    assert "profile:edit" in sql(keycloak, f"select action from audit.audit_entry where actor_id = '{luis}'").split()
