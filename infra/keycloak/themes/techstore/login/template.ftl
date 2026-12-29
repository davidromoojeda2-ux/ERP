<#macro registrationLayout bodyClass="" displayInfo=false displayMessage=true displayRequiredFields=false>
<!DOCTYPE html>
<html lang="${lang}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>${title!}</title>
    <link rel="icon" type="image/svg+xml" href="${url.resourcesPath}/img/favicon.svg">
    <link rel="preload" as="font" type="font/woff2" crossorigin href="${url.resourcesPath}/fonts/barlow-latin-600-normal.woff2">
    <link rel="stylesheet" href="${url.resourcesPath}/css/ingreso.css">
    <script type="module" src="${url.resourcesPath}/js/ingreso.js"></script>
    <#-- De la plantilla base: avisa si el ingreso terminó o empezó de nuevo en otra pestaña -->
    <script type="module">
        <#outputformat "JavaScript">
        import { startSessionPolling, checkAuthSession } from ${(url.resourcesPath + "/js/authChecker.js")?c};
        startSessionPolling(${url.ssoLoginInOtherTabsUrl?c});
        <#if authenticationSession??>
        checkAuthSession(${authenticationSession.authSessionIdHash?c});
        </#if>
        </#outputformat>
    </script>
</head>
<body data-page-id="login-${pageId}">
    <#include "placa.ftl">
    <main class="paso<#if pageId == 'login-config-totp'> paso--ancho</#if>">
        <p class="marca">${realm.displayName!}</p>
        <h1 id="kc-page-title"><#nested "header"></h1>
        <#if displayMessage && message?has_content && (message.type != 'warning' || !isAppInitiatedAction??)>
            <@aviso tipo=message.type>${kcSanitize(message.summary)?no_esc}</@aviso>
        </#if>
        <#nested "form">
        <#if displayInfo><#nested "info"></#if>
    </main>
</body>
</html>
</#macro>

<#macro aviso tipo="error" id="">
    <p class="aviso aviso--${(tipo == 'error')?then('falla', 'info')}" role="${(tipo == 'error')?then('alert', 'status')}"<#if id?has_content> id="${id}"</#if>><span><#nested></span></p>
</#macro>

<#-- El quinto fallo de un usuario: ingreso.js lo muestra en lugar del formulario (CU-19-E38) -->
<#macro espera>
    <template data-espera>
        <h1 id="kc-page-title" tabindex="-1">${msg("esperaTitle")}</h1>
        <p>${msg("esperaMotivo")}</p>
        <a class="boton boton--sec" href="${url.loginRestartFlowUrl}">${msg("esperaVolver")}</a>
    </template>
</#macro>

<#-- Las casillas las dibuja ingreso.js, que guarda el código en el campo oculto -->
<#macro codigo campo falla=false>
    <input type="hidden" id="${campo}" name="${campo}" value="">
    <div class="codigo" role="group" aria-label="${msg("codigoDe6")}" data-codigo="${campo}"<#if falla> data-error="input-error"</#if>></div>
</#macro>
