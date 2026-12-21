import assert from "node:assert/strict";
import {test} from "node:test";
import {Scene,PerspectiveCamera,Vector3,Raycaster} from "three";
import {island,batchStatic} from "../scenery.js";
import {arrivalPose,exhibitPose} from "../navigation.js";

test("Case Studies lab opens and the UPI paper is directly selectable at desktop and phone sizes",()=>{
 const scene=new Scene(),a=island(scene,4),c=a.cabinet,[paper]=c.furnish(2);
 assert.equal(c.furnish(2).length,1);
 assert.equal(c.hinge.name,"case-lab-hatch");
 c.prepare();batchStatic(scene);
 assert(c.hinge.children.some(o=>o.isMesh));
 for(const u of [0,.26,.5,.8,1,0]){
  c.setOpen(u);
  assert.equal(paper.object.parent.visible,u>.14);
  assert.ok(Math.abs(c.hinge.rotation.x+1.37*u*u*(3-2*u))<1e-12);
 }
 c.setOpen(1);scene.updateMatrixWorld(true);
 const ray=new Raycaster();
 for(const [w,h] of [[1200,800],[390,844],[320,568],[667,420]]){
  const phone=w<661,cam=new PerspectiveCamera(55,w/h,.2,340),eye=new Vector3(),look=new Vector3();
  arrivalPose(a.center,a.dock,phone,eye,look);
  exhibitPose(eye,look,c.focus.getWorldPosition(new Vector3()),1,phone);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  const q=paper.anchor.getWorldPosition(new Vector3()).project(cam);
  assert.ok(Math.abs(q.x)<.88&&Math.abs(q.y)<.8&&q.z<1);
  const target=paper.object.localToWorld(new Vector3(0,.940,.206));
  ray.set(eye,target.sub(eye).normalize());
  const hit=ray.intersectObject(a.object,true).find(h=>h.object.isMesh&&h.object.visible);
  let directlySelectable=false;
  for(let o=hit?.object;o;o=o.parent)if(o===paper.object)directlySelectable=true;
  assert.ok(directlySelectable,`paper occluded at ${w}×${h}`);
 }
});
test("the lab has a white shell and both instruments are visible on approach",()=>{
 const scene=new Scene(),a=island(scene,4);
 assert.equal(a.object.getObjectByName("case-lab-barrel-vault").material.color.getHex(),0xfffbf4);
 scene.updateMatrixWorld(true);
 for(const [w,h] of [[1200,800],[390,844],[320,568]]){
  const cam=new PerspectiveCamera(55,w/h,.2,340),eye=new Vector3(),look=new Vector3();
  arrivalPose(a.center,a.dock,w<661,eye,look);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld(true);
  for(const [name,height] of [["case-lab-telescope",1.44],["case-lab-radar",1.67]]){
   let item;
   a.object.traverse(o=>{if(o.userData.facet===name)item=o;});
   assert.ok(item);
   const target=item.localToWorld(new Vector3(0,height,0));
   const projected=target.clone().project(cam);
   assert.ok(Math.abs(projected.x)<1&&Math.abs(projected.y)<1,`${name} out of frame at ${w}`);
   const ray=new Raycaster(eye,target.sub(eye).normalize());
   const first=ray.intersectObject(a.object,true).find(hit=>hit.object.isMesh);
   let inInstrument=false;
   for(let p=first?.object;p;p=p.parent)if(p===item)inInstrument=true;
   assert.ok(inInstrument,`${name} occluded at ${w}`);
  }
 }
});
