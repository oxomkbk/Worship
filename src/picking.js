import * as T from 'three'

// Keep the exact surface test for clicks through scenery, but skip whole strips
// of terrain, trunks and foliage when their bounds miss the picking ray.
export function indexScenery(scene){
 const inverse=new T.Matrix4(),local=new T.Ray(),v=new T.Vector3()
 const objects=[]
 scene.traverse(mesh=>{
   if(!mesh.isMesh||mesh.userData.lightOnly)return
   objects.push(mesh)
   if(mesh.isSkinnedMesh||mesh.isInstancedMesh||Array.isArray(mesh.material))return
   const g=mesh.geometry, p=g.attributes.position,idx=g.index?.array
   const count=idx?idx.length:p.count
   if(count<1800)return
   const boxes=[],step=3*56
   for(let s=0;s<count;s+=step){
     const box=new T.Box3(),length=Math.min(step,count-s)
     for(let j=s;j<s+length;j++)box.expandByPoint(v.fromBufferAttribute(p,idx?idx[j]:j))
     boxes.push(box.expandByScalar(.13))
   }
   const raw=mesh.raycast
   mesh.raycast=function(ray,hits){
     local.copy(ray.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert())
     const {start,count:before}=g.drawRange
     try{
       for(let i=0;i<boxes.length;i++){
         if(!local.intersectBox(boxes[i],v))continue
         if(!boxes[i].containsPoint(local.origin)&&v.distanceTo(local.origin)>ray.far+.13)continue
         g.setDrawRange(step*i,step)
         raw.call(this,ray,hits)
       }
     }finally{g.setDrawRange(start,before)}
   }
 })
 const list=[]
 return ()=>{
   list.length=0
   for(const m of objects)if(m.visible&&m.parent.visible)list.push(m)
   return list
 }
}
