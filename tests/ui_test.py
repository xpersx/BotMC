# Prueba de Chromium sobre la API real y el adaptador simulado. No es WebView2.
import os, subprocess, time, urllib.request, pathlib
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parent.parent
out=root/'screenshots';out.mkdir(exist_ok=True)
server=subprocess.Popen(['node','tests/preview.mjs'],cwd=root,env={**os.environ,'DEMO':'1'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
try:
    for _ in range(50):
        try: urllib.request.urlopen('http://127.0.0.1:1420/bootstrap',timeout=.2);break
        except OSError: time.sleep(.1)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':1280,'height':840},device_scale_factor=1)
        errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto('http://127.0.0.1:1420');page.get_by_role('heading',name='Minería principal').wait_for();page.wait_for_timeout(1200)
        page.screenshot(path=str(out/'01-panel-simulado.png'))
        tabs=['Conexión','Panel','Control','Minería','Granjas','Pesca','Madera','Combate','Jugadores','Utilidades','Registro','Ajustes']
        for tab in tabs:
            page.locator('nav').get_by_role('button',name=tab,exact=True).click();assert page.locator('#content').inner_text().strip();print('OK pestaña',tab)
            if tab=='Minería':page.screenshot(path=str(out/'02-mineria.png'))
        page.locator('#add').click();page.locator('#user').fill('BotPrueba');page.locator('#label').fill('Cuenta QA');page.get_by_role('button',name='Guardar cuenta').click();page.get_by_role('heading',name='Cuenta QA').wait_for();assert page.locator('#count').inner_text()=='3/10';print('OK crear cuenta')
        page.locator('#toggleConnect').click();page.wait_for_timeout(1200);assert 'En línea' in page.locator('#hero').inner_text();print('OK conexión simulada')
        page.locator('#tabs').get_by_role('button',name='Control',exact=True).click();page.locator('#manual').check();page.wait_for_timeout(100);page.keyboard.down('w');page.keyboard.up('w');print('OK control manual sin error de UI')
        page.on('dialog',lambda d:d.accept());page.locator('#remove').click();page.wait_for_function("document.querySelector('#count').textContent === '2/10'");print('OK eliminar cuenta')
        page.locator('#close').click();page.get_by_role('heading',name='¿Cerrar o seguir trabajando?').wait_for();page.screenshot(path=str(out/'03-dialogo-cierre.png'));page.get_by_role('button',name='Cancelar',exact=True).click();assert not page.locator('#closeDialog').is_visible();print('OK diálogo de cierre')
        assert not errors,errors;print('OK sin excepciones JavaScript de página');browser.close()
finally:
    server.terminate()
    try: server.wait(timeout=5)
    except subprocess.TimeoutExpired:server.kill()
