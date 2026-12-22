import assert from 'node:assert/strict'
import {Crowd,rng,slots,sites} from '../src/crowd.js'
let closest=Infinity,fastest=0,total=0
for(let seed=1;seed<=12;seed++){
 const sim=new Crowd(rng(7253*seed),seed===1?[5,5,5]:undefined)
 const {front,rear}=sim;const all=[...sim.all]
 assert.equal(front.length,50)
 assert.ok(all.length>=53&&all.length<=65&&new Set(all.map(a=>a.id)).size===all.length)
 const guards=rear.flat().map(a=>[a.id,a.x,a.z,a.siteId,a.groupId])
 function tick(seconds){
   for(let t=0;t<Math.round(seconds*60);t++){
     for(const a of front){a.px=a.x;a.pz=a.z;a.pk=a.knee}
     sim.update(1/60);total++
     for(let i=0;i<50;i++){
       const a=front[i]
       const ds=Math.hypot(a.x-a.px,a.z-a.pz)
       if(a.knee>0||a.pk>0)assert.equal(ds,0)
       assert.ok(a.z>=3.1&&Math.abs(a.x)<17.11&&a.z<11.4)
       fastest=Math.max(fastest,ds*60)
       assert.ok(a.version===sim.version&&a.siteId===sim.target)
       if(t%4===0)for(let j=0;j<i;j++){
         let b=front[j],d=(a.x-b.x)**2+(a.z-b.z)**2
         if(d<closest)closest=d
       }
     }
   }
 }
 function finish(id){
   sim.select(id);tick(10)
   assert.equal(sim.status().bowed,50,JSON.stringify(sim.status()))
   assert.equal(new Set(front.map(a=>a.dest)).size,50)
   for(const a of front){
     assert.ok(Math.hypot(a.x-slots[id][a.id].x,a.z-slots[id][a.id].z)<.0011)
     assert.ok(Math.cos(a.yaw-Math.atan2(sites[id].x-a.x,-a.z))>.9999)
   }
   const v=sim.version; assert.equal(sim.select(id),false);assert.equal(sim.version,v)
   assert.ok(sim.all.every((a,i)=>a===all[i]))
   assert.deepEqual(rear.flat().map(a=>[a.id,a.x,a.z,a.siteId,a.groupId]),guards)
   assert.ok(rear.flat().every(a=>a.state==='bow'&&a.knee===1))
 }
 tick(.2);assert.ok(front.every(a=>a.state==='idle'))
 assert.equal(sim.select(3),false)
 finish(0);finish(1);finish(2)
 sim.select(1);tick(.22);assert.ok(front.some(a=>a.state==='rise'))
 sim.select(0);tick(2.4);sim.select(1);tick(.13);finish(2)
 sim.select(0)
 for(let i=0;i<480&&!front.some(a=>a.state==='kneel'&&a.knee>.3);i++)tick(1/60)
 assert.ok(front.some(a=>a.state==='kneel'))
 sim.select(1);tick(.21);finish(2)
 const r=rng(82*seed)
 for(let i=0;i<45;i++){sim.select(Math.floor(r()*3));tick(r()*1.7)}
 finish(1)
}
console.log({total,closest:Math.sqrt(closest),fastest})
assert.ok(Math.sqrt(closest)>.84&&fastest<=8.47)
