import * as T from 'three'
import {wind} from './base.js'
import {rng} from './crowd.js'

// Turbulent core, translucent outer filaments and a handful of embers.
// Keep the entire flame field in two draw calls.
export function flames(scene,fireplaces){
 const g=new T.PlaneGeometry(1,1)
 const material=new T.ShaderMaterial({
   uniforms:{clock:wind},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
     varying vec2 q;
     varying float seed;
     void main(){
       q=uv;
       vec3 c=instanceMatrix[3].xyz;
       seed=c.x*13.371+c.z*.736;
       float size=instanceMatrix[0].x;
       vec3 right=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));
       vec3 p=c+size*(1.12*position.x*right+vec3(0.,1.24*uv.y,0.));
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     varying vec2 q;
     varying float seed;
     uniform float clock;
     float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
     float noise(vec2 p){
       vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
       return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                  mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
     }
     void main(){
       float x=q.x-.5,y=q.y;
       float t=clock*2.93+seed;
       vec2 flow=vec2(x*5.3+seed,y*3.-t);
       float f=noise(flow)*.55+noise(flow*1.89)*.29+noise(flow*4.2)*.16;
       x+=y*(.105*sin(9.*y-t)+.175*(f-.5))+.05*y;
       float lengthwise=y*(1.03+.16*sin(3.2*t));
       float b=(1.-smoothstep(.02,.95,lengthwise));
       float d=abs(x)*3.95+lengthwise*1.21+(.52-f)*1.36;
       float a=(1.-smoothstep(.67,1.04,d))*smoothstep(0.,.086,y);
       vec3 fire=mix(vec3(1.48,.128,.006),vec3(4.72,1.29,.057),1.-smoothstep(.24,.76,d));
       fire+=vec3(2.6,2.11,.74)*(1.-smoothstep(.15,.48,d));
       gl_FragColor=vec4(fire,a*b);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
 const m=new T.InstancedMesh(g,material,fireplaces.length)
 const mat=new T.Matrix4(),points=[],rand=rng(7604)
 for(let i=0;i<fireplaces.length;i++){
   const [x,y,z,s]=fireplaces[i]
   m.setMatrixAt(i,mat.makeScale(s,s,s).setPosition(x,y+.078*s,z))
   for(let j=0;j<13;j++)points.push(x+rand()*.28-.14,y+.18,z+rand()*.23-.115)
 }
 m.frustumCulled=false;m.userData.lightOnly=true;m.renderOrder=6;scene.add(m)
 const sparks=new T.BufferGeometry()
 sparks.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const glow=new T.Points(sparks,new T.ShaderMaterial({
   uniforms:{clock:wind},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`
     varying float life;uniform float clock;
     void main(){
       float id=float(gl_VertexID);
       float age=fract(clock*(.65+.25*cos(id))+.618*id);
       vec3 c=position;
       c.y+=age*(.89+.54*sin(id*31.));
       c.x+=age*(.26+.24*cos(id*.2+clock*3.));
       vec4 v=modelViewMatrix*vec4(c,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=clamp(85./-v.z,1.,9.);
       life=4.*age*(1.-age);
     }`,
   fragmentShader:`
     varying float life;
     void main(){
       float edge=smoothstep(0.,.46,.5-length(gl_PointCoord-.5));
       gl_FragColor=vec4(1.5,.64,.081,life*edge);
     }`
 }))
 glow.frustumCulled=false;glow.renderOrder=7;scene.add(glow)
}
