import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
export const V=T.Vector3,C=T.Color
export const icon=name=>FILES['logos/'+name+'.svg']
export function makeCanvas(width,height=width){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
 return canvas.getContext('2d',{willReadFrequently:true})
}
export function texture(ctx,srgb=true){
 const tex=new T.CanvasTexture(ctx.canvas)
 if(srgb)tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4;return tex
}
export async function loadFiles(){
 const models={},tex={},icons={}
 const loader=new GLTFLoader(),tl=new T.TextureLoader()
 await Promise.all(Object.entries(FILES).map(async ([n,src])=>{
   const key=n.split('/').pop().split('.')[0]
   if(n.endsWith('glb')){
     const data=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0))
     models[key]=(await loader.parseAsync(data.buffer,'')).scene
   }else if(n.endsWith('webp')){
     const t=await tl.loadAsync(src);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
     if(key.endsWith('_c'))t.colorSpace=T.SRGBColorSpace
     tex[key]=t
   }else if(n.endsWith('svg')){
     const img=new Image()
     img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src.replace(/ (width|height)="[^"]*"/g,'').replace('<svg ','<svg width="1024" height="1024" '))
     await img.decode();icons[key]=img
   }
 }))
 return {models,tex,icons}
}
export function mesh(parent,geo,mat,x=0,y=0,z=0,shadow=true){
 const m=new T.Mesh(geo,mat);parent.add(m);m.position.set(x,y,z)
 m.castShadow=shadow;m.receiveShadow=true;return m
}
export function batch(parent,g,material,list,cast=false,receive=true){
 if(!list.length)return
 const temp=new T.Object3D(),m=new T.InstancedMesh(g,material,list.length)
 for(let i=0;i<list.length;i++){
   const [x,y,z,sx,sy=sx,sz=sx,yaw=0,rx=0,rz=0,c]=list[i]
   temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);temp.rotation.set(rx,yaw,rz,'YXZ')
   temp.updateMatrix();m.setMatrixAt(i,temp.matrix)
   if(c!==undefined)m.setColorAt(i,c instanceof C?c:new C(c))
 }
 m.castShadow=cast;m.receiveShadow=receive;parent.add(m);return m
}
export function flatShadow(){
 const c=makeCanvas(128),grad=c.createRadialGradient(64,64,0,64,64,64)
 for(const [p,a] of [[0,1],[.42,.65],[.68,.29],[1,0]])grad.addColorStop(p,'rgba(12,13,6,'+a+')')
 c.fillStyle=grad;c.fillRect(0,0,128,128)
 return texture(c)
}
export function geometry(data){
 const g=new T.BufferGeometry()
 for(const [n,a] of Object.entries(data))if(n==='index')g.setIndex(a)
 else g.setAttribute(n,new T.Float32BufferAttribute(a,n==='uv'?2:3))
 if(!data.normal)g.computeVertexNormals()
 return g
}
export const wind={value:0}
export function breeze(m,amount){
 m.onBeforeCompile=s=>{
   s.uniforms.tWind=wind
   s.vertexShader='uniform float tWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef USE_INSTANCING
     float seedWind=instanceMatrix[3].x+instanceMatrix[3].z;
   #else
     float seedWind=position.x+position.z;
   #endif
   transformed.x += ${amount.toFixed(4)} * sin(seedWind*1.7+tWind*1.65+position.x)*max(0.,position.y);
   `)
 }
 m.customProgramCacheKey=()=> 'breeze'+amount
 return m
}
