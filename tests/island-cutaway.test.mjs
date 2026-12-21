import {test} from "node:test";
import assert from "node:assert/strict";
import {Scene,PerspectiveCamera,Vector3,Raycaster} from "three";
import {island,batchStatic} from "../scenery.js";
import {arrivalPose,exhibitPose} from "../navigation.js";
import {projects} from "../projects.js";

test("island cutaways hinge in world space, keep the same frame, and expose clickable 3D exhibits",()=>{
 const scene=new Scene();
 const all=projects.map((p,i)=>island(scene,i));
 for (const a of all)a.cabinet.prepare();
 batchStatic(scene);
 let directlyVisible=0;
 for(const [i,a] of all.entries()){
  assert.ok(a.cabinet.hinge.children.some(c=>c.isMesh),"animated shell kept its own meshes");
  const count=i===0?3:projects[i][6].length,exhibits=a.cabinet.furnish(count);
  assert.equal(exhibits.length,count);
  a.cabinet.setOpen(0);assert.equal(exhibits[0].object.parent.visible,false);
  a.cabinet.setOpen(.5);assert.ok(a.cabinet.hinge.rotation.x<-.4&&a.cabinet.hinge.rotation.x>-1.4);
  a.cabinet.setOpen(1);assert.equal(exhibits[0].object.parent.visible,true);
  scene.updateMatrixWorld(true);
  const cam=new PerspectiveCamera(55,390/844,.2,340),look=new Vector3();
  arrivalPose(a.center,a.dock,true,cam.position,look);cam.lookAt(look);cam.updateMatrixWorld();
  const ray=new Raycaster();
  exhibits.forEach(({object,anchor},j)=>{
   assert.equal(object.userData.exhibitIndex,j);
   const q=anchor.getWorldPosition(new Vector3()).project(cam);
   assert.ok(Math.abs(q.x)<.88&&Math.abs(q.y)<.85&&q.z<1);
   const target=object.localToWorld(new Vector3(0,.31,0));
   ray.set(cam.position,target.sub(cam.position).normalize());
   assert.ok(ray.intersectObject(object,true).length);
   const hit=ray.intersectObject(a.object,true)[0];
   for(let o=hit?.object;o;o=o.parent)if(o===object){directlyVisible++;break;}
  });
  a.cabinet.setOpen(0);assert.ok(a.cabinet.hinge.rotation.x===0);
  assert.equal(exhibits[0].object.parent.visible,false);
 }
 assert.ok(directlyVisible>=7,"at least one exposed prop per stop on average");
});

test("the in-world dolly brings all three Playroom objects closer without rotating the camera",()=>{
 const scene=new Scene(),a=island(scene,0);
 const objects=a.cabinet.furnish(3);a.cabinet.setOpen(1);scene.updateMatrixWorld(true);
 for(const [w,h] of [[1200,800],[390,820]]){
  const phone=w<h,cam=new PerspectiveCamera(55,w/h,.2,340),eye=new Vector3(),look=new Vector3();
  arrivalPose(a.center,a.dock,phone,eye,look);
  const old=eye.clone().sub(look);
  exhibitPose(eye,look,a.cabinet.focus.getWorldPosition(new Vector3()),1,phone);
  assert.ok(eye.clone().sub(look).length()<old.length()*.65);
  assert.ok(eye.clone().sub(look).normalize().distanceTo(old.normalize())<1e-9);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  const x=objects.map(({anchor})=>{
   const u=anchor.getWorldPosition(new Vector3()).project(cam);
   assert.ok(Math.abs(u.x)<.88&&Math.abs(u.y)<.80&&u.z<1);
   return u.x;
  });
  assert.ok(x.every((v,i)=>!i||(v-x[i-1])*w/2>39));
 }
});
