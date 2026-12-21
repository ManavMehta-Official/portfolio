import {test} from "node:test";
import assert from "node:assert/strict";
import {Raycaster,Scene,Vector3} from "three";
import {island} from "../scenery.js";

test("Playroom has one connected roof across both wings and still folds open",()=>{
 const scene=new Scene(),{cabinet,object}=island(scene,0);
 const roof=object.getObjectByName("playroom-continuous-roof");
 assert.ok(roof?.isMesh&&roof.parent.parent===cabinet.roof);
 const rear=object.getObjectByName("playroom-rear-court");
 assert.ok(rear?.children.length>30);
 scene.updateMatrixWorld(true);
 const ray=new Raycaster();
 for(const x of [-3.08,-2.3,-1.55,-1,0,1,1.55,2.3,3.08]){
  for(const z of [.08,.65,1.7,2.8,3.22]){
   const eye=roof.localToWorld(new Vector3(x,8,z));
   ray.set(eye,new Vector3(0,-1,0));
   assert.ok(ray.intersectObject(roof).length,`roof break at ${x},${z}`);
  }
 }
 cabinet.prepare();
 const props=cabinet.furnish(6);
 cabinet.setOpen(1);
 assert.equal(cabinet.roof.visible,false);
 assert.equal(cabinet.walls.length,4);
 assert.ok(props.every(({object})=>object.visible));
 cabinet.setOpen(0);
 assert.equal(cabinet.roof.visible,true);
});
