// Retargeted rotation samples, no root motion. Only the two used clips are shipped.
import * as T from 'three';
import fs from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
globalThis.self = globalThis;
function parse(f) {
 const b=fs.readFileSync(f),start=b.readUInt32LE(12)+20, g=JSON.parse(b.subarray(20,start));
 delete g.images; delete g.textures; delete g.materials;
 for(const m of g.meshes||[]) for(const p of m.primitives)delete p.material;
 g.buffers[0].uri='data:application/octet-stream;base64,'+b.subarray(start+8).toString('base64');
 globalThis.ProgressEvent=class{};
 return new GLTFLoader().parseAsync(g,'');
}
const body=(await parse('assets/models/Male_Base.glb')).scene;
const {scene,animations}=await parse('tools/UAL1.glb');
const vec=new T.Vector3();
const names=[];
body.updateMatrixWorld(true);
body.traverse(m=>{
 if(m.isBone && !/leaf|index|pinky|middle|ring|thumb/.test(m.name)){
   names.push(m.name);
   console.log(m.name,m.getWorldPosition(vec).toArray().map(x=>x.toFixed(3)).join(' '),m.getWorldQuaternion(new T.Quaternion).toArray().map(x=>x.toFixed(2)).join(' '));
 }
 if(m.isSkinnedMesh) console.log(m.name,new T.Box3().setFromObject(m,true));
});
let data={names};
for(const [name,n] of [['Idle_Loop',48],['Jog_Fwd_Loop',24],['Sprint_Loop',24]]){
 const clip=T.AnimationClip.findByName(animations,name),mix=new T.AnimationMixer(scene);
 mix.clipAction(clip).play();const frames=[];
 console.log(clip.name,clip.duration);
 for(let i=0;i<n;i++){
   mix.setTime(clip.duration*i/n);scene.updateMatrixWorld(true);
   let p=scene.getObjectByName('pelvis').position;
   const frame=[p.x,p.y,p.z+0.0323];
   for(const k of names)frame.push(...scene.getObjectByName(k).quaternion.toArray());
   frames.push(frame.map(f=>+f.toFixed(5)));
   if(i%6===0)console.log(i,frame.slice(0,3),['foot_l','foot_r','hand_r','Head'].map(k=>scene.getObjectByName(k).getWorldPosition(vec).toArray().map(x=>x.toFixed(2)).join(' ')));
 }
 data[name]={duration:clip.duration,frames};mix.stopAllAction();
}
delete data.Jog_Fwd_Loop;
fs.writeFileSync('src/poses.json',JSON.stringify(data));
