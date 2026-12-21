import {test} from "node:test";
import assert from "node:assert/strict";
import {Scene,Box3,Vector3} from "three";
import {island,lighthouseLamp,lighthouseAngle,batchStatic} from "../scenery.js";

test("the wide, soft yellow beam belongs to the lighthouse and still rotates",()=>{
 const scene=new Scene(),casino=island(scene,0),home=island(scene,6),lamp=lighthouseLamp(home);
 const shaft=lamp.userData.shaft;
 assert.equal(lamp.parent,home.object);
 assert.equal(shaft.name,"lighthouse-golden-beam");
 assert.ok(shaft.geometry.parameters.radiusTop>=5);
 assert.match(shaft.material.fragmentShader,/1\.,\.80,\.34/);
 assert.match(shaft.material.fragmentShader,/soft\*falloff/);
 assert.equal(casino.object.getObjectByName("lighthouse-golden-beam"),undefined);
 const casinoCones=[];casino.object.traverse(o=>{if(o.isMesh&&o.geometry.parameters?.height>=25)casinoCones.push(o);});
 assert.equal(casinoCones.length,0);
 assert.ok(Math.abs(lighthouseAngle(0)-lighthouseAngle(24))<1e-9);
 assert.notEqual(lighthouseAngle(3),lighthouseAngle(0));
});
test("Playroom has a gilt marquee, red carpet and decorations, with a gentle reduced-motion-safe bulb cycle",()=>{
 const scene=new Scene(),a=island(scene,0),other=island(scene,1),c=a.cabinet;
 const root=a.object.getObjectByName("playroom-casino-grounds");
 for(const name of ["playroom-red-carpet","playroom-dice-sculpture","playroom-chip-sculpture","playroom-deco-garden-lights"]){
  assert.ok(root.getObjectByName(name));
  assert.equal(other.object.getObjectByName(name),undefined);
 }
 const extent=new Box3().setFromObject(root),size=new Vector3();
 assert.ok(extent.getSize(size).x>9);
 assert.ok(extent.max.y<3&&extent.min.y>=.71);
 const strand=a.object.getObjectByName("playroom-deco-bulb-strand");
 assert.ok(strand?.children.length>15);
 const bulb=strand.children[0];
 a.casinoLighting.update(0,1);
 const initial=bulb.material.color.clone();
 a.casinoLighting.update(2,1);
 assert.equal(initial.equals(bulb.material.color),false);
 a.casinoLighting.update(0,1,true);const steady=bulb.material.color.clone();
 a.casinoLighting.update(2,1,true);
 assert.ok(steady.equals(bulb.material.color));
 c.prepare();batchStatic(scene);c.furnish(6);c.setOpen(1);
 assert.ok(root.visible);assert.ok((new Box3().setFromObject(root)).min.y>=.71);
});
