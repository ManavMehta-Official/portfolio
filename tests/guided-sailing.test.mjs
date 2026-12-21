import {test} from "node:test";
import assert from "node:assert/strict";
import {Vector3} from "three";
import {points} from "../scenery.js";
import {advanceTourLeg,planTourLeg,sidewaysMooring,waterLeg} from "../navigation.js";

const centers=points.map(([x,z])=>new Vector3(x,0,z));
const docks=centers.map(p=>p.clone().add(new Vector3(0,0,8.3)));
const spawn=new Vector3(11,0,47);

test("guided paths safely round corners and finish sideways clear of the jetty",()=>{
 for(const [i,start] of [spawn,...docks].entries())for(const [j,dock] of docks.entries()){
  if(i===j+1)continue;
  const h=i?-Math.PI:-2.73,route=planTourLeg(start,dock,centers,h);
  assert.ok(route?.length>0,`route from ${i-1} to ${j}`);
  const samples=route.samples;
  for(let k=1;k<samples.length;k++)assert.ok(waterLeg(samples[k-1].pos,samples[k].pos,centers));
  const final=samples.at(-1).pos,prev=samples.at(-2).pos;
  assert.ok(final.distanceTo(route.mooring.position)<1e-6);
  assert.ok(Math.abs(final.z-prev.z)<1e-7&&Math.abs(Math.cos(route.mooring.heading))<1e-9);
  assert.equal(Math.sign(final.x-prev.x),Math.sign(Math.sin(route.mooring.heading)));
  assert.ok(final.z>=dock.z+.20);
  assert.equal(sidewaysMooring(dock,Math.sign(final.x-dock.x)).heading,route.mooring.heading);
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
   assert.ok(pos.distanceTo(prev)<=23.2*dt+.05);
   assert.ok(Math.abs(heading-axis)<=2.28*dt+1e-8 || b.done&&Math.abs(heading-route.mooring.heading)<1e-5);
   assert.ok(speed-old<=7.4*dt+1e-8);
   if(b.done){assert.ok(old<1.6,`arrived too fast: ${old}`);reached=true;break}
  }
  assert.ok(reached&&peak>14,`tour leg to ${i} did not finish`);
 }
});

test("the first guided leg reaches the faster cruise and still moors in under 6.4 seconds",()=>{
 const route=planTourLeg(spawn,docks[0],centers,-2.73),pos=spawn.clone();
 let speed=0,heading=-2.73,rate=0,peak=0,brisk=0,finished=Infinity;
 for(let t=0;t<24;t+=1/60){
  const b=advanceTourLeg(route,1/60,speed,heading,rate,pos);
  speed=b.speed;heading=b.heading;rate=b.yawRate;
  peak=Math.max(peak,speed);if(speed>20)brisk+=1/60;
  if(b.done){finished=t;break}
 }
 assert.ok(peak>=22.5&&brisk>.90&&finished<6.4,`peak ${peak}, brisk for ${brisk}, moored in ${finished}`);
});
