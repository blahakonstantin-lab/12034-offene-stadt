# Startet das Spiel ohne Grafikkarte, macht Bilder in drei Formaten und meldet Fehler.  Aufruf: python3 werkzeug/pruef.py
import asyncio, functools, http.server, os, threading
from playwright.async_api import async_playwright
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BILDER = os.environ.get('BILDER', '/tmp')
SCHRITTE = os.environ.get('SCHRITTE', "goTo(74, -428, -1)")      # JavaScript, das vor dem Bild läuft
STUFE, PORT = os.environ.get('STUFE', 'mini'), int(os.environ.get('PORT', '8123'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(H, directory=WURZEL))
threading.Thread(target=srv.serve_forever, daemon=True).start()
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        try: b = await p.chromium.launch(channel='chrome', args=ARGS)
        except Exception:
            fest = '/opt/pw-browsers/chromium'                    # in der Claude-Cloud liegt der Browser schon hier
            b = await p.chromium.launch(args=ARGS, executable_path=fest if os.path.exists(fest) else None)
        for name, w, h, touch in (('laptop', 1280, 720, False), ('handy_quer', 844, 390, True), ('handy_hoch', 390, 844, True)):
            c = await b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, service_workers='block')
            s = await c.new_page(); s.on('pageerror', lambda e: print('  FEHLER', str(e)[:300]))
            await s.add_init_script("""window.KEEP = 1; localStorage.setItem('stadt12034.quality', '"%s"')""" % STUFE)
            await s.goto(f'http://127.0.0.1:{PORT}/index.html')
            await (s.tap if touch else s.click)('#go')
            await s.wait_for_function("document.body.classList.contains('play')", timeout=240000)
            await s.evaluate("async js => { await (0, eval)('(async () => {' + js + '})()'); for (let i = 0; i < 40; i++) simulate(.05); }", SCHRITTE)
            await s.wait_for_timeout(2500); await s.screenshot(path=f'{BILDER}/{name}.png')
            print(name, await s.evaluate("[S.mode, Math.round(S.x), Math.round(S.y), R.q.id, Guard.last ? String(Guard.last) : 'keine Fehler']"))
            await c.close()
        await b.close()
asyncio.run(main())
