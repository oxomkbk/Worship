export const TAU=Math.PI*2, clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
export const sites=['ChatGPT','Claude','Gemini','DeepSeek','minimax','kimi'].map((name,i)=>{
 const rear=i>2
 return {name,id:i,rear,x:(i%3-1)*(rear?13.4:11.6),z:rear?-13:0,y:rear?4.8:0,icon:['openai','claude','gemini','deepseek','minimax','kimi'][i]}
})
export const slots=sites.slice(0,3).map(s=>Array.from({length:50},(_,i)=>{
 const row=Math.floor(i/10), col=i%10-4.5
 return {x:s.x+col*1.085+(row%2-.5)*.21,z:3.45+row*1.74-.32*(col/4.5)**2}
}))
function resident(id,groupId,site,x,z,random) {
 const back=!!site
 return {id,groupId,siteId:site?.id??null,version:0,x,z,y:site?.y||0,
   yaw:back?Math.atan2(site.x-x,site.z-z):Math.PI+(random()-.5)*.74+x*.022,
   state:back?'bow':'idle',delay:0,speed:0,stride:random(),jog:0,knee:+back,
   bow:0,phase:random()*TAU,period:2.85+random()*.97,seed:random(),scale:.92+random()*.13,
   maxSpeed:7.86+random()*.61,dx:0,dz:0,dest:null}
}
export function bowAt(a) {const f=.5-.5*Math.cos(a.phase);return f*f*(3-2*f)}
function turn(a,yaw,dt){
 const diff=Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw))
 const step=clamp(diff,-dt*12.6,dt*12.6)
 a.yaw+=step
 return Math.abs(diff-step)
}
export class Crowd {
 constructor(random=Math.random,rearCounts){
   this.version=0;this.target=null
   this.front=Array.from({length:50},(_,i)=>{
     const row=Math.floor(i/10),c=i%10-4.5
     const x=c*(2.18+.14*row)+(random()-.5)*.8+(row%2-.5)*.8
     return resident(i,'clan',null,x,3.46+row*1.74+random()*.52-.21*(c/4.5)**2,random)
   })
   let id=50
   this.rear=sites.slice(3).map((s,j)=>{
     const n=rearCounts?.[j]??(1+Math.floor(random()*5))
     return Array.from({length:n},(_,i)=>{
       const side=i-(n-1)*.5
       const a=resident(id++,'guard-'+s.id,s,s.x+side*1.22,s.z+3.37-.11*side*side,random)
       a.bow=bowAt(a);return a
     })
   })
   this.all=this.front.concat(...this.rear)
 }
 select(id){
   if (!Number.isInteger(id)||!slots[id]||id===this.target)return false
   this.target=id; ++this.version
   for(const a of this.front){
     a.dest=slots[id][a.id]; a.siteId=id;a.version=this.version
     if(a.state==='rise') continue
     if(a.knee>0){
       a.state='rise';a.returnTime=0;a.returnFrom=a.bow;a.delay=.025*a.seed
     }else{
       a.delay=a.state==='idle'?.058*a.seed:0
       a.state='turn'
     }
   }
   return true
 }
 update(dt){
   for(const a of this.all){
     a.dx=0;a.dz=0
     if(a.state==='bow'){a.phase=(a.phase+TAU*dt/a.period)%TAU;a.bow=bowAt(a);continue}
     if(a.state==='idle')continue
     if(a.delay>0){a.delay-=dt;continue}
     if(a.state==='rise'){
       if(a.bow>0){
         a.returnTime+=dt
         const t=Math.min(1,a.returnTime/(.043+.158*a.returnFrom))
         a.bow=a.returnFrom*(1-t*t*(3-2*t))
       }else{
         a.knee=Math.max(0,a.knee-dt/.378)
         if(a.knee<.25 && Math.abs(a.dest.x-a.x)>.08)turn(a,Math.atan2(a.dest.x-a.x,a.dest.z-a.z),dt)
         if(!a.knee)a.state='turn'
       }
       continue
     }
     if(a.state==='kneel'){
       a.knee=Math.min(1,a.knee+dt/(.53+.071*a.seed))
       if(a.knee===1){a.state='bow';a.phase=0}
       continue
     }
     const tx=a.dest.x-a.x,tz=a.dest.z-a.z,d=Math.hypot(tx,tz)
     if(d<.001){
       a.speed=0;a.state='align'
       const s=sites[a.siteId]
       if(turn(a,Math.atan2(s.x-a.x,s.z-a.z),dt)<.001 && a.jog<.04) a.state='kneel'
       continue
     }
     const angle=turn(a,Math.atan2(tx,tz),dt)
     // Turn in place on a reversal. Braking distance is v² / 2a.
     if(angle>1.05){a.speed=0; continue}
     a.state='run'
     let speed=Math.min(a.maxSpeed,a.speed+dt*38,Math.sqrt(70*d))*Math.cos(angle)
     const step=Math.min(d,speed*dt)
     a.dx=tx*step/d;a.dz=tz*step/d
   }
   if(this.target===null)return
   // Five parallel, obstacle-free lanes. Keep the order in each lane so
   // convergence is deadlock-free even if one neighbour is still rising.
   for(let row=0;row<50;row+=10){
     for(let i=row+8;i>=row;i--)this.limit(i,i+1,1,dt)
     for(let i=row+1;i<row+10;i++)this.limit(i,i-1,-1,dt)
   }
   for(const a of this.front){
     if(a.dx||a.dz){
       a.x=clamp(a.x+a.dx,-17.1,17.1)
       a.z=clamp(a.z+a.dz,3.1,11.4)
     }
     const ds=Math.hypot(a.dx,a.dz)
     a.speed=ds/dt
     a.stride=(a.stride+ds/(3.98*a.scale))%1
     a.jog+=clamp(Math.min(1,a.speed/4.6)-a.jog,-dt*9.4,dt*9.5)
   }
 }
 limit(i,j,sign,dt){
   const a=this.front[i],b=this.front[j]
   if(a.dx*sign<=0)return
   const gap=(b.x-a.x)*sign-.88
   const advance=b.dx*sign
   if(gap>.8)return
   const safe=Math.max(0,Math.min(gap+advance,advance+gap*Math.min(1,15*dt)))
   if(a.dx*sign>safe)a.dx=sign*safe
 }
 status(){
   let bowed=0,arrived=0,rising=0
   for(const a of this.front){
     if(a.state==='bow')bowed++
     if(['align','kneel','bow'].includes(a.state))arrived++
     if(a.state==='rise')rising++
   }
   return {target:this.target,version:this.version,bowed,arrived,rising}
 }
}
