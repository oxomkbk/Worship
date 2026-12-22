import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {icon,loadFiles,V} from './base.js'
import {sites,Crowd,clamp} from './crowd.js'
import {makePeople} from './people.js'
import {indexScenery} from './picking.js'
import {enrich} from './grove.js'
import {springs} from './water.js'
import {forest} from './forest.js'
import {shrines} from './stone.js'
import {createEffects,lighting} from './effects.js'
import {makeLightPass} from './light.js'
import {soundscape} from './sound.js'

const $=s=>document.querySelector(s),canvas=$('#world')
const test=new URLSearchParams(location.search).has('test')
const buttons=[...document.querySelectorAll('[data-target]')]
let crowd,queued=null,audio,music=false,hover=null,prev=''
function select(id){
 if(!crowd)queued=id
 else if(crowd.select(id)&&music)audio.chime(id)
 else if(crowd.target!==id)return
 if(crowd)hud()
 buttons.forEach((el,i)=>el.setAttribute('aria-pressed',id===i))
}
buttons.forEach((el,id)=>{
 el.insertAdjacentHTML('afterbegin',icon(sites[id].icon))
 el.setAttribute('aria-pressed','false');el.onclick=()=>select(id)
})
function label(el,text){el.title=text;el.setAttribute('aria-label',text)}
$('#sound').onclick=()=>{
 audio??=soundscape()
 music=!music;audio.toggle(music)
 $('#sound').setAttribute('aria-pressed',music);label($('#sound'),music?'关闭环境音':'开启环境音')
}
if(!document.fullscreenEnabled)$('#full').hidden=true
$('#full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
document.onfullscreenchange=()=>label($('#full'),document.fullscreenElement?'退出全屏':'全屏')
function hud(){
 const {target,bowed,arrived,rising}=crowd.status()
 if(target===null)return
 const state=bowed===50?'跪拜中':rising?'正在起身':arrived===50?'正在下跪':'正在集合'
 const count=arrived===50?bowed:arrived, name=sites[target].name
 const key=state+count+name
 if(prev===key)return
 prev=key;$('#state').textContent=state;$('#count').textContent=count+' / 50'
 $('#instruction span').textContent='当前目标 · '+name
}
async function run(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.14,155)
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const light=lighting(scene),lightingPass=makeLightPass(renderer,camera,light)
 const control=new OrbitControls(camera,canvas)
 control.enableDamping=true;control.dampingFactor=.112;control.zoomToCursor=true
 control.minPolarAngle=.41;control.maxPolarAngle=1.374
 control.minDistance=4;control.maxDistance=68;control.maxTargetRadius=22
 control.minAzimuthAngle=-1.22;control.maxAzimuthAngle=1.22
 control.rotateSpeed=.59;control.panSpeed=.84
 control.screenSpacePanning=true
 const target=new V(0,3.4,0),home=new V(0,Math.sin(.502),Math.cos(.502)).multiplyScalar(44).add(target)
 function reset(){
   control.enableDamping=false;control.update()
   camera.position.copy(home);control.target.copy(target);control.cursor.copy(target)
   control.update();control.enableDamping=true
 }
 $('#reset').onclick=reset
 let quality=innerWidth<780?1:2
 function resize(){
   const ratio=innerWidth/innerHeight
   camera.aspect=ratio
   camera.fov=2*Math.atan(Math.max(.35,.477/ratio))*180/Math.PI
   camera.updateProjectionMatrix()
   const maxPixels=[900000,1950000,4150000][quality]
   renderer.setPixelRatio(Math.min([1,1.5,2][quality],Math.max(quality===2?1.35:1,devicePixelRatio),Math.sqrt(maxPixels/innerWidth/innerHeight)))
   renderer.setSize(innerWidth,innerHeight,false)
   lightingPass.size(canvas.width,canvas.height,quality)
 }
 function menu(on){$('#panel').hidden=!on;$('#quality').setAttribute('aria-expanded',on)}
 function changeQuality(q){
   quality=q;menu(false);resize()
   scene.traverse(o=>{
     if(!o.userData.density)return
     const [near,total]=o.userData.density
     o.count=near+Math.round((total-near)*[.08,.52,1][q])
   })
   for(const b of document.querySelectorAll('[data-q]'))b.setAttribute('aria-pressed',Number(b.dataset.q)===q)
   const res=[1024,1792,3072][q]
   if(light.shadow.mapSize.x!==res){
     light.shadow.mapSize.set(res,res)
     light.shadow.map?.dispose();light.shadow.map=null
     light.shadow.needsUpdate=true
   }
 }
 $('#quality').onclick=()=>menu($('#panel').hidden)
 for(const b of document.querySelectorAll('[data-q]'))b.onclick=()=>changeQuality(+b.dataset.q)
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#quality,#panel'))menu(false)})
 window.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
 window.addEventListener('resize',resize)
 changeQuality(quality);reset()
 const assets=await loadFiles(),sim=new Crowd(Math.random,test?[5,5,5]:undefined)
 const effects=createEffects(scene,sim),stone=shrines(scene,assets,effects)
 const cull=forest(scene,assets,effects);springs(scene,assets.tex,effects)
 const leaves=enrich(scene,assets.tex);effects.finish()
 const people=await makePeople(scene,assets.models,sim)
 changeQuality(quality)
 people.update(0);effects.update(0);control.update()
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 // An envelope containing all poses rejects distant characters before skinning.
 for(const m of people.people)m.boundingSphere=new T.Sphere(new V(0,.85,0),1.34)
 const pickables=indexScenery(scene),front=stone.stones.slice(0,3).map(a=>a.g)
 function hit(x,y){
   pointer.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(pointer,camera)
   const first=ray.intersectObjects(front,true)[0]
   if(!first)return null
   ray.far=first.distance+.001
   const nearest=ray.intersectObjects(pickables(),false)[0]?.object
   ray.far=Infinity
   const id=nearest?.parent?.userData.site
   return id<3?id:null
 }
 let press=null,lastCheck=-1
 const pointers=new Set()
 canvas.addEventListener('pointerdown',e=>{
   pointers.add(e.pointerId);hover=null
   press=pointers.size===1&&e.button===0&&!e.ctrlKey&&!e.shiftKey?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
 })
 canvas.addEventListener('pointermove',e=>{
   if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>6)press=null
   if(!pointers.size&&e.pointerType==='mouse'&&performance.now()-lastCheck>75){
     hover=hit(e.clientX,e.clientY);lastCheck=performance.now()
     canvas.style.cursor=hover!==null?'pointer':'grab'
   }
 })
 canvas.addEventListener('pointerleave',()=>{hover=null;canvas.style.cursor='grab'})
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);press=null})
 canvas.addEventListener('pointerup',e=>{
   pointers.delete(e.pointerId)
   if(press&&press.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)<=6){
     const id=hit(e.clientX,e.clientY)
     if(id!==null)select(id)
   }
   press=null
 })
 await renderer.compileAsync(scene,camera)
 crowd=sim
 if(queued!==null)select(queued)
 let time=0,then=performance.now(),samples=[],frameId=0
 function tick(now){
   let dt=Math.max(0,Math.min((now-then)*.001,.12));then=now;time+=dt
   if(test){samples.push(now);if(samples.length>120)samples.shift()}
   while(dt>1e-8){const step=Math.min(dt,1/60);sim.update(step);dt-=step}
   control.update()
   const dist=camera.position.distanceTo(control.target)
   scene.fog.near=Math.max(10,dist-.5);scene.fog.far=scene.fog.near+34
   camera.position.y=Math.max(1.15,camera.position.y)
   cull(camera);effects.update(time);leaves();stone.update(time,sim.target,hover);people.update(time)
   if(frameId++%3===0)hud()
   lightingPass.render(scene,time,dist)
   requestAnimationFrame(tick)
 }
 tick(then);$('#loading').classList.add('done')
 if(test)window.lab={sim,people,stone,camera,control,renderer,scene,hit,select,reset,samples,
   project(x,y,z){const v=new V(x,y,z).project(camera);return [(v.x*.5+.5)*innerWidth,(.5-v.y*.5)*innerHeight]},
   frame(){return {fps:Math.round(1000*(samples.length-1)/(samples.at(-1)-samples[0])),...renderer.info.render,...sim.status()}}}
}
run().catch(e=>{
 console.error(e);$('#loading span').textContent='进入森林失败，请使用支持 WebGL 2 的浏览器。'+e.message
})
