import {test} from "node:test";
import assert from "node:assert/strict";
import {DataTexture,PerspectiveCamera,Raycaster,Scene,Vector3} from "three";
import {batchStatic,island} from "../scenery.js";
import {arrivalPose,exhibitPose} from "../navigation.js";

test("Design Studio opens a distinct modern villa into six framed, textured exhibits",()=>{
 const scene=new Scene(),a=island(scene,3),cabinet=a.cabinet;
 const villa=a.object.getObjectByName("design-studio-villa");
 assert.ok(villa&&cabinet.walls.length===4);
 cabinet.prepare();batchStatic(scene);
 const tex=new DataTexture(new Uint8Array(4*4*4),4,4);
 assert.ok(cabinet.setArt(0,tex,2.42),"a shot may load before the gallery opens");
 const props=cabinet.furnish(6);assert.equal(props.length,6);
 props.forEach((p,i)=>{assert.equal(p.object.userData.exhibitIndex,i);assert.ok(cabinet.setArt(i,tex,i===1?.558:4/3));});
 cabinet.setOpen(1);scene.updateMatrixWorld(true);
 assert.equal(cabinet.roof.visible,false);
 for(const wall of cabinet.walls)assert.ok(Math.abs(Math.abs(wall.rotation[wall.userData.fold.axis])-Math.PI/2)<1e-8);
 props.forEach(({object,image},i)=>{
  assert.ok(object.visible&&image.visible&&image.material.map===tex);
  assert.ok(Math.abs(image.scale.x/image.scale.y-(i===1?.558:4/3))<1e-8);
  assert.equal(object.getObjectByName("studio-decorated-matte").visible,false);
 });
 for(const [w,h] of [[1200,800],[390,844],[320,568],[667,420]]){
  const phone=w<661,eye=new Vector3(),look=new Vector3(),cam=new PerspectiveCamera(55,w/h,.2,340),ray=new Raycaster();
  arrivalPose(a.center,a.dock,phone,eye,look);
  exhibitPose(eye,look,cabinet.focus.getWorldPosition(new Vector3()),1,phone);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  props.forEach(({object,anchor,image},i)=>{
   const aim=anchor.getWorldPosition(new Vector3()).project(cam);
   assert.ok(Math.abs(aim.x)<.95&&Math.abs(aim.y)<.92&&aim.z<1,`in-frame exhibit ${i} at width ${w}`);
   const pt=image.getWorldPosition(new Vector3());
   ray.set(cam.position,pt.sub(cam.position).normalize());
   const hits=ray.intersectObject(object,true);
   assert.ok(hits.some(x=>x.object===image),`image ${i} faces the real camera`);
   let picked=ray.intersectObjects(props.map(p=>p.object),true)[0]?.object;
   while(picked&&picked.userData.exhibitIndex===undefined)picked=picked.parent;
   assert.equal(picked?.userData.exhibitIndex,i,`the nearest pick is exhibit ${i} at width ${w}`);
  });
 }
 cabinet.setOpen(0);
 assert.equal(cabinet.roof.visible,true);assert.equal(props[0].object.parent.visible,false);
});
