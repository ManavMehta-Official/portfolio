import assert from "node:assert/strict";
import {test} from "node:test";
import {Box3,PerspectiveCamera,Raycaster,Scene,Vector3} from "three";
import {island,boat,batchStatic} from "../scenery.js";
import {arrivalPose} from "../navigation.js";
test("the lighthouse island has an unoccupied motorboat on a dry-land cradle, separate from the player",()=>{
 const scene=new Scene(),lighthouse=island(scene,6),other=island(scene,0),player=boat(scene);
 const parked=lighthouse.object.getObjectByName("lighthouse-parked-motorboat");
 const spare=parked.getObjectByName("keeper-spare-runabout"),cradle=parked.getObjectByName("keeper-motorboat-cradle");
 assert.ok(spare.getObjectByName("fitted-stern-hardware"));
 assert.ok(!spare.getObjectByName("driver-torso-pivot"));
 assert.ok(player.getObjectByName("driver-torso-pivot"));
 assert.ok(!other.object.getObjectByName(parked.name));
 assert.notEqual(spare,player);
 batchStatic(scene);scene.updateMatrixWorld(true);
 const terrain=[];
 lighthouse.object.traverse(o=>{if(o.userData.facet?.startsWith("painted-island-"))terrain.push(o)});
 const ray=new Raycaster();
 const cradleBox=new Box3().setFromObject(cradle),hull=new Box3().setFromObject(spare);
 assert.ok(cradleBox.max.y>hull.min.y,"cradle reaches up to support the hull");
 for(const x of [-.56,0,.56])for(const z of [-1.10,0,1.15]){
  const p=parked.localToWorld(new Vector3(x,0,z));
  ray.set(new Vector3(p.x,10,p.z),new Vector3(0,-1,0));
  const ground=ray.intersectObjects(terrain)[0]?.point.y;
  assert.ok(ground>=.66&&ground<=.74,"dry parking pad sits on the upper ground");
 }
 for(const [width,height] of [[320,568],[390,844],[1200,780]]){
  const eye=new Vector3(),look=new Vector3(),camera=new PerspectiveCamera(55,width/height,.2,340);
  arrivalPose(lighthouse.center,lighthouse.dock,width<661,eye,look);
  camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld(true);
  const q=hull.getCenter(new Vector3()).project(camera);
  assert.ok(Math.abs(q.x)<.85&&Math.abs(q.y)<.8,"visible from the island arrival camera");
 }
});
