import {test} from "node:test";
import assert from "node:assert/strict";
import {Vector3} from "three";
import {islandCollision,points} from "../scenery.js";
import {hullClearance,moveHull,planTourLeg,sidewaysMooring} from "../navigation.js";

const shores=points.map((_,i)=>islandCollision(i));
test("boost cannot cross the rendered rocks of any island, from any side",()=>{
 for(const [i,[x,z]] of points.entries())for(let j=0;j<32;j++){
  const angle=j*Math.PI/16,h=angle+Math.PI,shore=[shores[i]];
  const pos=new Vector3(x+Math.sin(angle)*12,0,z+Math.cos(angle)*12);
  assert.ok(hullClearance(pos.x,pos.z,h,shore)>0);
  assert.ok(moveHull(pos,h,h,22,shore).blocked);
  assert.ok(hullClearance(pos.x,pos.z,h,shore)>=0);
  assert.ok(Math.hypot(pos.x-x,pos.z-z)>5);
  assert.equal(moveHull(pos,h,h,-.8,shore).blocked,false);
 }
});
test("all docks are reachable with the shoreline-aware guided router",()=>{
 const docks=points.map(([x,z])=>new Vector3(x,0,z+8.3));
 for(const [i,dock] of docks.entries()){
  const start=i===0?{position:new Vector3(11,0,47),heading:-2.73}:sidewaysMooring(docks[i-1],1);
  const route=planTourLeg(start.position,dock,shores,start.heading);
  assert.ok(route?.samples.length,`guided leg ${i}`);
  for(let j=1;j<route.samples.length;j++){
   const {pos}=route.samples[j],last=route.samples[j-1].pos;
   const h=Math.atan2(pos.x-last.x,pos.z-last.z);
   assert.ok(hullClearance(pos.x,pos.z,h,shores)>0,`leg ${i}, sample ${j}`);
  }
 }
});
