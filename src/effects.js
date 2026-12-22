import * as T from 'three'
import {V,C,mesh,batch,texture,makeCanvas,flatShadow,wind} from './base.js'
import {flames} from './fire.js'
import {rng,TAU} from './crowd.js'
export function lighting(scene){
 scene.background=new C(0xc9dec5)
 scene.fog=new T.Fog(0x6eafab,38,76)
 const key=new T.DirectionalLight(0xffe0a7,4.85)
 key.position.set(-24,31,-12);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-24,right:24,top:22,bottom:-22,near:.8,far:86})
 key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00028;key.shadow.normalBias=.035;key.shadow.radius=2.4
 const fill=new T.DirectionalLight(0xffeed4,.97)
 fill.position.set(7,14,15)
 scene.add(key,fill,new T.HemisphereLight(0xaedcee,0x978263,1.48))
 return key
}
function aura(){
 const c=makeCanvas(128),g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [k,i] of [[0,1],[.13,.66],[.38,.21],[1,0]])g.addColorStop(k,'rgba(255,255,255,'+i+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
 return texture(c)
}
export function createEffects(scene,crowd){
 const sm=new T.MeshBasicMaterial({map:flatShadow(),transparent:true,opacity:.88,depthWrite:false})
 const plane=new T.PlaneGeometry().rotateX(-Math.PI*.5)
 const shadows=[],logs=[],rim=[],glows=[],cups=[]
 const rd=rng(175),glow=aura(),temp=new T.Object3D()
 const contacts=new T.InstancedMesh(plane,sm,crowd.all.length)
 contacts.frustumCulled=false;contacts.userData.lightOnly=true;scene.add(contacts)
 function shade(x,y,z,w,d){shadows.push([x,y,z,w,1,d])}
 function fire(x,y,z,s){
   shade(x,y+.021,z,1.38,1.04)
   logs.push([x,y+.54*s,z,s,s,s])
   cups.push([x,y+1.12*s,z,s,s,s])
   for(const [h,w] of [[1.238,1],[1.02,.63],[.33,.53],[.84,.47]])rim.push([x,y+h*s,z,w*s,s,w*s])
   const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,color:0xff8a27,opacity:.78,blending:T.AdditiveBlending,depthWrite:false}))
   sprite.position.set(x,y+1.42*s,z);sprite.scale.setScalar(2.08*s);glows.push(sprite);scene.add(sprite)
 }
 for(const [x,y,z,s] of [[-10,14,-15,17],[-8,14,-15,10],[-7,14,-11,5],[-18,12,-4,9],[9,15,-21,13]]){
   const orb=new T.Sprite(new T.SpriteMaterial({map:glow,opacity:.29,depthWrite:false,transparent:true,color:0xffe4a4,blending:T.AdditiveBlending,fog:false}))
   orb.position.set(x,y,z);orb.scale.set(s,s*1.3,1);scene.add(orb)
 }
 const points=[],colors=[]
 for(let i=0;i<460;i++){
   points.push(rd()*43-21.5,rd()*13+.2,rd()*36-20)
   colors.push(1,.65+rd()*.3,.22+rd()*.42)
 }
 const particles=new T.BufferGeometry()
 particles.setAttribute('position',new T.Float32BufferAttribute(points,3));particles.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const motes=new T.Points(particles,new T.PointsMaterial({size:.189,map:glow,vertexColors:true,transparent:true,opacity:.91,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(motes)
 // Local puffs come from foot contacts. No particle emitter moves with a
 // resident after the foot has left the ground.
 const tracks=Array.from({length:50},()=>-1),puffs=Array.from({length:164},()=>({born:-2,x:0,z:0}))
 const dust=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glow,transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide}),puffs.length)
 dust.frustumCulled=false;dust.userData.lightOnly=true;scene.add(dust)
 const dustTint=new C(0xbfa573)
 let cursor=0
 const rays=[]
 const c=makeCanvas(256,512)
 for(let i=0;i<256;i++){
   const v=Math.sin(Math.PI*i/256)**2
   const grad=c.createLinearGradient(0,0,0,512)
   grad.addColorStop(0,'rgba(255,255,255,'+v+')');grad.addColorStop(.6,'rgba(255,255,255,'+v*.54+')');grad.addColorStop(1,'rgba(255,255,255,0)')
   c.fillStyle=grad;c.fillRect(i,0,1,512)
 }
 const shafts=texture(c)
 for(const [x,y,z,w,opacity] of [[-5,10,-5,4.7,.27],[-7,10,-4,.93,.18],[-3,10,-5,.63,.16],[-12,10,2,5,.27],[-10,10,3,1,.13],[10,12,-11,3.2,.128],[8,12,-10,1.1,.09],[15,12,-2,6,.067],[-3,12,-16,8,.2]]){
   const g=new T.PlaneGeometry(w,29),p=g.attributes.position
   for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(p.getY(i)>0?.43:1)-p.getY(i)*.57)
   const ray=mesh(scene,g,new T.MeshBasicMaterial({map:shafts,transparent:true,opacity:opacity*.21,color:0xffde86,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}),x,y,z,false)
   ray.userData.lightOnly=true;rays.push(ray)
 }
 return {fire,shade,rays,finish(){
   flames(scene,cups)
   batch(scene,new T.CylinderGeometry(.342,.351,.047,14),new T.MeshStandardMaterial({color:0xb28b54,roughness:.47,metalness:.38}),rim)
   batch(scene,plane,sm,shadows,false,false).userData.lightOnly=true
   batch(scene,new T.CylinderGeometry(.107,.19,1.12,8),new T.MeshStandardMaterial({color:0x381d0a}),logs,true)
   batch(scene,new T.CylinderGeometry(.334,.165,.27,14),new T.MeshStandardMaterial({color:0x5b3821}),cups,true)
 },update(t){
   wind.value=t
   for(let i=0;i<crowd.all.length;i++){
     const a=crowd.all[i]
     if(i<50){
       const step=Math.floor((a.stride+.04)*2)%2
       if(a.speed>3&&tracks[i]!==step){
         const p=puffs[cursor++%puffs.length]
         p.born=t;p.x=a.x-.22*Math.sin(a.yaw);p.z=a.z-.22*Math.cos(a.yaw)
       }
       tracks[i]=step
     }
     temp.position.set(a.x,a.y+.019,a.z);temp.rotation.set(0,a.yaw,0)
     temp.scale.set(1.19,1,.96+a.knee*.67);temp.updateMatrix();contacts.setMatrixAt(i,temp.matrix)
   }
   contacts.instanceMatrix.needsUpdate=true
   let alive=0
   for(const p of puffs){
     const t0=(t-p.born)*2.38
     if(t0>1)continue
     temp.position.set(p.x+.13*t0,.09+.29*t0,p.z)
     temp.scale.setScalar(.36+.74*t0);temp.rotation.set(-.42,0,.52*t0)
     temp.updateMatrix();dust.setMatrixAt(alive,temp.matrix)
     dustTint.set(0xd1b68a).multiplyScalar(1.-t0)
     dust.setColorAt(alive++,dustTint)
   }
   dust.count=alive;dust.visible=alive>0
   if(alive){dust.instanceMatrix.needsUpdate=true;dust.instanceColor.needsUpdate=true}
   for(let i=0;i<glows.length;i++)glows[i].material.opacity=.78+.09*Math.sin(i+10*t)
   const p=particles.attributes.position
   for(let i=0;i<p.count;i++){
     const u=3*i
     p.setXYZ(i,points[u]+.54*Math.sin(t*.44+i),points[u+1]+.47*Math.sin(t*.68+i*2.7),points[u+2]+.34*Math.sin(.24*t+i*.62))
   }
   p.needsUpdate=true
 }}
}
