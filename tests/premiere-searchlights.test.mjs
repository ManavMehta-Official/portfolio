import {test} from "node:test";
import assert from "node:assert/strict";
import {Scene,Vector3} from "three";
import {island,playroomSearchlights} from "../scenery.js";

test("Playroom has three broad, slowly sweeping white night beams",()=>{
 const a=island(new Scene(),0),{rig,update}=playroomSearchlights(a);
 const jets=[0,1,2].map(i=>rig.getObjectByName("premiere-white-beam-"+i));
 assert.equal(rig.parent,a.object);
 update(0,1);
 const up=new Vector3(0,1,0);
 const dirs=jets.map(beam=>up.clone().applyQuaternion(beam.parent.quaternion));
 for(const beam of jets){
  assert.ok(beam.visible);
  assert.ok(beam.geometry.parameters.radiusTop>=4.3);
  assert.match(beam.material.fragmentShader,/\.94,\.97,1\./);
 }
 update(2,1);
 jets.forEach((beam,i)=>{
  const angle=dirs[i].angleTo(up.clone().applyQuaternion(beam.parent.quaternion));
  assert.ok(angle>.015&&angle<.58);
 });
 update(2,1,true);
 jets.forEach((beam,i)=>assert.ok(dirs[i].angleTo(up.clone().applyQuaternion(beam.parent.quaternion))<.00001));
 update(2,0);assert.ok(jets.every(b=>!b.visible));
 update(2,1,false,false);assert.ok(jets.every(b=>!b.visible));
});
