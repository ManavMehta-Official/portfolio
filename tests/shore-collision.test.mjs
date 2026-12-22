import {test} from "node:test";
import assert from "node:assert/strict";
import {Vector3} from "three";
import {islandCollision,points} from "../scenery.js";
import {hullClearance,moveHull,planTourLeg,advanceTourLeg,planHullRecoil,advanceHullRecoil} from "../navigation.js";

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
 let position=new Vector3(11,0,47),heading=-2.73;
 for(const [i,dock] of docks.entries()){
  const route=planTourLeg(position,dock,shores,heading);
  assert.ok(route?.samples.length,`guided leg ${i}`);
  let speed=0,yawRate=0,done=false;
  for(let tick=0;tick<2400&&!done;tick++){
   ({speed,heading,yawRate,done}=advanceTourLeg(route,1/60,speed,heading,yawRate,position));
   assert.ok(hullClearance(position.x,position.z,heading,shores)>0,`leg ${i}, frame ${tick}`);
  }
  assert.ok(done,`guided leg ${i} arrived`);
 }
});

test("a hit pushes the boat a little seaward and frees up steering without turning the hull",()=>{
 for(const [i,[x,z]] of points.entries())for(let j=0;j<32;j++){
  const angle=j*Math.PI/16,h=angle+Math.PI,shore=[shores[i]];
  const pos=new Vector3(x+Math.sin(angle)*12,0,z+Math.cos(angle)*12);
  assert.ok(moveHull(pos,h,h,22,shore).blocked);
  const hit=pos.clone(),startClearance=hullClearance(pos.x,pos.z,h,shore);
  const recoil=planHullRecoil(pos,h,shore);
  assert.ok(recoil,`no rebound at island ${i}, angle ${j}`);
  let done=false;
  for(let t=0;t<40&&!done;t++){
   done=advanceHullRecoil(pos,h,recoil,1/60,shore);
   assert.ok(hullClearance(pos.x,pos.z,h,shore)>=0);
  }
  assert.ok(done);
  assert.ok(pos.distanceTo(hit)>=.3&&pos.distanceTo(hit)<=1.201);
  assert.ok(hullClearance(pos.x,pos.z,h,shore)>startClearance+.16);
  const away=Math.atan2(recoil.x,recoil.z);
  const awayTurn=moveHull(pos,h,h+.22,0,shore);
  const otherTurn=moveHull(pos,h,h-.22,0,shore);
  assert.ok(!awayTurn.blocked||!otherTurn.blocked,`still pinned at island ${i}, angle ${j}, escape ${away}`);
 }
});
