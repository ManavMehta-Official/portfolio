import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {harborWildlife,harborGardenCenter,points} from '../scenery.js';
test('harbor wildlife animates in open water and stays out of the chart',()=>{
 const scene=new Scene(),wildlife=harborWildlife(scene,()=>0);
 const {object,update}=wildlife;
 assert.equal(object.children.length,9);
 const mallard=object.getObjectByName("mallard-1");
 assert.ok(object.children.every(duck=>duck.scale.x<=.51));
 update(0,true);
 const start=mallard.position.clone();
 for(let t=1;t<38;t++){
  update(t,true);
  const ducks=object.children;
  for(let i=0;i<ducks.length;i++){
   assert.ok(points.every(([x,z])=>Math.hypot(ducks[i].position.x-x,ducks[i].position.z-z)>7.8));
   assert.ok(Math.hypot(ducks[i].position.x-harborGardenCenter[0],ducks[i].position.z-harborGardenCenter[1])>4.3);
   for(let j=i+1;j<ducks.length;j++)assert.ok(ducks[i].position.distanceTo(ducks[j].position)>1.35);
  }
 }
 assert.notDeepEqual(mallard.position.toArray(),start.toArray());
 update(17,true,false);assert.deepEqual(mallard.position.toArray(),start.toArray());
 update(0,false);assert.equal(object.visible,false);
});
