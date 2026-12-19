from io import BytesIO
from PIL import Image, ImageChops, ImageStat
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/?zone=pb&rev=e6971d8'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    page.on('pageerror', lambda error: print(error))
    page.goto(url)
    page.wait_for_selector('button:enabled', timeout=6000)
    assert page.locator('option').count() == 384
    assert page.evaluate('document.body.scrollWidth <= innerWidth')
    assert all(button.bounding_box()['width'] >= 48 for button in page.locator('button').all())
    canvas = page.locator('canvas')
    initial = canvas.screenshot()
    session = page.context.new_cdp_session(page)

    def touch(event, points):
        session.send('Input.dispatchTouchEvent', dict(type='touch'+event,
                     touchPoints=[dict(x=x,y=300,id=i) for i,x in enumerate(points)]))

    for start, end in [([140],[235]), ([140,240],[80,300])]:
        before = canvas.screenshot()
        touch('Start', start)
        touch('Move', end)
        touch('End', [])
        assert canvas.screenshot() != before
    assert not page.locator("select").input_value(), "gesture selected mesh"
    page.get_by_label('Restablecer vista').tap()
    diff = ImageChops.difference(Image.open(BytesIO(initial)), Image.open(BytesIO(canvas.screenshot())))
    assert max(ImageStat.Stat(diff).mean) < 2, ImageStat.Stat(diff).mean
    for x in range(120,280,15):
        page.touchscreen.tap(x,300)
        if page.locator('select').input_value():
            break
    assert page.locator('select').input_value()
    page.evaluate("document.addEventListener('bim-selection', e => window.selectionDetail = e.detail)")
    page.locator('select').select_option(index=2)
    assert page.evaluate("window.selectionDetail.globalId") == page.locator("select").input_value()
    assert page.locator('output').inner_text() == 'IFC '+page.locator('select').input_value()
    page.locator("#prepare").tap()
    assert "Sin envío" in page.inner_text("#work")
    page.get_by_label('Acercar').focus()
    before = canvas.screenshot()
    page.keyboard.press('Enter')
    assert canvas.screenshot() != before
    page.goto(url.replace('pb','unknown'))
    page.get_by_text('Zona o versión de referencia desconocida').wait_for()
    assert page.locator('select').is_disabled()
    print('PASS', browser.version)
    browser.close()
server.shutdown()
