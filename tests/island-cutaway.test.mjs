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
  if(i===5||i===6||i===8)continue; // These custom exhibits have dedicated cutaway tests.
  if(a.cabinet.hinge)assert.ok(a.cabinet.hinge.children.some(c=>c.isMesh),"animated shell kept its own meshes");
  const count=i===0||i===3?6:i===9?1:i===7?2:projects[i][6].length,exhibits=a.cabinet.furnish(count);
  assert.equal(exhibits.length,count);
  a.cabinet.setOpen(0);assert.equal(exhibits[0].object.parent.visible,false);
  a.cabinet.setOpen(.5);if(a.cabinet.hinge)assert.ok(a.cabinet.hinge.rotation.x<-.4&&a.cabinet.hinge.rotation.x>-1.4);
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
  a.cabinet.setOpen(0);if(a.cabinet.hinge)assert.ok(a.cabinet.hinge.rotation.x===0);
  assert.equal(exhibits[0].object.parent.visible,false);
 }
 assert.ok(directlyVisible>=7,"at least one exposed prop per stop on average");
});

test("the in-world dolly brings all six Playroom objects closer without rotating the camera",()=>{
 const scene=new Scene(),a=island(scene,0);
 const objects=a.cabinet.furnish(6);a.cabinet.setOpen(1);scene.updateMatrixWorld(true);
 for(const [w,h] of [[1200,800],[390,844],[320,568],[667,420]]){
  const phone=w<661,cam=new PerspectiveCamera(55,w/h,.2,340),eye=new Vector3(),look=new Vector3();
  arrivalPose(a.center,a.dock,phone,eye,look);
  const old=eye.clone().sub(look);
  exhibitPose(eye,look,a.cabinet.focus.getWorldPosition(new Vector3()),1,phone);
  assert.ok(eye.clone().sub(look).length()<old.length()*.65);
  assert.ok(eye.clone().sub(look).normalize().distanceTo(old.normalize())<1e-9);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  const labels=objects.map(({anchor})=>{
   const u=anchor.getWorldPosition(new Vector3()).project(cam);
   assert.ok(Math.abs(u.x)<.88&&Math.abs(u.y)<.80&&u.z<1);
   return [(u.x+1)*w/2,(1-u.y)*h/2];
  });
  assert.equal(labels.length,6);
  const widths=w<=370||h<=480?[43,43,43,62,56,62]:[58,60,50,83,71,78];
  for(const [[x,y],i] of labels.map((p,i)=>[p,i])){
   assert.ok(x>=widths[i]/2&&x<=w-widths[i]/2,"badge stays inside the viewport");
   for(const [[ox,oy],j] of labels.slice(0,i).map((p,j)=>[p,j])){
    assert.ok(Math.abs(x-ox)>=(widths[i]+widths[j])/2+4||Math.abs(y-oy)>=29,`badges overlap at ${w}×${h}: ${[x,y]} and ${[ox,oy]}`);
   }
  }
 }
});

test("all four Playroom walls open outward, become level floors, and close again",()=>{
 const scene=new Scene(),{cabinet}=island(scene,0);
 cabinet.prepare();batchStatic(scene);
 assert.equal(cabinet.walls.length,4);assert.ok(cabinet.roof.children.some(c=>c.isMesh));
 const exhibits=cabinet.furnish(6);
 for(const [u,showRoof] of [[0,true],[.2,true],[.6,false],[1,false],[.6,false],[0,true]]){
  cabinet.setOpen(u);scene.updateMatrixWorld(true);
  assert.equal(cabinet.roof.visible,showRoof);
  for(const wall of cabinet.walls){
   const {axis,dir,start}=wall.userData.fold;
   assert.ok(wall.children.some(c=>c.isMesh),"animated wall kept its own geometry");
   const angle=wall.rotation[axis]*dir;
   if(u<=start)assert.equal(Math.abs(angle),0);
   else if(u===1)assert.ok(Math.abs(angle-Math.PI/2)<1e-9);
   else assert.ok(angle>0&&angle<Math.PI/2);
   if(u===1){
    const pivot=wall.getWorldPosition(new Vector3());
    const tip=wall.localToWorld(new Vector3(0,1,0));
    assert.ok(Math.abs(tip.y-pivot.y)<1e-9);
    assert.ok((tip.x-pivot.x)*Math.sign(wall.position.x)+(tip.z-pivot.z)*Math.sign(wall.position.z)>.99);
   }
  }
  if(u===1)for(const {object} of exhibits)assert.ok(object.visible);
 }
});
