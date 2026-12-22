import * as T from 'three'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import poses from './poses.json'
import {TAU,rng,clamp} from './crowd.js'
const {names,Idle_Loop:idle,Sprint_Loop:jog}=poses
const V=T.Vector3,Q=T.Quaternion, Y=new V(0,1,0), X=new V(1,0,0)
const qx=t=>new Q().setFromAxisAngle(X,t)
const smooth=t=>t*t*(3-2*t)
const at=n=>names.indexOf(n)
const index=i=>3+4*i
const tmp=new Q(),next=new Q(),rot=new Q()
const color=c=>new T.Color(c)
// Convert the independently quantized meshes to a common bind space.
// Finger weights are folded into the hand. The 23-bone skeleton is retained.
function extract(mesh,limit,skin=false){
 const geo=mesh.geometry,p=geo.attributes.position,uv=geo.attributes.uv
 const v=new V(),pos=new Float32Array(p.count*3),bones=[],weights=[],tints=[]
 let pixels,w,h
 if(skin){
   const image=mesh.material.map.image,canvas=document.createElement('canvas')
   w=canvas.width=image.width;h=canvas.height=image.height
   const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0)
   pixels=ctx.getImageData(0,0,w,h).data
 }
 for(let i=0;i<p.count;i++){
   mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).toArray(pos,i*3)
   for(let j=0;j<4;j++){
     let b=mesh.skeleton.bones[geo.attributes.skinIndex.getComponent(i,j)]
     while(at(b.name)<0)b=b.parent
     bones.push(at(b.name));weights.push(geo.attributes.skinWeight.getComponent(i,j))
   }
   if(skin){
     const j=4*((Math.floor(uv.getX(i)*w+w)%w)+w*(Math.floor(uv.getY(i)*h+h)%h))
     tints.push(new T.Color().setRGB(pixels[j]/255,pixels[j+1]/255,pixels[j+2]/255,T.SRGBColorSpace))
   }
 }
 let tri=new Uint32Array(geo.index.array)
 if(simplify.supported)tri=simplify.simplify(tri,pos,3,limit*3,.018,['Permissive'])[0]
 return {pos,bones,weights,tri,tints}
}
function outfit(pieces,k) {
 const rd=rng(452+k*97),vertices=[],colors=[],indices=[],joints=[],weights=[]
 const hair=color([0x251913,0x42291e,0x201a19,0x342219,0x241817,0x48352c][k])
 const leather=color([0x864123,0x4c4931,0x6a3825,0x814526,0x55352a,0x543227][k])
 const fur=color([0xc18b51,0x8e754b,0x765239,0xb47f4d,0x9c784e,0xd4b585][k])
 const bone=color(0xf4d592),sinew=color(0x432918),skin=[1.04,.76,1.16,.87,1.1,.66][k]
 function addPiece(p,tint){
   const remap=new Map()
   for(const i of p.tri){
     if(!remap.has(i)){
       remap.set(i,vertices.length/3)
       vertices.push(...p.pos.subarray(3*i,3*i+3))
       joints.push(...p.bones.slice(4*i,4*i+4));weights.push(...p.weights.slice(4*i,4*i+4))
       if(tint)tint.toArray(colors,colors.length)
       else p.tints[i].clone().multiplyScalar(skin).toArray(colors,colors.length)
     }
     indices.push(remap.get(i))
   }
 }
 addPiece(pieces.body)
 addPiece(pieces.brows,hair);addPiece(pieces.eyes,color(0x2e231a))
 addPiece(pieces[['Hair_Long','Hair_Buns','Hair_SimpleParted'][k%3]],hair)
 if(k!==1&&k!==3)addPiece(pieces.Hair_Beard,hair)
 function point(x,y,z,c,b,m=0,d=b){
   vertices.push(x,y,z);colors.push(c.r,c.g,c.b)
   joints.push(at(b),at(d),0,0);weights.push(1-m,m,0,0)
 }
 function band(b,n,rings,c){
   const off=vertices.length/3
   for(let j=0;j<rings.length;j++)for(let i=0;i<n;i++){
     const a=i/n*TAU,[y,xr,zr,z,rag,x=0]=rings[j]
     let m=b==='pelvis'?clamp((.94-y)*3.65,0,.94):0
     const side=Math.sin(a)>0?'l':'r'
     const shoulder=b==='spine_03'
     if(shoulder)m=clamp((Math.abs(Math.sin(a))*xr-.093)*3.9,0,.63)
     point(x+Math.sin(a)*xr,y-(i%2?rag*(.4+rd()):0),z+Math.cos(a)*zr,c.clone().multiplyScalar(.72+.48*rd()),b,m,shoulder?'clavicle_'+side:'thigh_'+side)
     if(j){
       const l=off+(j-1)*n+i,r=off+(j-1)*n+(i+1)%n
       indices.push(l,r,l+n,r,r+n,l+n)
     }
   }
 }
 // Hide skirt, doubled rawhide belt, rope, leg wraps and a collar of small teeth.
 band('pelvis',28,[[1.065,.176,.14,-.025,0],[.94,.217,.167,-.035,0],[.84,.243,.19,-.04,0],[.775,.278,.201,-.037,.078]],leather)
 band('pelvis',24,[[1.08,.162,.133,-.01,0],[1.02,.199,.156,-.03,0],[.973,.213,.164,-.032,.095]],fur)
 band('pelvis',20,[[1.064,.185,.15,-.018,0],[1.017,.206,.164,-.026,0]],sinew)
 band('pelvis',20,[[1.05,.197,.163,-.021,0],[1.038,.2,.166,-.021,0]],fur)
 band('spine_03',24,[[1.54,.094,.098,-.033,0],[1.519,.195,.165,-.032,0],[1.445,.255,.208,-.038,.085]],k%2?fur:leather)
 band('spine_03',24,[[1.54,.157,.156,-.029,0],[1.498,.207,.192,-.032,.097]],bone)
 band('Head',18,[[1.821,.012,.01,-.025,0],[1.799,.069,.081,-.025,0],[1.75,.099,.112,-.027,0],[1.723,.098,.115,-.029,0]],hair)
 band('Head',20,[[1.751,.103,.124,-.022,0],[1.73,.105,.124,-.022,0]],k%2?leather:fur)
 for(const s of [-1,1]){
   const side=s>0?'l':'r'
   band('calf_'+side,10,[[.353,.079,.08,-.076,0,.114*s],[.30,.082,.088,-.08,.024,.114*s],[.15,.057,.068,-.084,0,.114*s]],leather)
   band('calf_'+side,10,[[.321,.085,.09,-.08,0,.114*s],[.30,.083,.092,-.08,0,.114*s]],fur)
   for(const [cx,rad,width,mat] of [[.31,.085,.053,leather],[.575,.07,.097,sinew],[.63,.06,.018,fur]]){
     const start=vertices.length/3
     for(const dx of [-1,1])for(let i=0;i<10;i++){
       let t=i*TAU/10
       point(s*(cx+width*dx*.5),1.454+rad*Math.cos(t),-.071+rad*Math.sin(t),mat,(cx<.4?'upperarm_':'lowerarm_')+side)
       if(dx===1){const l=start+i,r=start+(i+1)%10;indices.push(l,r,l+10,r,r+10,l+10)}
     }
   }
 }
 const g=new T.BufferGeometry()
 for(const [n,a] of Object.entries({position:vertices,color:colors,skinIndex:joints,skinWeight:weights})){
   g.setAttribute(n,n==='skinIndex'?new T.Uint16BufferAttribute(a,4):new T.Float32BufferAttribute(a,n==='skinWeight'?4:3))
 }
 g.setIndex(indices);g.computeVertexNormals();return g
}
function skeleton(body){
 const bones=names.map(n=>{
   const old=body.getObjectByName(n),b=new T.Bone()
   b.name=n;b.position.copy(old.position);b.quaternion.copy(old.quaternion);return b
 })
 for(let i=1;i<bones.length;i++)bones[at(body.getObjectByName(names[i]).parent.name)].add(bones[i])
 bones[0].updateMatrixWorld(true)
 return new T.Skeleton(bones)
}
// Build a keyframe in world-space, then store each orientation in parent coordinates.
// Lower leg rolls down to the ground, thighs fold back onto heels. The spine
// has its own bend so feet and knees stay planted throughout the bow.
function keyframe(sk,k,bow){
 const bones=sk.bones,world={},frame=idle.frames[0].slice()
 const beta=k*Math.PI*.5,theta=k*(1.075-.11*bow),bend=k*(.09+1.12*bow+.26*Math.sin(Math.PI*k))
 frame[0]=0;frame[1]=.075+.12*k-.459*Math.sin(beta)+.429*Math.sin(theta)
 frame[2]=.067+.459*Math.cos(beta)+.429*Math.cos(theta)
 function set(n,q){
   const b=bones[at(n)]
   const parent=world[b.parent?.name]||new Q()
   world[n]=q
   parent.clone().invert().multiply(q).toArray(frame,index(at(n)))
 }
 set('root',qx(-Math.PI/2));set('pelvis',qx(.29+.67*bend))
 set('spine_01',qx(.102+.87*bend));set('spine_02',qx(.023+bend));set('spine_03',qx(-.225+1.07*bend))
 set('neck_01',qx(.30+1.12*bend));set('Head',qx(.03+1.24*bend))
 for(const s of [-1,1]){
   const end=s===1?'_l':'_r'
   set('thigh'+end,qx(Math.PI-theta));set('calf'+end,qx(Math.PI+beta))
   set('foot'+end,qx(2.034+2.54*k))
   const clav='clavicle'+end
   set(clav,world.spine_03.clone().multiply(bones[at(clav)].quaternion))
   const arm=dir=>qx(bend).multiply(new Q().setFromUnitVectors(Y,dir.normalize()))
   set('upperarm'+end,arm(new V(.086*s,-.223,.09+.035*k)))
   set('lowerarm'+end,arm(new V(-.194*s,.104,.106)))
   set('hand'+end,arm(new V(-.089*s,.18,0)))
 }
 return frame
}
function sample(clip,progress) {
 const f=(progress%1)*clip.frames.length,i=Math.floor(f)
 return {a:clip.frames[i],b:clip.frames[(i+1)%clip.frames.length],t:f-i}
}
function mix(a,b,i,t,q){return q.fromArray(a,i).slerp(next.fromArray(b,i),t)}
const lerp=T.MathUtils.lerp
// Sample the retargeted soles once, before starting playback. During the stride
// retain the airborne phase, and during the descent keep the toes on the soil.
function calibrate(actor,kneel,bows){
 const soles=[],p=actor.geometry.attributes.position,point=new V()
 for(let j=0;j<p.count;j++)if(p.getY(j)<.64)soles.push(j)
 function floor(a){
   animate(actor,a,0,kneel,bows)
   actor.updateMatrixWorld(true)
   let low=1
   for(const j of soles)low=Math.min(low,actor.getVertexPosition(j,point).y)
   return low
 }
 const a={stride:0,seed:0,jog:0,knee:0,bow:0,x:0,y:0,z:0,yaw:0}
 const idleHeight=-floor(a)-.005
 const down=[],cycle=[],prayer=[]
 for(let j=0;j<=40;j++){
   a.knee=j/40
   down.push(-floor(a)-.005)
 }
 for(let j=0;j<=32;j++){
   a.bow=j/32;prayer.push(-floor(a)-.004)
 }
 a.bow=0;a.knee=0;a.jog=1
 for(let j=0;j<48;j++){
   a.stride=j/48
   const y=floor(a)
   cycle.push(y<.025?-y-.004:-Math.min(.106,.49*y+.017))
 }
 cycle.push(cycle[0])
 return {idleHeight,down,cycle,prayer}
}
function correction(values,f){
 let j=f*(values.length-1),i=Math.min(values.length-2,Math.floor(j))
 return lerp(values[i],values[i+1],j-i)
}
function animate(actor,a,time,kneel,bows,adjust){
 const {bones}=actor.skeleton
 const t=time*(.95+.12*a.seed)+a.seed*14
 const id=sample(idle,t/idle.duration),run=a.jog>0?sample(jog,a.stride):null
 const k=smooth(a.knee),blend=smooth(Math.min(1,k*3.4))
 const pose=k===1?bows:kneel
 const u=(k===1?a.bow:k)*(pose.length-1),j=Math.floor(u),p=pose[j],p2=pose[Math.min(j+1,pose.length-1)]
 for(let i=0;i<bones.length;i++){
   const off=index(i),q=bones[i].quaternion
   if(blend<1){
     mix(id.a,id.b,off,id.t,q)
     if(run)q.slerp(mix(run.a,run.b,off,run.t,tmp),a.jog)
     if(names[i]==='Head')q.multiply(rot.setFromAxisAngle(Y,.22*Math.sin(1.57*t)*(1-a.jog)))
   }
   if(blend===1)mix(p,p2,off,u-j,q)
   else if(blend>0)q.slerp(mix(p,p2,off,u-j,tmp),blend)
 }
 for(let i=0;i<3;i++){
   let v=lerp(id.a[i],id.b[i],id.t)
   if(run)v=lerp(v,lerp(run.a[i],run.b[i],run.t),a.jog)
   bones[1].position.setComponent(i,lerp(v,lerp(p[i],p2[i],u-j),blend))
 }
 if(adjust){
   const lift=a.knee===1?correction(adjust.prayer,a.bow):a.knee?correction(adjust.down,a.knee):lerp(adjust.idleHeight,correction(adjust.cycle,a.stride),a.jog)
   bones[1].position.z+=lift
 }
 actor.position.set(a.x,a.y+.006,a.z);actor.rotation.y=a.yaw
}
export async function makePeople(scene,models,crowd){
 await simplify.ready
 const body=models.Male_Base, parts={}
 for(const [key,m] of Object.entries(models)){
   m.updateMatrixWorld(true)
   m.traverse(o=>{
     if(!o.isSkinnedMesh)return
     if(key!=='Male_Base'){
       const part=parts[key]=extract(o,790)
       const pivot=m.getObjectByName('Head').getWorldPosition(new V())
       const offset=body.getObjectByName('Head').getWorldPosition(new V()).sub(pivot)
       for(let v=0;v<part.pos.length;v+=3){
         part.pos[v]*=1.05;part.pos[v+1]+=offset.y+.009;part.pos[v+2]+=offset.z
       }
     }
     else if(o.name==='SuperHero_Male')parts.body=extract(o,2700,true)
     else parts[o.name==='Eyes'?'eyes':'brows']=extract(o,140)
   })
 }
 const sk=skeleton(body),kneel=[],bows=[]
 for(let i=0;i<=30;i++){kneel.push(keyframe(sk,i/30,0));bows.push(keyframe(sk,1,i/30))}
 const mats=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide})
 const meshes=Array.from({length:6},(_,i)=>outfit(parts,i))
 const people=crowd.all.map(a=>{
   const m=new T.SkinnedMesh(meshes[Math.floor(a.seed*6)],mats)
   const rig=skeleton(body)
   m.add(rig.bones[0]);m.bind(rig)
   m.scale.set(a.scale*(.93+.19*a.seed),a.scale,a.scale)
   m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;m.name='resident-'+a.id
   scene.add(m);return m
 })
 const adjust=calibrate(people[0],kneel,bows)
 return {people,update(time){for(let i=0;i<people.length;i++)animate(people[i],crowd.all[i],time,kneel,bows,adjust)}}
}
