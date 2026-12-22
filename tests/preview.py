from view import *
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 pg=load(b,1536,864,test=False)
 pg.screenshot(path='preview.jpg',quality=94)
 pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(620)
 pg.screenshot(path='tests/mobile.jpg',quality=92)
 b.close()
