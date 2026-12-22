from view import *
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 pg=load(b,1100,700)
 def check(k):
    print(k,pg.evaluate("""()=>{
    const people=lab.people.people, sim=lab.sim
    return people.slice(0,51).map((m,i)=>{
       const a=sim.all[i],v=m.position.clone()
       let min=1,km=1
       for(let j=0;j<m.geometry.attributes.position.count;j++){
         m.getVertexPosition(j,v);min=Math.min(min,v.y)
         if(v.z>0.03)km=Math.min(km,v.y)
       }
       return [a.state,a.knee,a.stride,min,km].map(k=>typeof k==='number'?+k.toFixed(3):k)
    })}""")[::4])
 check('idle')
 pg.evaluate("lab.select(0)");pg.wait_for_timeout(1300);check('run')
 pg.wait_for_timeout(1450);check('kneel')
 pg.wait_for_timeout(4300);check('bow')
 b.close()
