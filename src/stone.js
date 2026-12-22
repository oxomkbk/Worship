import * as T from 'three'
import {V,C,mesh,makeCanvas,texture,geometry,batch} from './base.js'
import {sites,rng,TAU} from './crowd.js'

const W=5.45,H=6.32
// A relief map is sampled both by the cut-stone shader and for the inlay.
// Red is depth, green is the inscription, blue the fine ornament.
function inscription(s,icons,rd){
 const w=896,h=1040,c=makeCanvas(w,h)
 const size=396
 c.drawImage(icons[s.icon],(w-size)/2,183,size,size)
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='black'
 c.font='bold 157px Georgia, "Times New Roman", serif'
 c.fillText(s.name,w/2,709,w*.817)
 const logo=c.getImageData(0,0,w,h).data
 c.clearRect(0,0,w,h)
 function path(pts,width=5){
   c.lineWidth=width;c.beginPath()
   pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
 }
 for(const d of [-1,1]){
   const x=u=>w/2+u*d
   path([[x(360),319],[x(360),206],[x(304),150],[x(132),150]],4)
   path([[x(380),260],[x(380),192],[x(325),137],[x(252),137]],3)
   path([[x(327),808],[x(284),851],[x(58),851]],5)
   path([[x(180),840],[x(77),840],[x(46),812]],3)
   path([[x(362),580],[x(362),464]],4)
   path([[x(362),370],[x(373),392],[x(362),414],[x(351),392],[x(362),370]],4)
   path([[x(85),150],[x(42),150],[x(0),112],[x(-42),150],[x(0),187],[x(42),150]],4)
 }
 path([[448,824],[478,851],[448,878],[418,851],[448,824]],6)
 path([[448,838],[461,851],[448,864],[435,851],[448,838]],5)
 const ornament=c.getImageData(0,0,w,h).data
 c.clearRect(0,0,w,h)
 for(let i=0;i<42;i++){
   let x=rd()*w,y=rd()>.5?5:h-5
   if(i%2){y=rd()*h;x=rd()>.5?5:w-5}
   const a=Math.atan2(h/2-y,w/2-x)+(rd()-.5)*1.6
   for(let j=0;j<10;j++){
     let t=a+rd()*1.8-.9,nx=x+Math.cos(t)*24,ny=y+Math.sin(t)*24
     if(nx>56&&nx<w-56&&ny>140&&ny<h-170)break
     path([[x,y],[nx,ny]],(1-j*.09)*(2+rd()*6))
     x=nx;y=ny
   }
 }
 const cracks=c.getImageData(0,0,w,h).data
 c.clearRect(0,0,w,h)
 const result=c.createImageData(w,h)
 for(let i=0;i<logo.length;i+=4){
   result.data[i]=Math.max(logo[i+3],cracks[i+3]*.87,ornament[i+3]*.65)
   result.data[i+1]=logo[i+3];result.data[i+2]=ornament[i+3];result.data[i+3]=255
 }
 c.putImageData(result,0,0)
 return texture(c,false)
}
function rune(s,tex,icons,rd){
 const carving=inscription(s,icons,rd), pulse={value:0},selected={value:0},hover={value:0}
 const mat=new T.MeshStandardMaterial({map:tex.cliff_c,normalMap:tex.cliff_n,normalScale:new T.Vector2(.42,.42),roughness:.92})
 mat.onBeforeCompile=p=>{
   Object.assign(p.uniforms,{runeTex:{value:carving},pulse,selected,hover})
   p.fragmentShader='uniform sampler2D runeTex;uniform float pulse,selected,hover;\n'+p.fragmentShader
   .replace('#include <map_fragment>',`
    vec2 uvRune = vMapUv;
    vec3 r = texture2D(runeTex,uvRune).rgb;
    vec2 bevel=vec2(-.0035,.0038);
    float a=texture2D(runeTex,uvRune+bevel).r;
    float b=texture2D(runeTex,uvRune-bevel).r;
    float outer=texture2D(runeTex,uvRune+bevel*2.).r;
    float cut=clamp(a-b,-1.,1.);
    vec3 baseRock=texture2D(map,uvRune*vec2(1.15,1.35)).rgb;
    float grain=texture2D(map,uvRune*3.7).r;
    float edge=smoothstep(.26,.53,max(abs(uvRune.x-.5),abs(uvRune.y-.51)));
    baseRock=baseRock*vec3(.76,.855,.92)*(.78+grain*1.16);
    baseRock*=mix(.91,1.83,edge)*smoothstep(-.07,.19,uvRune.y);
    vec3 inlay=vec3(1.,.775,.414)*(.62+grain*1.5);
    diffuseColor.rgb=mix(baseRock,inlay,r.g)*(.98+.59*cut);
    diffuseColor.rgb+=vec3(.37,.256,.10)*r.b;
    diffuseColor.rgb*=1.-.78*max(r.r-r.g-r.b,0.);
    diffuseColor.rgb*=1.-.92*max(r.r-outer,0.);
    diffuseColor.rgb+=max(cut,0.)*vec3(.42,.36,.24)*(1.-r.r);
    float sweep=exp(-pow(abs(uvRune.y-pulse)*9.,2.))*selected;
    float nearGlyph=texture2D(runeTex,uvRune+bevel*3.).g;
    totalEmissiveRadiance+=vec3(1.,.68,.285)*(r.g*mix(.07,1.,outer)*(.35+hover*.51+selected*1.23+sweep*1.73)+r.b*(.08+selected*.93)+nearGlyph*.19*selected);
    float rimLight=exp(-33.*abs(max(abs(uvRune.x-.5)*1.04,abs(uvRune.y-.49))-.448));
    totalEmissiveRadiance+=vec3(.205,.097,.015)*rimLight*selected*(.59+grain*2.1);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    float ax=texture2D(runeTex,uvRune+vec2(.0035,0.)).r-texture2D(runeTex,uvRune-vec2(.0035,0.)).r;
    float ay=texture2D(runeTex,uvRune+vec2(0.,.004)).r-texture2D(runeTex,uvRune-vec2(0.,.004)).r;
    normal=normalize(normal+tbn*vec3(ax,ay,0.)*.94);
   `)
 }
 return {mat,pulse,selected,hover}
}
function roughCut(rd,w,h,d,face=false){
 const data={position:[],uv:[],index:[]}
 const outline=[[-.47,0],[-.23,-.015],[.28,-.016],[.485,.004],[.507,.13],[.497,.35],[.515,.56],[.48,.87],[.427,.945],[.29,.988],[.02,1.015],[-.29,.987],[-.433,.928],[-.49,.82],[-.503,.54],[-.49,.31],[-.51,.125]]
 const n=outline.length
 for(const a of outline){a[0]+=(rd()-.5)*.035;a[1]+=(rd()-.5)*.04}
 function tri(a,b,c){data.index.push(a,b,c)}
 for(const [k,z,off] of [[.90,.5,0],[.964,.446,.045],[1,.28,.09],[1,-.275,.095],[.956,-.46,.05],[.84,-.5,.012]]){
   for(let i=0;i<n;i++){
     const [x,y]=outline[i],j=data.position.length/3
     let X=x*k+(rd()-.5)*off*.4,Y=(y-.5)*k+.5+(rd()-.5)*off*.43
     data.position.push(X*w,Y*h,d*(z+off*(rd()-.5)))
     data.uv.push(.5+X,Y)
     if(j>=n){
       const a=j-n,b=a+(i===n-1?1-n:1)
       tri(a,j,b);tri(b,j,b+n)
     }
   }
 }
 for(let i=1;i<n-1;i++){tri(5*n,5*n+i+1,5*n+i)}
 const split=data.index.length
 for(let i=1;i<n-1;i++)tri(0,i,i+1)
 let g=geometry(data).toNonIndexed()
 g.computeVertexNormals()
 const uv=g.attributes.uv,v=g.attributes.position
 for(let i=0;i<split;i+=3){
   const normal=new V().fromBufferAttribute(g.attributes.normal,i)
   for(let j=i;j<i+3;j++){
     const x=v.getX(j),y=v.getY(j),z=v.getZ(j)
     if(Math.abs(normal.z)<.78)uv.setXY(j,(x+z)*.34,(y-z)*.31)
     if(h<1)uv.setXY(j,(x+y)*.29,(z+y)*.29)
   }
 }
 if(face){g.addGroup(0,split,0);g.addGroup(split,g.attributes.position.count-split,1)}
 return g
}
export function shrines(scene,{tex,icons},effects){
 const rd=rng(231), rock=new T.MeshStandardMaterial({map:tex.cliff_c,normalMap:tex.cliff_n,color:0xd3cfb8,flatShading:true})
 const moss=new T.MeshStandardMaterial({color:0x799d37,map:tex.grass_c,normalMap:tex.grass_n,normalScale:new T.Vector2(.48,.48)})
 const stones=[]
 for(const s of sites){
   const g=new T.Group();scene.add(g);g.userData.site=s.id;g.position.set(s.x,s.y,s.z)
   g.scale.setScalar(s.rear?.94:1)
   const mark=rune(s,tex,icons,rd)
   mesh(g,roughCut(rd,W,H,1.97,true),[rock,mark.mat],0,.19,0)
   mesh(g,roughCut(rd,6.68,.49,3.2),rock,0,-.16,.16)
   mesh(g,roughCut(rd,6.17,.38,2.59),rock,0,.24,.07)
   // Moss is restricted to the broken crown and outside edges.
   const patches=[]
   for(let i=0;i<82;i++){
     const x=(rd()-.5)*4.97,t=rd()
     let y=6.51-.51*(x/2.6)**2,z=rd()*1.46-.78,r=.14+rd()*.36
     if(t<.29){y=.59+rd()*.14;z=1.27}
     if(t>.81){y=1+rd()*4.94;z=.57+rd()*.26;r*=.68}
     patches.push([t>.81?Math.sign(x)*2.56:x,y,z,r,.11+rd()*.115,r*.79,0,.19*rd(),-x*.15, new C(0xeeee95).multiplyScalar(.53+rd())])
   }
   batch(g,new T.IcosahedronGeometry(1,0),moss,patches)
   for(let i=0;i<2;i++)effects.fire(s.x+(i?1:-1)*(s.rear?3.05:3.24),s.y,s.z+1.34,s.rear?.75:1)
   effects.shade(s.x,s.y+.025,s.z+.4,10,5.65)
   stones.push({g,mark,s})
 }
 let last=-1,start=-1
 return {stones,update(time,target,hover){
   if(target!==last){last=target;start=time}
   for(const {mark,s} of stones){
     mark.selected.value=+(s.id===target)
     mark.pulse.value=Math.min(2,(time-start)*1.43-.12)
     mark.hover.value=+(s.id===hover&&!s.rear)
   }
 }}
}
