import * as T from 'three'
import {rng} from './crowd.js'
import {texture,makeCanvas} from './base.js'

// Tileable foliage transmittance in light space, shared by mist and surfaces.
function skylight(){
 const ctx=makeCanvas(768),rand=rng(7001)
 ctx.fillStyle='#fff';ctx.fillRect(0,0,768,768)
 for(let i=0;i<124;i++){
   const x=rand()*768,y=rand()*768
   for(let j=0;j<42;j++){
     const a=rand()*6.283,r=Math.sqrt(rand())*61
     const u=(768+x+Math.cos(a)*r)%768,v=(768+y+Math.sin(a)*r)%768
     const size=3+rand()*14,tilt=rand()*Math.PI
     ctx.fillStyle='rgba(0,0,0,.51)'
     for(const dx of (u<18?[0,768]:u>750?[0,-768]:[0]))
       for(const dy of (v<18?[0,768]:v>750?[0,-768]:[0])){
         ctx.beginPath();ctx.ellipse(u+dx,v+dy,size,size*.53,tilt,0,Math.PI*2);ctx.fill()
       }
   }
 }
 const t=texture(ctx,false);t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
const vertexShader=`
varying vec2 v;
void main(){ v=uv;gl_Position=vec4(position.xy,0.,1.); }
`
const common=`
varying vec2 v;
uniform sampler2D zBuffer,beauty,branches;
uniform mat4 invProj,eye;
uniform vec2 pixel;
uniform float clock;
uniform vec3 sun;
vec3 pos(vec2 u){
  float z=texture2D(zBuffer,u).x;
  vec4 p=invProj*vec4(u*2.-1.,z*2.-1.,1.);
  return p.xyz/p.w;
}
float hash(vec2 p){return fract(52.982*fract(.06711056*p.x+.00583715*p.y));}
vec2 projectLight(vec3 p){return p.xz-p.y*sun.xz/sun.y;}
float opening(vec2 uv){
  vec2 a=uv*.041+.0017*vec2(sin(clock*.47+uv.x),cos(clock*.54+.46*uv.y));
  return textureLod(branches,a,1.6).r;
}
float beam(vec2 p,vec2 center,vec2 radius){
  vec2 d=(p-center)/radius;
  return exp(-dot(d,d));
}
`
// March only to the frontmost surface, using the real directional shadow map.
// Each canopy opening has a corresponding pool of light on the forest floor.
const volume=common+`
uniform highp sampler2DShadow shadowDepth;
uniform mat4 toLight;
uniform int steps;
void main(){
 vec3 end=(eye*vec4(pos(v),1.)).xyz;
 vec3 delta=end-eye[3].xyz;
 float len=length(delta);
 vec3 dir=delta/max(len,.01);
 float l=min(len,34.);
 float stride=l/float(steps);
 vec3 stepV=-dir*stride;
 vec3 p=end+stepV*hash(gl_FragCoord.xy);
 float haze=0., cool=0.;
 for(int i=0;i<32;i++){
   if(i>=steps)break;
   vec3 sc=(toLight*vec4(p,1.)).xyz;
   if(p.y<20.&&p.y>-.5&&abs(p.x)<25. && p.z<14. && p.z>-36.){
     float lit=texture(shadowDepth,vec3(sc.xy,sc.z-.00065));
     vec2 q=projectLight(p);
     float sky=opening(q);
     float window=beam(q,vec2(-4.8,3.4),vec2(.81,1.78))*1.15
                 +beam(q,vec2(-7.6,2.5),vec2(.36,1.3))*.9
                 +beam(q,vec2(.8,6.),vec2(2.48,2.4))*.42
                 +beam(q,vec2(5.,-7.3),vec2(.96,1.98))*.85
                 +beam(q,vec2(12.,1.4),vec2(1.24,1.85))*.63;
     float air=smoothstep(-.6,6.,p.y)*(1.-smoothstep(12.,20.,p.y));
     float region=1.-smoothstep(8.,14.,p.z);
     haze+=(.026+window)*(.084+sky)*lit*stride*air*region;
     cool+=stride*.014*smoothstep(12.,25.,-p.z)*region;
   }
   p+=stepV;
 }
 vec3 glow=vec3(0.);
 for(int i=0;i<10;i++){
   float a=float(i)*2.4;
   vec2 du=vec2(cos(a),sin(a))*pixel*(2.+float(i)*1.1);
   vec3 c=texture2D(beauty,v+du).rgb;
   glow+=max(min(c,vec3(4.))-vec3(.61),0.)*.10;
 }
 gl_FragColor=vec4(vec3(.061,.036,.013)*haze+vec3(.16,.4,.36)*cool+glow*.19,len);
}
`
const finalPass=common+`
uniform sampler2D mist;
uniform vec2 mistPixel;
uniform int detail;
uniform float planeD;
float ao(vec3 p){
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 float occ=0.;
 float a=6.283*hash(gl_FragCoord.xy);
 vec2 stepDir=vec2(sin(a),cos(a));
 float scale=clamp(.47/(-p.z*invProj[1].y*pixel.y),3.,48.);
 for(int i=0;i<12;i++){
   float fi=float(i)+.5;
   vec2 d=stepDir*pixel*(1.45+scale*fi/12.);
   vec3 q=pos(v+d)-p;
   float r=length(q);
   occ+=max(dot(q,n)/max(.001,r)-.115,0.)*(1.-smoothstep(.04,.86,r));
   stepDir=mat2(-.737,-.676,.676,-.737)*stepDir;
 }
 return 1.-clamp(occ*.172,0.,.56);
}
vec3 torch(vec3 p){
 float column=clamp(floor(p.x/11.6+.5),-1.,1.);
 float rear=1.-step(-6.,p.z);
 float d=abs(p.x-column*mix(11.6,13.4,rear))-mix(3.24,3.05,rear);
 vec3 point=vec3(d,p.y-mix(1.43,5.87,rear),p.z-mix(1.34,-11.66,rear));
 float f=dot(point,point);
 float phase=clock*10.+column*11.+sign(p.x)+rear*3.;
 float power=(.87+.12*sin(phase)+.07*sin(phase*1.83))*(1.-smoothstep(.6,7.,f));
 return vec3(.57,.17,.022)*power/(.6+f);
}
void main(){
 vec3 view=pos(v);
 vec3 p=(eye*vec4(view,1.)).xyz;
 vec3 base=texture2D(beauty,v).rgb;
 float d=length(view);
 vec3 fog=vec3(0.);float weights=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec4 h=texture2D(mist,v+vec2(float(i),float(j))*mistPixel*.91);
   float w=1./(1.+abs(h.a-d)*.66+float(i*i+j*j)*.53);
   fog+=w*h.rgb;weights+=w;
 }
 fog/=weights;
 // Reduce veiling glare where the visible surface lies on a carved face.
 float sx=abs(p.x-round(p.x/(p.z<-7.?13.4:11.6))*(p.z<-7.?13.4:11.6));
 float mark=(1.-smoothstep(2.25,3.45,sx))*(1.-smoothstep(.96,2.,abs(p.z-(p.z<-7.?-12.5:.5))));
 fog*=1.-.72*mark;
 fog*=1.-.34*(1.-smoothstep(-10.,-6.,p.z));
 float ambient=detail>1?ao(view):1.;
 float forest=1.-smoothstep(planeD+4.,planeD+25.,d);
 float luma=dot(base,vec3(.2126,.7152,.0722));
 float sky=opening(projectLight(p));
 float zone=clamp((abs(p.x)-15.)*.24,0.,1.);
 vec3 sunlight=mix(vec3(.52,.695,.81),vec3(1.27,1.16,.945),sky);
 float shade=forest*(1.-smoothstep(.25,.93,luma))*(1.-mark*.7);
 vec3 col=base*mix(vec3(1.),sunlight,shade);
 col*=mix(vec3(1.),vec3(.58,.845,.91),zone*forest);
 col*=ambient;
 col+=torch(p)*(.17+min(base*3.5,vec3(.87)))*ambient;
 col+=fog;
 col+=vec3(.002,.006,.008);
 col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,1.095);
 gl_FragColor=vec4(max(vec3(0.),col),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
export function makeLightPass(renderer,camera,light){
 const available=renderer.extensions.has('EXT_color_buffer_float')
 const uniforms={}
 const u=(name,value)=>uniforms[name]={value}
 u('eye',camera.matrixWorld);u('invProj',camera.projectionMatrixInverse)
 u('toLight',light.shadow.matrix);u('sun',light.position.clone().normalize())
 u('pixel',new T.Vector2());u('mistPixel',new T.Vector2());u('clock',0);u('steps',26);u('detail',2)
 u('branches',skylight());u('shadowDepth',null);u('planeD',44)
 u('zBuffer',null);u('beauty',null);u('mist',null)
 const quad=new T.PlaneGeometry(2,2)
 function shader(fragmentShader,toneMapped){
   const o=new T.Mesh(quad,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,depthTest:false,toneMapped}))
   o.frustumCulled=false;return o
 }
 const air=shader(volume,false),output=shader(finalPass,true)
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 let hdr,low,prev=''
 function size(w,h,q){
   const key=w+','+h+','+q
   if(key===prev)return
   prev=key
   hdr?.dispose();low?.dispose()
   hdr=low=null
   if(!available||q===0)return
   const f=q===2?2:3,tw=Math.ceil(w/f),th=Math.ceil(h/f)
   hdr=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:q===2?4:2,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)})
   low=new T.WebGLRenderTarget(tw,th,{type:T.HalfFloatType,depthBuffer:false})
   uniforms.pixel.value.set(1/w,1/h);uniforms.mistPixel.value.set(1/tw,1/th)
   uniforms.zBuffer.value=hdr.depthTexture;uniforms.beauty.value=hdr.texture;uniforms.mist.value=low.texture
   uniforms.detail.value=q;uniforms.steps.value=q===2?32:17
 }
 renderer.info.autoReset=false
 function render(scene,time,distance){
   renderer.info.reset()
   if(!hdr){renderer.render(scene,camera);return}
   uniforms.clock.value=time;uniforms.planeD.value=distance
   renderer.setRenderTarget(hdr);renderer.render(scene,camera)
   uniforms.shadowDepth.value=light.shadow.map.depthTexture
   renderer.setRenderTarget(low);renderer.render(air,ortho)
   renderer.setRenderTarget(null);renderer.render(output,ortho)
 }
 return {render,size}
}
