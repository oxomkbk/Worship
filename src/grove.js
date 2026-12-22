import * as T from 'three'
import {V,C,batch,mesh,geometry,breeze,wind} from './base.js'
import {elevation} from './forest.js'
import {rng,TAU} from './crowd.js'
const r=rng(64125),rand=(a,b)=>a+(b-a)*r(),sin=Math.sin,cos=Math.cos

// An arched frond with paired pinnae. Dark rachis, lime tips and a folded
// midrib give each leaf a silhouette even in the shade of a boulder.
function frond(){
 const d={position:[],color:[],index:[]}
 function v(p,lum){
   d.position.push(...p.toArray());d.color.push(lum*.43,lum*.81,lum*.32);return d.position.length/3-1
 }
 const curve=t=>new V(t,.13+1.34*t-1.19*t*t,.08*sin(t*5))
 for(let i=0;i<=13;i++){
   const t=i/13,p=curve(t),size=(.015+.18*sin(t*Math.PI)**.64)*(1.-t*.48)
   const b=.36+.58*t
   const k=v(p.clone().add(new V(0,0,-.009)),b)
   v(p.clone().add(new V(0,0,.009)),b)
   if(i)d.index.push(k-12,k-11,k,k,k-11,k+1)
   for(const s of [1,-1]){
     const tip=curve(t+.084)
     tip.z+=s*size;tip.y+=.044
     let a=v(p,b*.69)
     v(curve(t+.07),b*.76)
     v(p.clone().lerp(tip,.44).add(new V(-.028,.022,0)),b)
     v(p.clone().lerp(tip,.44).add(new V(.036,.037,0)),b*1.26)
     v(tip,b*1.1)
     d.index.push(a,a+2,a+1,a+1,a+2,a+3,a+2,a+4,a+3)
   }
 }
 return geometry(d)
}
function wildflowers(){
 const d={position:[],color:[],index:[]}
 for(let i=0;i<6;i++){
   const a=i*TAU/6
   for(const [t,w,h,f] of [[.045,0,0,.53],[.64,-.36,.22,.86],[1,0,.28,1],[.64,.36,.16,.89],[.61,0,.09,1.12]]){
     d.position.push(cos(a)*t-sin(a)*w,h,sin(a)*t+cos(a)*w)
     d.color.push(f,f*(t<.1?.92:.83),f*(t<.1?.17:.69))
   }
   for(let j=0;j<4;j++)d.index.push(5*i+j,5*i+(j+1)%4,5*i+4)
 }
 return geometry(d)
}
function hanging(d,x,y,z,s){
 let prev=new V(x,y,z)
 const n=Math.floor(11*s),a=r()*TAU
 for(let i=1;i<=n;i++){
   const p=new V(x+.11*(sin(a+i*.65)-sin(a)),y-i*.172,z+.12*sin(i*.35+a))
   const e=d.position.length/3
   for(const v of [prev,p]){
     d.position.push(v.x-.019,v.y,v.z,v.x+.019,v.y,v.z)
     d.color.push(.055,.105,.024,.078,.145,.051)
   }
   d.index.push(e,e+1,e+3,e,e+3,e+2)
   for(const side of [1,-1]){
     const f=rand(.52,1.04)*(1.1-i/n*.57),dx=f*side,dy=-f*rand(.24,.43)
     const tint=new C().setHSL(rand(.195,.31),.57,rand(.11,.28))
     const b=d.position.length/3
     for(const [u,h,k,w] of [[0,0,0,.34],[.03,-.2,.071,.69],[.27,-1,.055,.91],[.21,-.19,.084,.76],[.114,-.26,.14,1.14]]){
       d.position.push(p.x+dx*u,p.y+Math.abs(dy)*h,p.z+k)
       d.color.push(tint.r*w,tint.g*w,tint.b*w)
     }
     for(let j=0;j<4;j++)d.index.push(b+j,b+(j+1)%4,b+4)
   }
   prev=p
 }
}
export function enrich(scene,tex){
 const ferns=[],petals=[],stems=[],fungi=[],ivy={position:[],color:[],index:[]},walls=[]
 const colors=[0xffab31,0xff6d26,0xef5728,0xffd345,0xfff0a2,0xffdc78]
 function grove(x,y,z,size,n=8){
   const a=rand(0,6)
   for(let j=0;j<n;j++){
     const t=a+j*2.4,w=size*rand(.56,1.1)
     ferns.push([x,y-.113*w,z,w,w*rand(.95,1.75),w,t,rand(-.48,.48),rand(-.26,.4),new C().setHSL(rand(.20,.34),rand(.39,.61),rand(.31,.52))])
   }
 }
 function flowers(x,y,z,size){
   const hue=Math.floor(rand(0,6))
   for(let i=0;i<rand(6,13);i++){
     let a=r()*TAU,t=rand(.1,.56)*size
     let X=x+cos(a)*t,Z=z+sin(a)*t,h=size*rand(.24,.72),w=size*rand(.054,.125)
     stems.push([X,y+h*.5-.063,Z,.011,h+.16,.011])
     petals.push([X,y+h,Z,w,w,w,a,rand(-.68,.69),rand(-.59,.57),colors[i%4?hue:Math.min(5,hue+1)]])
   }
 }
 for(const side of [-1,1]){
   // Broken, moss-covered escarpment on either side of both streams.
   for(let j=0;j<40;j++){
     const x=side*rand(9.55,18.1),z=rand(-7.84,-5.59),y=elevation(x,z)
     const h=rand(.7,1.53),w=rand(.59,1.76)
     walls.push([x,y-h*.25,z,w,h,rand(.73,1.37),r(),r()*.27,r()*.56,new C(0x8b9684).multiplyScalar(rand(.58,1.2))])
     grove(x,y+h*.51,z+.45,rand(.69,1.43))
     if(j%3===0)hanging(ivy,x,y+h*.5,z+1.05,rand(.7,1.48))
   }
   for(let i=0;i<47;i++){
     let x=rand(-1.05,1.05),s=rand(.44,1.11)
     let y=rand(.44,4.85),z=-3.35-.58*y-.026*y*y
     if(Math.abs(x)<.75)x=Math.sign(x)*rand(.83,1.16)
     grove(side*(8.65+x),y,z,s*.59,5)
   }
   for(let i=0;i<10;i++){
     const x=side*rand(9.43,10.2)
     hanging(ivy,x,4.89,-6.48,rand(.52,1.7))
   }
   for(let i=0;i<47;i++){
     const x=side*rand(2.8,17.6),z=rand(12.32,14.38)+Math.max(0,7-Math.abs(x))*.31
     grove(x,elevation(x,z),z,rand(.42,1.33))
     if(i%3===0)flowers(x,elevation(x,z),z,rand(.62,1.06))
   }
   for(let i=0;i<38;i++){
     const x=side*rand(17.83,19.45),z=rand(-3.9,12.38)
     grove(x,elevation(x,z),z,rand(.68,1.49))
     if(i%4===0)flowers(x,elevation(x,z),z,rand(.93,1.36))
   }
   for(const [x,z,h] of [[5.13,1.09,.73],[7.38,1.23,.84],[14.95,1.31,.88],[15.92,.85,.94],[3.26,-7.67,.89],[11.93,-8.5,.65],[8.06,-7.87,.94],[4.27,-10.92,1.22],[5.62,-11.24,.78],[15.77,-7.73,.97]]){
     let y=elevation(x,z)
     grove(x*side,y,z,h*1.3)
     flowers(x*side,y+(z>0?.11:.16),z+.31,h)
   }
   for(const x of [4.39,7.8,16.08]){
     for(let k=0;k<6;k++){
       const X=side*x+rand(-.31,.31),z=rand(1.46,1.94),y=rand(.11,.32),w=rand(.08,.19)
       fungi.push([X,y,z,w,w*.63,w,0,r()*.3,r()*.3])
       stems.push([X,y*.5,z,.024,y,.024,0,0,0,0xffedbb])
     }
   }
   for(let i=0;i<12;i++){
     const x=side*rand(17.9,19.67),z=rand(-6,.7)
     hanging(ivy,x,rand(11.96,15.23),z,rand(2.1,5.4))
   }
 }
 for(let i=0;i<25;i++){
   const x=rand(-3.68,3.68),z=rand(-8.62,-6.85)
   const y=elevation(x,z)
   grove(x,y,z,rand(.58,1.18))
   if(i%6===1)flowers(x,y,z,.69)
 }
 for(let i=0;i<6;i++){
   const back=i>=3,x=(i%3-1)*(back?13.4:11.6),z=back?-13:0,y=back?4.8:0
   for(let j=0;j<4;j++){
     const side=j<2?1:-1
     const w=rand(1.86,2.37)
     hanging(ivy,x+side*w,y+(back?5.59:5.95),z+.91,rand(.35,.86))
     grove(x+side*w,y+(back?5.54:5.98),z+.18,rand(.32,.71),5)
   }
 }
 const rock=new T.MeshStandardMaterial({map:tex.cliff_c,normalMap:tex.cliff_n,roughness:.57})
 batch(scene,new T.DodecahedronGeometry(1),rock,walls,true)
 const foliage=breeze(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),.046)
 batch(scene,frond(),foliage,ferns)
 batch(scene,wildflowers(),breeze(new T.MeshStandardMaterial({vertexColors:true,emissive:0x4f1d03,side:T.DoubleSide}),.038),petals)
 batch(scene,new T.CylinderGeometry(.63,1,1,4),new T.MeshLambertMaterial({color:0x61702b}),stems)
 batch(scene,new T.SphereGeometry(1,10,6,0,TAU,0,1.87),new T.MeshLambertMaterial({color:0xeb6124,emissive:0x501502,side:T.DoubleSide}),fungi)
 mesh(scene,geometry(ivy),breeze(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),.0038),0,0,0,false)
 // Windblown leaves have their own 3D roll, pitch and flutter.
 const leaves=new T.InstancedMesh(geometry({position:[-.05,0,0,0,.016,-.102,.053,0,0,0,-.024,.104,0,.015,.01],
   index:[0,1,4,1,2,4,2,3,4,3,0,4]}),new T.MeshLambertMaterial({side:T.DoubleSide}),106)
 const meta=[],item=new T.Object3D()
 for(let i=0;i<leaves.count;i++){
   meta.push([rand(-22,18),rand(-16,12),rand(0,19),rand(.61,1.51),rand(.9,2.2)])
   leaves.setColorAt(i,new C().setHSL(rand(.055,.17),.84,rand(.29,.62)))
 }
 leaves.userData.lightOnly=true;leaves.frustumCulled=false;scene.add(leaves)
 return ()=>{
   const t=wind.value
   for(let i=0;i<leaves.count;i++){
     const [x,z,phase,s,w]=meta[i],u=(t*s+phase)%19,h=19-u
     item.position.set(x+u*.29+sin(t*.93+i),h,z+.54*sin(t*1.1+phase))
     item.rotation.set(t*s+phase,2.3*t*s,1.8*cos(u+i))
     item.scale.setScalar(w*Math.min(1,h*.62,(19-h)*.54))
     item.updateMatrix();leaves.setMatrixAt(i,item.matrix)
   }
   leaves.instanceMatrix.needsUpdate=true
 }
}
