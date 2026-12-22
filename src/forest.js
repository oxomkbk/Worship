import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {batch,mesh,makeCanvas,texture,geometry,breeze,V,C} from './base.js'
import {sites,clamp,TAU,rng} from './crowd.js'
const rd=rng(92311),rr=(a,b)=>a+rd()*(b-a),sin=Math.sin,cos=Math.cos
const smooth=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)}
export function elevation(x,z){
 const edge=smooth(17.5,25,Math.abs(x))+smooth(12.1,23,z)+smooth(16,28,-z)
 const rise=4.8*smooth(3.9,8.65,-z)
 return rise+edge*(1.27+.52*sin(x*.72+z*.41)+.7*sin(z*.8-x*.16)+.46*cos(.97*x+z*.65))
}
function canopy(){
 const c=makeCanvas(1024)
 c.fillStyle='#fff';c.fillRect(0,0,1024,1024)
 function patch(x,y,r){
   c.save();c.translate(x,y);c.scale(1,.77);c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.restore()
 }
 for(let i=0;i<84;i++){
   let a=rd()*TAU,x=rd()*1024,y=rd()*1024,r=rr(30,140)
   c.fillStyle='rgba(0,0,0,.4)'
   for(let j=0;j<10;j++){
     const u=x+rr(-r,r),v=y+rr(-r,r)
     for(let k=0;k<8;k++){
       let X=u+rr(-26,26),Y=v+rr(-26,26),S=rr(4,25)
       patch(X,Y,S)
       if(X<28||X>996)patch(X+(X>512?-1024:1024),Y,S)
       if(Y<28||Y>996)patch(X,Y+(Y>512?-1024:1024),S)
     }
   }
 }
 const t=texture(c,false);t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
function ground(scene,tex){
 const g=new T.PlaneGeometry(152,152,304,304);g.rotateX(-Math.PI/2)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++)p.setY(i,elevation(p.getX(i),p.getZ(i)))
 g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({map:tex.forest_c,normalMap:tex.forest_n,normalScale:new T.Vector2(.66,.66),roughness:.91})
 const shadow=canopy()
 m.onBeforeCompile=s=>{
   s.uniforms.grass={value:tex.grass_c}
   s.uniforms.rock={value:tex.cliff_c}
   s.uniforms.shade={value:shadow}
   s.fragmentShader='uniform sampler2D grass, rock, shade;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec2 loc=(vMapUv-.5)*vec2(152.,-152.);
     vec2 uv=loc*.16;
     vec3 ground=texture2D(map,uv).rgb;
     vec3 grassC=texture2D(grass,uv*.85).rgb;
     float cloud=textureLod(shade,loc*.027,5.).r;
     float leaf=textureLod(shade,loc*.034,2.1).r;
     float edge=max(abs(loc.x)*.83-13.,loc.y-11.);
     float path=abs(loc.x+.65*sin(.54*loc.y));
     float mud=clamp(smoothstep(2.4,3.5,path)+smoothstep(0.,3.,10.-loc.y),0.,1.);
     float moss=clamp(.32+edge*.19+(grassC.g-.15)*2.9+(cloud-.5)*1.46,.012,1.)*mud;
     float field=smoothstep(11.,18.,abs(loc.x))+smoothstep(11.,16.,loc.y)+(1.-smoothstep(-2.,1.,loc.y));
     moss+=field*.41*mud;
     vec3 rockC=texture2D(rock,uv*1.65).rgb;
     vec3 floorC=mix(ground*vec3(1.27,1.04,.97),rockC*vec3(1.42,1.12,.92),.37+.30*(1.-mud));
     vec3 turf=grassC*vec3(.31,.91,.46)*(.87+cloud*.5);
     diffuseColor.rgb=mix(floorC,turf,clamp(moss,0.,1.));
     // Broken slate causeways buried in soil. The albedo, mortar and wet
     // patches are anchored in world space, including on the upper terrace.
     vec2 q=loc-vec2(round(loc.x/11.6)*11.6,6.87);
     float radial=length(q);
     float arcDist=abs(radial-4.84);
     float unit=atan(q.y,q.x)*6.3661977;
     float joint=min(fract(unit),1.-fract(unit))*radial*.157;
     float border=min(.295-arcDist,joint);
     float erode=.142*(.19-grassC.r)+.037*(.61-leaf);
     float stones=smoothstep(.0,.052,border-erode)*smoothstep(.18,.64,cloud*.66+rockC.g*1.39);
     float engraving=1.-smoothstep(.014,.032,abs(arcDist-.159));
     float lip=1.-smoothstep(.035,.095,border-erode);
     vec3 slate=rockC*vec3(.76,.87,.91)*(.91+.54*fract(sin(floor(unit)*78.23)*314.23));
     slate*=1.-.34*engraving-.24*lip;
     diffuseColor.rgb=mix(diffuseColor.rgb,slate,.84*stones);
     diffuseColor.rgb*=mix(vec3(.19,.38,.5),vec3(1.7,1.44,1.02),leaf*.62+cloud*.38);
     diffuseColor.rgb*=1.-.37*clamp(field,0.,1.);
   `)
 }
 // Keep normal UV repetition in the texture transform, including derivative sampling.
 tex.forest_n.repeat.set(24,24)
 return mesh(scene,g,m,0,0,0,false)
}
function branchMap(){
 const c=makeCanvas(512,256),random=rng(343)
 c.strokeStyle='#776348';c.lineWidth=3;c.beginPath();c.moveTo(1,126)
 c.quadraticCurveTo(238,163,470,124);c.stroke()
 for(let j=0;j<13;j++){
   const x=21+j*33,y=124+Math.sin(x/510*Math.PI)*18
   for(const side of [-1,1]){
     c.save();c.translate(x,y);c.rotate(side*(.65+random()*.71)*Math.min(1,(13-j)*.33))
     const h=(.62+random()*.34)*Math.min(1,(14-j)*.32)
     c.scale(h,h)
     const v=44+random()*50
     c.fillStyle='hsl(68,25%,'+v+'%)'
     c.beginPath();c.moveTo(0,0);c.bezierCurveTo(58,-43,81,-15,122,-7)
     c.bezierCurveTo(81,-4,51,40,0,0);c.fill()
     c.strokeStyle='#f9f6cf77';c.lineWidth=1.45;c.beginPath();c.moveTo(2,0);c.lineTo(107,-6);c.stroke()
     c.restore()
   }
 }
 return texture(c)
}
function treeGeometry(scene,tex){
 let wood,vines,leaves,vineLeaves
 const groves=Array.from({length:24},(_,i)=>({a:i*TAU/24,wood:[],vines:[],leaves:{position:[],color:[],index:[],uv:[]},vineLeaves:{position:[],color:[],index:[],uv:[]},group:new T.Group()}))
 function trunk(points,radii,n,list=wood){
   const data={position:[],uv:[],index:[]},phase=rd()*6
   let last=new V(1,0,0)
   for(let j=0;j<points.length;j++){
     const p=points[j],dir=points[Math.min(points.length-1,j+1)].clone().sub(points[Math.max(0,j-1)]).normalize()
     if(Math.abs(last.dot(dir))>.97)last.set(0,1,0)
     const y=dir.clone().cross(last).normalize(),x=y.clone().cross(dir).normalize();last=x
     for(let i=0;i<=n;i++){
       const a=i/n*TAU,r=radii[j]*(1+.106*cos(a*5+phase)+.067*sin(a*3+phase+j*.53)+rd()*.053)
       data.position.push(...p.clone().addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a)).toArray())
       data.uv.push(i/n*Math.max(1,radii[0]*1.84),j*.59)
       if(j&&i){
         const k=j*(n+1)+i,b=k-n-1
         data.index.push(b-1,b,k,b-1,k,k-1)
       }
     }
   }
   list.push(geometry(data))
 }
 function leaf(d,x,y,z,a,r,c,v){
   const k=d.position.length/3,dx=cos(a)*r,dz=sin(a)*r
   d.position.push(x-dz*.24,y+r*.13,z+dx*.24,x+dx-dz*.24,y+v+r*.12,z+dz+dx*.24,x+dx+dz*.24,y+v-r*.12,z+dz-dx*.24,x+dz*.24,y-r*.13,z-dx*.24)
   d.uv.push(0,0,1,0,1,1,0,1)
   d.index.push(k,k+1,k+2,k,k+2,k+3)
   for(const f of [.52,1.05,1,.82])d.color.push(c.r*f,c.g*f,c.b*f)
 }
 function crown(x,y,z,size,count){
   const c=new C().setHSL(rr(.19,.33),rr(.38,.66),rr(.117,.26))
   for(let j=0;j<count;j++){
     const a=rd()*TAU,r=size*Math.sqrt(rd()),v=rr(-1,1)*size*.52
     leaf(leaves,x+cos(a)*r,y+v,z+sin(a)*r,rd()*TAU,rr(.57,1.78),c,rr(-.48,.52))
   }
 }
 function grow(x,z,r,near){
   if(z>-.1&&z<13 && Math.abs(x)>17)x=Math.sign(x)*Math.max(Math.abs(x),18.49+1.68*r)
   ;({wood,vines,leaves,vineLeaves}=groves[(24+Math.round(24*Math.atan2(x,z)/TAU))%24])
   let y=elevation(x,z)-.48,X=rr(-2.2,2.2),Z=rr(-2,2)
   let levels=[0,.93,2.94,6.6,11,17,31,82]
   let pts=levels.map((h,i)=>new V(x+X*h/16+.27*sin(i),y+h,z+Z*h/16+.22*sin(i)))
   trunk(pts,[1.7,1.34,1.05,.97,.84,.76,.54,.29].map(f=>f*r),near?15:8)
   for(let j=0;j<(near?9:2);j++){
     let a=j*2.39+x,r1=rr(3.9,8)
     const p1=pts[3+j%3].clone(),p2=p1.clone().add(new V(cos(a)*r1*.57,rr(1.2,3.4),sin(a)*r1*.57))
     if(z>-13 && Math.abs(p2.x)<19){
       p2.y+=4.4
       p2.x=Math.sign(x)*Math.max(Math.abs(p2.x),18.7)
     }
     const p3=p2.clone().add(new V(.5*cos(a)*r1,rr(2,3.5),.5*sin(a)*r1))
     if(z>-13)p3.x=Math.sign(x)*Math.max(18.6,Math.abs(p3.x))
     trunk([p1,p2,p3],[.43*r,.25*r,.067*r],near?7:5)
     crown(p3.x,p3.y,p3.z,near?3.9:4.7,near?120:44)
     if(near&&rd()<.72){
       let q=[],ra=[]
       const len=rr(3.5,11)
       for(let u=0;u<=12;u++){
         const p=p2.clone().add(new V(.25*sin(u*.6),-u*len/12,.15*cos(u*.6)))
         q.push(p);ra.push(.048-u*.0026)
         for(let k=0;k<4;k++)leaf(vineLeaves,p.x,p.y,p.z,rd()*TAU,rr(.32,.64),new C(0x649341),rr(-.3,-.05))
       }
       trunk(q,ra,4,vines)
     }
   }
   if(!near)return
   for(let i=0;i<9;i++){
     const a=TAU*i/9+rd()*.36,q=[],ra=[],l=rr(2.3,4.3)*r
     for(let j=0;j<7;j++){
       const b=a+.22*sin(j*1.2+i),D=(.44+.147*j)*l*.74
       const X=x+cos(b)*D,Z=z+sin(b)*D
       let Y=Math.min(y+.5,elevation(X,Z))+(j===0?1.95:j===1?.91:.26-j*.056)
       if(Math.abs(X)<18.45&&Z>1.65&&Z<12.65)Y=-1.25
       q.push(new V(X,Y,Z));ra.push((.56-j*.086)*r)
     }
     trunk(q,ra,7)
   }
 }
 for(let i=0;i<6;i++){
   for(let j=-8;j<=8;j++){
     const z=-19-i*6.3+rr(-2.2,2.2),x=j*5.8+rr(-2,2)
     grow(x,z,rr(.5,1.78),i<2&&Math.abs(x)<26)
   }
 }
 for(const side of [-1,1]){
   for(let j=0;j<3;j++)for(let i=0;i<10;i++){
     grow(side*(21+j*6.4+rr(-1.6,2)),i*6.4-14+rd()*2,rr(.72,2.17),j===0&&i<6)
   }
   for(const [x,z,r] of [[18.9,-4.8,1.37],[18.9,2.5,1.23],[16.9,14.8,1.49],[12.7,17.5,1.7],[7.4,22,1.19],[6.4,-15.7,1.19]])grow(x*side,z,r,true)
   for(let i=0;i<18;i++)grow(side*rr(.1,22),rr(34,55),rr(.87,1.47),false)
 }
 // Higher canopy visible through gaps when a tall display looks up into the forest.
 for(const g of groves){
   ;({wood,vines,leaves,vineLeaves}=g)
   for(let i=0;i<5;i++){
     const a=g.a+rr(-.135,.135),d=rr(19,40)
     const end=new V(d*sin(a),rr(24,31),d*cos(a))
     crown(end.x,end.y,end.z,5.25,210)
   }
 }
 const bark=new T.MeshStandardMaterial({map:tex.bark_c,normalMap:tex.bark_n,color:0x625643,normalScale:new T.Vector2(1.25,1.25)})
 bark.onBeforeCompile=s=>{
   s.uniforms.lichen={value:tex.grass_c}
   s.vertexShader='varying vec3 forestP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n forestP=position;')
   s.fragmentShader='uniform sampler2D lichen; varying vec3 forestP;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 fuzz=texture2D(lichen,vMapUv*vec2(1.,1.8)).rgb;
      float split=texture2D(map,vMapUv*vec2(2.7,.42)).r;
      diffuseColor.rgb*=smoothstep(.095,.43,split)*.8+.48;
      float low=1.-smoothstep(1.,6.,forestP.y+min(forestP.z*.24,0.));
      float moss=smoothstep(.38,.71,low*.43+fuzz.g+.14*cos(forestP.x*3.1+forestP.z));
      diffuseColor.rgb=mix(diffuseColor.rgb,fuzz*vec3(.17,.46,.15),moss);
   `)
 }
 const vm=new T.MeshLambertMaterial({color:0x3e4d23}),lm=breeze(new T.MeshLambertMaterial({map:branchMap(),alphaTest:.34,vertexColors:true,side:T.DoubleSide}),.0024)
 for(const {group,wood,vines,leaves,vineLeaves} of groves){
   if(!wood.length)continue
   scene.add(group);mesh(group,mergeGeometries(wood),bark,0,0,0,false)
   if(vines.length)mesh(group,mergeGeometries(vines),vm,0,0,0,false)
   for(const d of [leaves,vineLeaves])if(d.position.length)mesh(group,geometry(d),lm,0,0,0,false)
 }
 // Clear the line of sight in front of the orbiting camera.
 return camera=>{
   const a=Math.atan2(camera.position.x,camera.position.z)
   const close=Math.hypot(camera.position.x,camera.position.z)<16
   for(const grove of groves)grove.group.visible=close||cos(a-grove.a)<.50
 }
}
function undergrowth(scene,models,tex,effects){
 const lib={}
 for(const [type,name] of Object.entries({fern:'fern_02',rock:'rock_moss_set_01',bush:'shrub_02',stump:'tree_stump_01'})){
   const choices=lib[type]=[]
   models[name].updateMatrixWorld(true)
   models[name].traverse(m=>{
     if(!m.isMesh)return
     const source=m.geometry,g=new T.BufferGeometry()
     for(const [key,size] of [['position',3],['normal',3],['uv',2]]){
       const a=source.attributes[key],arr=[]
       for(let i=0;i<a.count;i++)for(let j=0;j<size;j++)arr.push(a.getComponent(i,j))
       g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
     }
     g.setIndex(source.index);g.applyMatrix4(m.matrixWorld);g.computeBoundingBox()
     const box=g.boundingBox,c=box.getCenter(new V()),sz=box.getSize(new V()),u=1/Math.max(sz.x,sz.z)
     g.translate(-c.x,-box.min.y,-c.z);g.scale(u,u,u)
     const plant=type==='fern'||type==='bush'
     const mat=new T.MeshLambertMaterial({color:plant?0xa9da72:0xd1d8b8,map:m.material.map,alphaTest:plant?.42:0,side:plant?T.DoubleSide:T.FrontSide})
     choices.push({g,mat:plant?breeze(mat,.026):mat,list:[]})
   })
 }
 function place(t,x,z,r,y=elevation(x,z),sy=r){
   const pp=lib[t],a=pp[Math.floor(rd()*pp.length)]
   if(z>-8.65&&z<-3.5){
     // Keep the upper terrace in sight and leave the steps clear.
     const cap=Math.max(.55,Math.min(z<-6.8?1.5:2.65,(Math.abs(Math.abs(x)-6.12)-1.56)*1.72))
     const factor=Math.min(1,cap/r)
     sy*=factor;r*=factor
     y=Math.min(y,elevation(x,z)-r*.21)
   }
   if(Math.abs(Math.abs(x)-8.66)<1.08 && z<-2.04&&z>-8.64)y-=1.46
   a.list.push([x,y-r*(t==='rock'?.127:.042),z,r,sy,r,rd()*6,0,0,new C().setScalar(rr(.59,1.23))])
   if(r>.92&&Math.abs(x)<21&&z>-18&&z<16)effects.shade(x,y+.02,z,r*1.7,r*1.34)
 }
 for(let i=0;i<490;i++){
   const x=rr(-29,29),z=rr(-26,19)
   if(Math.abs(x)<18.65&&z>-15&&z<13.65)continue
   place(i%4==0?'rock':i%5?'bush':'fern',x,z,rr(1.65,4.38))
 }
 for(let i=0;i<155;i++){
   const x=rr(-19,19),z=rr(-8.16,-3.8)
   if(Math.abs(Math.abs(x)-6.12)<1.54)continue
   place(i%3===0?'rock':rd()>.4?'fern':'bush',x,z,rr(1.12,3.47),elevation(x,z)-.8)
 }
 for(const s of sites){
   for(const side of [-1,1]){
     for(let i=0;i<17;i++){
       const x=s.x+(i<3?rr(2.3,3.55):rr(3.1,5.29))*side,z=s.z+rr(-1.9,i<3?1.78:1.98)
       const size=i<3?rr(.65,1.36):rr(1.24,2.6)
       place(i%4===0?'rock':i%5===0?'bush':'fern',x,Math.min(z,s.z+2.42-.55*size),size)
     }
   }
   for(let i=0;i<9;i++)place('rock',s.x+rr(-3.11,3.11),s.z+rr(1.65,2.13),rr(.16,.58))
 }
 for(const side of [-1,1]){
   place('stump',side*16.7,13.5,2.48)
   place('stump',side*17.7,-3.3,2.54)
   for(let i=0;i<38;i++){
     let x=rr(4.1,18),z=rr(13.22,17.13)+Math.max(0,10-x)*.23
     place(i%6===0?'rock':i%5?'fern':'bush',x*side,z,rr(1.03,3.3))
   }
 }
 
 for(let i=0;i<136;i++){
   const x=rr(3.92,15.6)*(i%2?1:-1),z=rr(17.33,28)
   place(i%4===0?'rock':'fern',x,z,rr(1.2,3.4))
 }
 for(const type in lib)for(const {g,mat,list} of lib[type]){
   const far=([x,y,z])=>Math.abs(x)>19.5||z<-16.6||z>17.7
   list.sort((a,b)=>Number(far(a))-Number(far(b)))
   const layer=batch(scene,g,mat,list,false)
   if(layer)layer.userData.density=[list.filter(p=>!far(p)).length,list.length]
 }
 const stairs=[],chips=[],ridge=[]
 for(const side of [-1,1]){
   for(let j=0;j<17;j++){
     for(let i=0;i<3;i++)stairs.push([side*6.12+1.08*(i-1),j*.3-.17,-3.46-j*.327,rr(1.065,1.124),.37,rr(.53,.65),rr(-.052,.052),0,rr(-.029,.029)])
   }
 }
 for(let side=-1;side<2;side++)for(let j=0;j<22;j++){
   let x=side===0?rr(-3.85,3.85):side*rr(11.15,18.4)
   ridge.push([x,rr(.53,1.64),rr(-7.31,-6.1),rr(1.83,2.47),rr(2.1,3.17),rr(1.63,2.1),rd(),rd()*.25,rd()*.36,new C(0x8c9980)])
 }
 const stone=new T.MeshStandardMaterial({map:tex.cliff_c,normalMap:tex.cliff_n,color:0xb4b4a4})
 batch(scene,new T.BoxGeometry(),stone,stairs,true)
 batch(scene,new T.DodecahedronGeometry(1,1),stone,ridge,true)
 for(let i=0;i<470;i++){
   const path=i<76
   const x=path?rr(-2.47,2.47):rr(-18,18),z=path?rr(11.44,24):rr(-2.5,14.7),r=path?rr(.28,.95):rr(.035,.17)
   chips.push([x,elevation(x,z)+.005,z,r,path?.056:r*.38,r*rr(.56,1.1),rr(-.6,.6),0,0,new C().setScalar(rr(.5,1.47))])
 }
 batch(scene,new T.DodecahedronGeometry(),stone,chips)
}
function litter(scene){
 const d={position:[],index:[],color:[]}
 for(let j=0;j<5300;j++){
   const x=rr(-22,22),z=rr(-16,16),y=elevation(x,z)+.014
   const blade=(z>11.9||z<2||Math.abs(x)>17.5)&&!(z<-8.49&&z>-11.5)
   if(!blade&&rd()<.58)continue
   const tint=blade?new C().setHSL(rr(.19,.30),.55,rr(.115,.23)):new C().setHSL(rr(.055,.147),.61,rr(.23,.55))
   for(let i=0;i<(blade?6:1);i++){
     const a=rd()*TAU,k=d.position.length/3,r=blade?rr(.08,.34):rr(.043,.146),t=r*.31
     const X=x+.127*cos(a),Z=z+.127*sin(a)
     d.position.push(X-t*sin(a),y,Z+t*cos(a),X+r*cos(a),y+(blade?r*1.43:.031),Z+r*sin(a),X+t*sin(a),y,Z-t*cos(a))
     d.index.push(k,k+1,k+2)
     for(const f of [.31,1,.72])d.color.push(tint.r*f,tint.g*f,tint.b*f)
   }
 }
 mesh(scene,geometry(d),new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),0,0,0,false)
}
export function forest(scene,{tex,models},effects){
 ground(scene,tex)
 const cull=treeGeometry(scene,tex);undergrowth(scene,models,tex,effects);litter(scene)
 return cull
}
