<#import "template.ftl" as layout>
<#assign falla = messagesPerField.existsError('totp')>
<@layout.registrationLayout displayMessage=!falla; section>
    <#if section = "header">
        ${msg("loginOtpTitle")}
    <#elseif section = "form">
        <p>${msg("loginOtpSubtitulo")}</p>
        <#if falla>
            <@layout.aviso id="input-error">${kcSanitize(messagesPerField.get('totp'))?no_esc}</@layout.aviso>
        </#if>
        <form id="kc-otp-login-form" action="${url.loginAction}" method="post" novalidate data-intento="${(auth.attemptedUsername)!''}">
            <@layout.codigo campo="otp" falla=falla/>
            <div data-reloj style="--van: 0%">
                <div class="regla"><span></span></div>
                <p></p>
            </div>
            <button class="boton" id="kc-login" name="login" type="submit">${msg("entrarOtp")}</button>
        </form>
        <@layout.espera/>
    </#if>
</@layout.registrationLayout>
