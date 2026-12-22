import {Crowd,rng} from '../src/crowd.js'
const times=[]
for(let i=0;i<20;i++){
 const c=new Crowd(rng(38902+i),[5,5,5])
 for(const [index,target] of [0,1,2,0].entries()){
  const start=c.front.map(a=>a.x)
  c.select(target)
  let first=null,all=null,bowed=null
  for(let frame=1;frame<=1200;frame++){
   c.update(1/120)
   const moving=c.front.filter(a=>Math.abs(a.x-start[a.id])>.012)
   if(moving.length)first??=frame
   if(moving.length===50)all??=frame
   if(c.status().bowed===50){bowed=frame;break}
  }
  if(!bowed)throw Error('timeout')
  const row=times[index]??=[0,0,0]
  for(const [k,n] of [first,all,bowed].entries())row[k]+=n/(120*20)
  for(let j=0;j<80+7*i;j++)c.update(1/120)
 }
}
console.table(times.map(([first,all,bowed])=>({first:first.toFixed(3),all:all.toFixed(3),bowed:bowed.toFixed(3)})))
