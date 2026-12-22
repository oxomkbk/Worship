from pathlib import Path
from playwright.sync_api import sync_playwright
import sys, time
def load(b,w=1440,h=900,mobile=False,test=True):
    pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=mobile,is_mobile=mobile)
    pg.on('pageerror',lambda e:print('PAGE ERROR',e))
    pg.on('console',lambda e:print(e.type,e.text[:2900]) if e.type in ['warning','error'] else None)
    pg.goto((Path.cwd()/'index.html').as_uri()+('?test' if test else ''))
    pg.wait_for_function("document.querySelector('#loading').classList.contains('done')||document.querySelector('#loading span').textContent.includes('WebGL')", timeout=45000)
    print(pg.locator('#loading').inner_text())
    pg.wait_for_timeout(950)
    return pg
def snap(pg,n):
    pg.screenshot(path='tests/'+n+'.jpg',quality=93)
    print(n,pg.evaluate('()=>window.lab?.frame()'),flush=True)
if __name__=='__main__':
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome',headless=True)
        pg=load(b)
        snap(pg,'home')
        if pg.evaluate("!!window.lab"):
            print(pg.evaluate("()=>lab.stone.stones.map(({s})=>{let xy=lab.project(s.x,s.y+3,s.z+1);return [...xy,lab.hit(...xy)]})"))
            pg.locator('[data-target="1"]').click()
            pg.wait_for_timeout(1500);snap(pg,'run')
            pg.wait_for_timeout(3900);snap(pg,'bow')
            pg.evaluate("lab.camera.position.set(5,2.1,6.6);lab.control.target.set(0,1,3.55);lab.control.update()")
            pg.wait_for_timeout(660);snap(pg,'near')
            pg.evaluate('lab.reset()')
            pg.set_viewport_size({'width':390,'height':844});pg.wait_for_timeout(720);snap(pg,'portrait')
        b.close()
