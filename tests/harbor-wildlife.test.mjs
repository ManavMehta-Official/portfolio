import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {harborWildlife,points} from '../scenery.js';
test('harbor wildlife animates in open water and stays out of the chart',()=>{
 const scene=new Scene(),wildlife=harborWildlife(scene,()=>0);
 const {object,update}=wildlife;
 assert.equal(object.children.length,4);
 const whale=object.getObjectByName("harbor-whale"),mallard=object.getObjectByName("mallard-1");
 update(0,true);
 const start=mallard.position.clone();
 for(let t=1;t<38;t++){
  update(t,true);
  for(const animal of object.children)assert.ok(points.every(([x,z])=>Math.hypot(animal.position.x-x,animal.position.z-z)>7.8));
 }
 assert.notDeepEqual(mallard.position.toArray(),start.toArray());
 update(15,true);const dive=whale.position.y;
 update(3,true);assert.ok(whale.position.y>dive+.9);
 update(17,true,false);assert.deepEqual(mallard.position.toArray(),start.toArray());
 update(0,false);assert.equal(object.visible,false);
});
