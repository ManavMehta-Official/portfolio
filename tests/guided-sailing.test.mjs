import {test} from "node:test";
import assert from "node:assert/strict";
import {Vector3} from "three";
import {points} from "../scenery.js";
import {advanceTourLeg,planTourLeg,waterLeg} from "../navigation.js";

const centers=points.map(([x,z])=>new Vector3(x,0,z));
const docks=centers.map(p=>p.clone().add(new Vector3(0,0,8.3)));
const spawn=new Vector3(11,0,47);

test("guided paths safely round corners and finish pointing into the dock",()=>{
 for(const [i,start] of [spawn,...docks].entries())for(const [j,dock] of docks.entries()){
  if(i===j+1)continue;
  const h=i?-Math.PI:-2.73,route=planTourLeg(start,dock,centers,h);
  assert.ok(route?.length>0,`route from ${i-1} to ${j}`);
  const samples=route.samples;
  for(let k=1;k<samples.length;k++)assert.ok(waterLeg(samples[k-1].pos,samples[k].pos,centers));
  assert.ok(samples.at(-1).pos.distanceTo(dock)<1e-6);
  const prev=samples.at(-2).pos;
  assert.ok(prev.z>dock.z&&Math.abs(prev.x-dock.x)<.01);
 }
});

test("throttle and rudder ramp up, bank through the route and slow before arriving",()=>{
 for(const dt of [1/60,1/30,.09])for(const [start,i,initial] of [[spawn,0,-2.73],[docks[0],1,Math.PI],[docks[2],5,Math.PI],[docks[5],0,Math.PI]]){
  const route=planTourLeg(start,docks[i],centers,initial),pos=start.clone();
  let speed=0,heading=initial,rate=0,reached=false,peak=0;
  for(let t=0;t<42;t+=dt){
   const prev=pos.clone(),old=speed,axis=heading;
   const b=advanceTourLeg(route,dt,speed,heading,rate,pos);
   speed=b.speed;heading=b.heading;rate=b.yawRate;peak=Math.max(peak,speed);
   assert.ok(pos.distanceTo(prev)<=14.4*dt+.05);
   assert.ok(Math.abs(heading-axis)<=1.95*dt+1e-8);
   assert.ok(speed-old<=3.85*dt+1e-8);
   if(b.done){assert.ok(old<1.6,`arrived too fast: ${old}`);reached=true;break}
  }
  assert.ok(reached&&peak>3,`tour leg to ${i} did not finish`);
 }
});
