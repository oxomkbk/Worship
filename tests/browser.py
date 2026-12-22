"""Run from yeren with Python + Playwright and a local Chrome installation."""
import json
from view import load, snap, sync_playwright
from pathlib import Path

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    pg=load(b,1440,900)
    e=pg.evaluate
    errors=[]
    pg.on('pageerror',lambda x:errors.append(str(x)))
    def wait(f): pg.wait_for_function(f,timeout=14500)
    def target(i):
        return e('lab.sim.target')==i
    def ready(i):
        wait(f'lab.sim.target==={i} && lab.sim.status().bowed===50')
        assert e("""()=>lab.sim.all.every((a,i)=>a===initial[i] && lab.people.people[i].skeleton===rigs[i]) &&
           lab.sim.rear.flat().every((a,i)=>a.state==='bow' && (a.x+','+a.z+','+a.siteId)===rearStart[i])""")
        print('arrived',e('lab.frame()'),flush=True)
    def click(i,h=3.7):
        x,y=e(f'lab.project({(i%3-1)*(13.4 if i>=3 else 11.6)},{h+(4.8 if i>=3 else 0)},{-12 if i>=3 else 1})')
        pg.mouse.click(x,y)
    e("""()=>{
      window.initial=lab.sim.all.slice(); window.rigs=lab.people.people.map(m=>m.skeleton)
      window.rearStart=lab.sim.rear.flat().map(a=>a.x+','+a.z+','+a.siteId)
      window.frames={}; window.least=100;window.contact={};window.errors=0
      const update=lab.sim.update.bind(lab.sim)
      lab.sim.update=function(dt){
        for(const p of lab.sim.front){p.prevKnee=p.knee;p.prevX=p.x;p.prevZ=p.z}
        update(dt)
        for(const p of lab.sim.front){
          if((p.prevKnee>0||p.knee>0) && (p.x!==p.prevX||p.z!==p.prevZ))window.errors++
        }
      }
      function measure(ts){
        const a=lab.sim.front, count=lab.sim.status(), mode=count.rising?'rise':a.some(x=>x.state==='run')?'run':count.bowed===50?'bow':a.some(x=>x.state==='kneel')?'kneel':'turn'
        if(window.t){const dt=ts-window.t;(frames[mode]??=[]).push(dt)}
        window.t=ts
        requestAnimationFrame(measure)
      };requestAnimationFrame(measure)
    }""")
    assert pg.locator("header").inner_text().strip()=='泥嚎糕手'
    assert pg.locator("header svg, header img, header .sub").count()==0
    print("Render size",e("()=>[lab.renderer.domElement.width,lab.renderer.domElement.height]"))
    assert target(None) and e('lab.sim.front.length===50 && initial.length===65 && new Set(rigs).size===65')
    assert e('lab.stone.stones.map(r=>r.s.name)')==['ChatGPT','Claude','Gemini','DeepSeek','minimax','kimi']
    for i in [3,4,5]:click(i)
    assert target(None)
    for i in [0,1,2]:
        for h in [1.1,2.15,3.7,5.16]:
            assert e(f'lab.hit(...lab.project({(i-1)*11.6},{h},1))')==i
    pg.mouse.move(720,435);pg.mouse.down();pg.mouse.move(821,462,steps=10);pg.mouse.move(720,435,steps=10);pg.mouse.up()
    pg.locator('#reset').click();pg.wait_for_timeout(320)
    assert target(None)
    click(0);assert target(0)
    wait('lab.sim.front.some(a=>a.state==="run")')
    pg.wait_for_timeout(505)
    snap(pg,'march')
    ready(0);click(0);assert e('lab.sim.version===1 && lab.sim.status().bowed===50')
    click(1,2.17);wait("lab.sim.status().rising===50")
    ready(1);click(2);ready(2)
    pg.locator('[data-target="0"]').click()
    wait('lab.sim.front.filter(a=>a.state==="run").length>40')
    click(1);pg.wait_for_timeout(168);click(2);ready(2)
    click(0);wait('lab.sim.status().rising>0')
    pg.wait_for_timeout(490);click(1)
    wait('lab.sim.front.some(a=>a.state==="kneel" && a.knee>.22)')
    click(0);pg.wait_for_timeout(270);click(2);ready(2)
    assert e('window.errors===0')
    pg.wait_for_timeout(1350)
    snap(pg,'prayer')
    print('ms/frame by action',e("""()=>Object.fromEntries(Object.entries(frames).map(([k,v])=>[k,[v.length,(v.reduce((s,x)=>s+x,0)/v.length).toFixed(2)]]))"""))
    print('GPU',e("""()=>{let g=lab.renderer.getContext();return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"""))
    for q in [0,1,2]:
        pg.locator('#quality').click();pg.locator(f'[data-q="{q}"]').click()
        pg.wait_for_timeout(250)
        assert e('lab.people.people.length===65 && lab.sim.status().bowed===50')
    pg.locator('#sound').click();pg.locator('#sound').click()
    d=e('lab.control.getDistance()')
    pg.mouse.move(710,440);pg.mouse.wheel(0,-531);pg.wait_for_timeout(435)
    assert e('lab.control.getDistance()')<d
    pg.locator('#reset').click()
    assert abs(e('lab.control.getDistance()')-d)<.01
    assert not errors,errors
    pg.close()
    # Mobile tap, drag back to start, pinch. The contact sequence must never
    # turn the final pointerup of a gesture into a selection.
    pg=load(b,390,844,True)
    driver=pg.context.new_cdp_session(pg)
    def touches(event,*pts):
        driver.send('Input.dispatchTouchEvent',{'type':'touch'+event,'touchPoints':[{'id':i+1,'x':x,'y':y} for i,(x,y) in enumerate(pts)]})
    x,y=pg.evaluate('lab.project(0,3.7,1)')
    touches('Start',(x,y));touches('Move',(x+50,y+16));touches('Move',(x,y));touches('End')
    pg.wait_for_timeout(380)
    assert pg.evaluate('lab.sim.target===null')
    pg.locator('#reset').tap()
    touches('Start',(x-32,y),(x+32,y))
    touches('Move',(x-58,y),(x+58,y))
    touches('End');pg.wait_for_timeout(211)
    assert pg.evaluate('lab.sim.target===null && lab.control.getDistance()<43')
    pg.locator('#reset').tap();pg.wait_for_timeout(380)
    pg.touchscreen.tap(x,y);pg.wait_for_timeout(210)
    assert pg.evaluate('lab.sim.target===1')
    pg.locator('[data-target="2"]').tap();assert pg.evaluate('lab.sim.target===2')
    pg.close()
    # Production launch and early requests during WebGL initialization.
    pg=b.new_page(viewport={'width':1280,'height':800})
    external=[]
    pg.on('request',lambda r:external.append(r.url) if r.url.startswith(('http:','https:')) else None)
    pg.goto((Path.cwd()/'index.html').as_uri(),wait_until='domcontentloaded')
    pg.evaluate("""()=>document.querySelectorAll('[data-target]').forEach(b=>b.click())""")
    pg.wait_for_function("document.querySelector('#instruction').textContent.includes('Gemini')",timeout=15000)
    pg.wait_for_timeout(620)
    assert not external and pg.evaluate("window.lab===undefined")
    print('PASS | desktop, 65 skeletons, touch, loading queue, offline')
    b.close()
