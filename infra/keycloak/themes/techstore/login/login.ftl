<#import "template.ftl" as layout>
<#assign falla = messagesPerField.existsError('username','password')>
<#-- Mi cuenta abre esta página con su propio cliente (specs/009, R17) -->
<#assign cuenta = ((client.clientId)!'')?ends_with('-account')>
<#-- «Escribe tu contraseña para seguir» repetiría el título -->
<@layout.registrationLayout displayMessage=(!falla && !(cuenta && message?? && message.type == 'info')); section>
    <#if section = "header">
        ${msg(cuenta?then("actualTitle", "loginAccountTitle"))}
    <#elseif section = "form">
        <#if cuenta>
            <p>${msg("actualSubtitulo")}</p>
        </#if>
        <#if falla>
            <#-- Solo si Keycloak ya sabe quién es: si no, diría que ese usuario existe -->
            <@layout.aviso id="input-error"><#if cuenta && usernameHidden??>${msg("actualIncorrecta")}<#else>${kcSanitize(messagesPerField.getFirstError('username','password'))?no_esc}</#if></@layout.aviso>
        </#if>
        <form id="kc-form-login" action="${url.loginAction}" method="post" novalidate data-completar data-intento="${(auth.attemptedUsername)!''}">
            <#if usernameHidden?? && cuenta>
                <div class="quien">
                    <span class="bola" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="16" r="8"/><path d="M8 41C8 32 15 28 24 28S40 32 40 41"/></svg></span>
                    <span>${auth.attemptedUsername}</span>
                </div>
                <#-- Para que el gestor de contraseñas sepa de quién es -->
                <input type="text" value="${auth.attemptedUsername}" autocomplete="username" readonly hidden>
            <#elseif usernameHidden??>
                <#-- Keycloak ya sabe quién es: solo pide la contraseña, o entrar con otra cuenta -->
                <label class="campo"><span>${msg("username")}</span>
                    <input id="kc-attempted-username" type="text" value="${auth.attemptedUsername}" readonly autocomplete="username"></label>
                <a class="enlace" id="reset-login" href="${url.loginRestartFlowUrl}">${msg("restartLoginTooltip")}</a>
            <#else>
                <label class="campo"><span>${msg("username")}</span>
                    <input id="username" name="username" type="text" data-pide="${msg("pideUsuario")}" value="${(login.username!'')}" autofocus autocomplete="username"
                           autocapitalize="none" spellcheck="false" <#if falla>aria-invalid="true" aria-describedby="input-error"</#if>></label>
            </#if>
            <label class="campo"><span>${msg(cuenta?then("actualCampo", "password"))}</span>
                <input id="password" name="password" type="password" data-pide="${msg(cuenta?then("pideActual", "pideContrasena"))}" autocomplete="current-password"
                       autocapitalize="none" autocorrect="off" spellcheck="false" <#if usernameHidden??>autofocus</#if>
                       <#if falla>aria-invalid="true" aria-describedby="input-error"</#if>></label>
            <div class="fila">
                <label class="opcion"><input id="mostrar" type="checkbox" role="switch" data-mostrar="password"><span>${msg("showPassword")}</span></label>
                <#if !cuenta>
                    <a class="enlace" id="ir-olvide" href="#olvide">${msg("olvideEnlace")}</a>
                </#if>
            </div>
            <input type="hidden" id="id-hidden-input" name="credentialId" <#if auth.selectedCredential?has_content>value="${auth.selectedCredential}"</#if>>
            <button class="boton" id="kc-login" name="login" type="submit">${msg(cuenta?then("actualSeguir", "doLogIn"))}</button>
            <#if cuenta>
                <#-- Aquí Keycloak todavía no ofrece cancelar: se vuelve por la dirección del cliente. En la app se cierra la ventana -->
                <#if (client.baseUrl)?has_content>
                    <a class="enlace" id="cancelar" href="${client.baseUrl}">${msg("cancelar")}</a>
                </#if>
            <#else>
            <#-- En el celular va bajo el botón. Son dos para que el teclado siga el mismo orden que se ve: siempre hay uno oculto -->
            <a class="enlace enlace--abajo" id="ir-olvide-abajo" href="#olvide">${msg("olvideEnlace")}</a>
            </#if>
        </form>
        <#-- Sin correo (CU-08-E57): se muestra con «#olvide» y ingreso.css, sin preguntar al servidor. Es igual para todos -->
        <#if !cuenta>
        <section class="olvide">
            <span class="bola" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="16" cy="32" r="9"/><path d="M22.5 25.5L41 7M33 15L39 21M27 21L31 25"/></svg></span>
            <h1 id="olvide" tabindex="-1">${msg("olvideTitle")}</h1>
            <p>${msg("olvideMotivo")}</p>
            <a class="boton boton--sec" href="#${(usernameHidden??)?then('password', 'username')}">${msg("olvideVolver")}</a>
        </section>
        </#if>
        <@layout.espera/>
    </#if>
</@layout.registrationLayout>
