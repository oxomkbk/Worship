import * as T from 'three'
import {mesh,geometry,makeCanvas,texture,V,C,batch,wind} from './base.js'
import {rng,TAU} from './crowd.js'

// The two springs follow different splines. V is elapsed fall time so the
// texture stretches from the slow upper lip into the faster lower sheet.
const vertex=`
varying vec2 coords;
varying vec3 at;
void main(){
  coords=uv;
  vec4 p=modelMatrix*vec4(position,1.);
  at=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const frag=`
uniform float clock;
uniform sampler2D noiseMap;
varying vec2 coords;
varying vec3 at;
float surface(vec2 p){
  return texture2D(noiseMap,p).r;
}
void main(){
  vec2 a=coords;
  float phase=at.x>0.?1.27:4.67;
  float x=a.x+.014*sin(a.y*17.+clock*2.2+phase)+.006*sin(a.y*56.+clock*3.);
  float t=a.y-clock*.80;
  float streak=surface(vec2(x*.46+phase,t*.043))*.64+surface(vec2(x*1.1+phase,t*.16))*.36;
  float body=surface(vec2(x*.081,t*.122+phase));
  float edge=smoothstep(.03,.23,min(x,1.-x)+streak*.142-.07);
  float mist=smoothstep(.78,1.,a.y);
  float foam=smoothstep(.52,.97,body*.33+streak*.86+mist*.15);
  float thin=smoothstep(.16,.5,streak+.13*body)*edge;
  vec3 river=mix(vec3(.014,.083,.099),vec3(.094,.26,.275),streak);
  river=mix(river,vec3(.38,.68,.68),foam*.84+mist*.23);
  river+=vec3(.095,.115,.08)*(1.-smoothstep(.03,.13,abs(a.y-.22)));
  gl_FragColor=vec4(river,min(1.,thin*(.82+mist*.18)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const poolFrag=`
uniform float clock;
uniform sampler2D noiseMap;
varying vec2 coords;
varying vec3 at;
void main(){
 vec2 p=at.xz;
 float noise=texture2D(noiseMap,p*.053).x;
 vec2 c=coords-.5;
 float r=length(c);
 float opacity=1.-smoothstep(.41,.494,r+noise*.035);
 vec2 off=vec2(abs(p.x)-8.66,p.y+3.37);
 float d=length(off);
 float rip=texture2D(noiseMap,p*vec2(.023,.064)+clock*.004).r;
 float ripple=sin(d*22.-clock*5.3+noise*4.)*exp(-d*1.3);
 float shine=smoothstep(.67,.98,rip+.19*ripple);
 vec3 sky=vec3(.064,.193,.198);
 vec3 water=mix(vec3(.01,.058,.052),sky,.17+.51*rip+.19*noise);
 water+=vec3(.54,.76,.72)*(.29*shine+max(0.,ripple)*.28);
 water+=vec3(.26,.44,.44)*(1.-smoothstep(.06,.95,d+noise*.37-.24));
 gl_FragColor=vec4(water,opacity*.95);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function springs(scene,tex,effects){
 const rand=rng(4714),r=(a,b)=>a+rand()*(b-a)
 const c=makeCanvas(256),im=c.createImageData(256,256)
 for(let i=0;i<im.data.length;i+=4){const n=rand()*255;im.data.set([n,n,n,255],i)}
 c.putImageData(im,0,0)
 const noise=texture(c,false);noise.wrapS=noise.wrapT=T.RepeatWrapping
 const uniforms={clock:wind,noiseMap:{value:noise}}
 const material=fragmentShader=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
 const fall=material(frag),pool=material(poolFrag),rocks=[],moss=[]
 for(const s of [-1,1]){
   const X=s*8.66
   const path=new T.CatmullRomCurve3([
     new V(X,4.837,-8.83),new V(X+s*.07,4.85,-7.69),new V(X,4.63,-6.86),
     new V(X+s*.09,4.11,-5.94),new V(X+s*.04,3.32,-5.13),
     new V(X-s*.08,2.24,-4.46),new V(X-s*.11,1.93,-4.06),new V(X,.05,-3.32)])
   const surface={position:[],uv:[],index:[]}
   for(let k=0;k<=52;k++){
     const u=k/52,p=path.getPoint(u),width=(s>0?.74:.89)+.064*Math.sin(u*12)+Math.pow(u,4)*.26
     for(let j=0;j<=24;j++){
       const h=j/12-1,i=surface.position.length/3
       surface.position.push(p.x+width*h,p.y+.026*Math.sin(12*h+5*u),p.z-.18*h*h+.022*Math.sin(8*h+2*u))
       surface.uv.push(j/24,Math.sqrt(.11+u)*1.374-.456)
       if(k&&j)surface.index.push(i-26,i-25,i,i-26,i,i-1)
     }
     if(k%5===0){
       for(const dir of [-1,1]){
         const x=p.x+dir*(width+r(.22,.72)),sz=r(.27,.82)
         rocks.push([x,p.y-.12,p.z-.27,sz,.6+rand()*.22,sz*1.35,r(-.7,.7),0,r(-.44,.44),new C(0x677572)])
         moss.push([x,p.y+.21,p.z-.2,sz*.85,.21,sz*.9,rand(),0,0,new C(0x547632)])
       }
     }
   }
   const stream=mesh(scene,geometry(surface),fall,0,0,0,false)
   stream.userData.lightOnly=true;stream.renderOrder=3
   const plane=mesh(scene,new T.PlaneGeometry(5.28,3.22),pool,X,.064,-2.94,false)
   plane.rotation.x=-Math.PI/2;plane.userData.lightOnly=true;plane.renderOrder=2
   for(let i=0;i<32;i++){
     const a=TAU*i/32,dist=r(.91,1.07)
     const x=X+Math.cos(a)*dist*2.46,z=-2.94+Math.sin(a)*dist*1.37,w=r(.19,.47)
     rocks.push([x,.027,z,w,w*.65,w*1.26,rdAngle(),0,0,new C(0x708584)])
     if(z>-3.43)effects.shade(x,.025,z,1.6*w,1.7*w)
   }
 }
 function rdAngle(){return rand()*TAU}
 batch(scene,new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({map:tex.cliff_c,normalMap:tex.cliff_n,roughness:.45}),rocks,true)
 batch(scene,new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({map:tex.grass_c}),moss)
 const spray=new T.BufferGeometry(),p=[]
 for(let i=0;i<420;i++)p.push((i%2?1:-1)*8.66+r(-.62,.62),rand(),rdAngle())
 spray.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const water=new T.Points(spray,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
    uniform float clock;
    varying float alpha;
    void main(){
      float age=fract(clock*(.68+position.y*.42)+position.z);
      float h=age*(1.-age);
      vec3 mist=vec3(position.x+age*.57*sin(position.z*7.),.13+h*(1.63+position.y),-3.35+age*.84*cos(position.z*3.));
      vec4 p=modelViewMatrix*vec4(mist,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp((77.+280.*position.y)/-p.z,1.,42.);
      alpha=h*.74;
    }`,
  fragmentShader:`
    varying float alpha;
    void main(){
      float s=max(0.,1.-2.*length(gl_PointCoord-.5));
      gl_FragColor=vec4(.49,.76,.79,alpha*s*s);
    }`}))
 water.frustumCulled=false;water.renderOrder=4;scene.add(water)
}
