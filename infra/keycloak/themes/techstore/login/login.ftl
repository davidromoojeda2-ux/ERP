<#import "template.ftl" as layout>
<#assign falla = messagesPerField.existsError('username','password')>
<@layout.registrationLayout displayMessage=!falla; section>
    <#if section = "header">
        ${msg("loginAccountTitle")}
    <#elseif section = "form">
        <#if falla>
            <@layout.aviso id="input-error">${kcSanitize(messagesPerField.getFirstError('username','password'))?no_esc}</@layout.aviso>
        </#if>
        <form id="kc-form-login" action="${url.loginAction}" method="post" novalidate data-completar data-intento="${(auth.attemptedUsername)!''}">
            <#if usernameHidden??>
                <#-- Keycloak ya sabe quién es: solo pide la contraseña, o entrar con otra cuenta -->
                <label class="campo"><span>${msg("username")}</span>
                    <input id="kc-attempted-username" type="text" value="${auth.attemptedUsername}" readonly autocomplete="username"></label>
                <a class="enlace" id="reset-login" href="${url.loginRestartFlowUrl}">${msg("restartLoginTooltip")}</a>
            <#else>
                <label class="campo"><span>${msg("username")}</span>
                    <input id="username" name="username" type="text" data-pide="${msg("pideUsuario")}" value="${(login.username!'')}" autofocus autocomplete="username"
                           autocapitalize="none" spellcheck="false" <#if falla>aria-invalid="true" aria-describedby="input-error"</#if>></label>
            </#if>
            <label class="campo"><span>${msg("password")}</span>
                <input id="password" name="password" type="password" data-pide="${msg("pideContrasena")}" autocomplete="current-password"
                       autocapitalize="none" autocorrect="off" spellcheck="false" <#if usernameHidden??>autofocus</#if>
                       <#if falla>aria-invalid="true" aria-describedby="input-error"</#if>></label>
            <label class="opcion"><input id="mostrar" type="checkbox" role="switch" data-mostrar="password"><span>${msg("showPassword")}</span></label>
            <input type="hidden" id="id-hidden-input" name="credentialId" <#if auth.selectedCredential?has_content>value="${auth.selectedCredential}"</#if>>
            <button class="boton" id="kc-login" name="login" type="submit">${msg("doLogIn")}</button>
        </form>
        <@layout.espera/>
    </#if>
</@layout.registrationLayout>
