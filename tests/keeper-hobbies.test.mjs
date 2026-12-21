import assert from "node:assert/strict";
import {test} from "node:test";
import {Box3,PerspectiveCamera,Scene,Vector3} from "three";
import {island,batchStatic} from "../scenery.js";
import {arrivalPose,exhibitPose} from "../navigation.js";

test("five recognisable hobby displays belong to the opened cottage, not the closed exterior",()=>{
 const scene=new Scene(),stop=island(scene,6),other=island(scene,5);
 const c=stop.cabinet;
 const props=c.furnish(4);c.prepare();batchStatic(scene);
 const living=stop.object.getObjectByName("keeper-living-room");
 const displays=["chess-table","tennis-racket","football","tech-desk","model-plane"].map(key=>{
  const name="keeper-"+key,group=living.getObjectByName(name);
  assert.ok(group,name);assert.ok(!other.object.getObjectByName(name));
  const bounds=new Box3().setFromObject(group);
  assert.ok(!bounds.isEmpty(),name);
  return group;
 });
 c.setOpen(0);assert.equal(living.visible,false);
 c.setOpen(1);assert.equal(living.visible,true);
 scene.updateMatrixWorld(true);
 for(const [w,h] of [[320,568],[390,844],[1200,780]]){
  const eye=new Vector3(),look=new Vector3(),phone=w<661;
  const camera=new PerspectiveCamera(55,w/h,.2,340);
  arrivalPose(stop.center,stop.dock,phone,eye,look);
  exhibitPose(eye,look,c.focus.getWorldPosition(new Vector3()),1,phone,true);
  camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld(true);
  for(const display of displays){
   const q=new Box3().setFromObject(display).getCenter(new Vector3()).project(camera);
   assert.ok(Math.abs(q.x)<.95&&Math.abs(q.y)<.89&&q.z<1,`${display.name} clipped at ${w}×${h}`);
  }
  assert.ok(props.every(p=>p.object.visible));
 }
});
