import {Vector3} from "three";
const clearRadius=7.95;
export function waterLeg(a,b,centers){
 const dx=b.x-a.x,dz=b.z-a.z,q=dx*dx+dz*dz;
 return centers.every(c=>{
  const t=q?Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.z-a.z)*dz)/q)):0;
  return (c.x-a.x-t*dx)**2+(c.z-a.z-t*dz)**2>=clearRadius**2
 });
}
// Visibility graph: each island gets an outer ring of safe waypoints.
export function routeAround(start,end,centers){
 if(waterLeg(start,end,centers))return [end.clone()];
 const nodes=[start.clone(),end.clone()];
 for(const c of centers)for(let j=0;j<14;j++){
  const a=2*Math.PI*j/14;
  const n=new Vector3(c.x+Math.cos(a)*9.75,0,c.z+Math.sin(a)*9.75);
  if(waterLeg(n,n,centers))nodes.push(n)
 }
 const dist=nodes.map((_,i)=>i?Infinity:0),parent=nodes.map(()=>-1),seen=new Set();
 for(let j=0;j<nodes.length;j++){
  let v=-1;
  for(let k=0;k<nodes.length;k++)if(!seen.has(k)&&Number.isFinite(dist[k])&&(v<0||dist[k]<dist[v]))v=k;
  if(v<0||v===1)break;
  seen.add(v);
  for(let k=1;k<nodes.length;k++)if(!seen.has(k)){
   const q=dist[v]+nodes[v].distanceTo(nodes[k]);
   if(q<dist[k]&&waterLeg(nodes[v],nodes[k],centers)){dist[k]=q;parent[k]=v}
  }
 }
 if(parent[1]<0)return [];
 const out=[];for(let i=1;i>0;i=parent[i])out.unshift(nodes[i]);return out;
}

// Work in boat space. The shared lateral offset gives the slight shoulder
// perspective without changing the camera's heading relative to the bow.
export function chasePose(boat,heading,portrait,position,look){
 const x=Math.sin(heading),z=Math.cos(heading);
 const behind=portrait?7.9:7.0, up=portrait?3.4:3.15, side=portrait?.29:.42, ahead=3.8;
 position.set(boat.x-x*behind+z*side,boat.y+up,boat.z-z*behind-x*side);
 look.set(boat.x+x*ahead+z*side,boat.y+.91,boat.z+z*ahead-x*side);
}

const ease=(from,to,rate,dt)=>from+(to-from)*(1-Math.exp(-rate*dt));
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
const angularDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
// Rate easing gives the hull a continuous turn on key-down, release and
// reversal. Integrate the exponential exactly so refresh rate does not matter.
export function stepSteering(rate, goal, dt) {
 const response=goal===0?8:7;
 const settled=-Math.expm1(-response*dt);
 return {rate:rate+(goal-rate)*settled,delta:goal*dt+(rate-goal)*settled/response};
}

// Round the visibility graph's corners only where the whole curve stays in water.
// Distances along the rounded polyline are used for steering, not frame counts.
export function planTourLeg(start,dock,centers,heading){
 const outward=dock.clone().add(new Vector3(0,0,4.6));
 let end=outward;
 let points=routeAround(start,end,centers);
 if(!points.length||start.distanceTo(dock)<4.8||!waterLeg(outward,dock,centers)){
  end=dock;points=routeAround(start,dock,centers);
 }
 if(!points.length)return null;
 const lead=start.clone().add(new Vector3(Math.sin(heading)*2.9,0,Math.cos(heading)*2.9));
 // Give the throttle a straight runway where the current heading permits it.
 if(start.distanceTo(end)>9&&lead.distanceTo(end)<start.distanceTo(end)+1.2&&waterLeg(start,lead,centers)){
  const fromLead=routeAround(lead,end,centers);
  if(fromLead.length)points=[lead,...fromLead];
 }
 const knots=[start.clone(),...points,...(end===dock?[]:[dock.clone()])].filter((p,i,a)=>!i||p.distanceToSquared(a[i-1])>1e-6);
 if(knots.length<2)return null;
 const samples=[{pos:knots[0],distance:0}];
 const push=(p)=>{
  const prev=samples.at(-1),d=prev.pos.distanceTo(p);
  if(d>1e-5)samples.push({pos:p,distance:prev.distance+d});
 };
 for(let i=1;i<knots.length-1;i++){
  const a=knots[i-1],b=knots[i],c=knots[i+1];
  const incoming=a.clone().sub(b),outgoing=c.clone().sub(b);
  let r=Math.min(4.65,incoming.length()*.43,outgoing.length()*.43),rounded=false;
  incoming.normalize();outgoing.normalize();
  while(r>.17){
   const entry=b.clone().addScaledVector(incoming,r),exit=b.clone().addScaledVector(outgoing,r);
   const arc=[entry];
   for(let k=1;k<=20;k++){
    const t=k/20,s=1-t;
    arc.push(entry.clone().multiplyScalar(s*s).addScaledVector(b,2*s*t).addScaledVector(exit,t*t));
   }
   if(arc.every((p,k)=>!k||waterLeg(arc[k-1],p,centers))){
    arc.forEach(push);rounded=true;break;
   }
   r*=.55;
  }
  if(!rounded)push(b);
 }
 push(knots.at(-1));
 return {samples,length:samples.at(-1).distance,distance:0};
}
function alongTour(route,distance,out){
 const a=route.samples,target=Math.max(0,Math.min(route.length,distance));
 let low=0,high=a.length-1;
 while(high-low>1){const i=(low+high)>>1;if(a[i].distance<=target)low=i;else high=i}
 const x=a[low],y=a[high];
 return out.copy(x.pos).lerp(y.pos,(target-x.distance)/(y.distance-x.distance));
}
const tourBehind=new Vector3(),tourFront=new Vector3(),tourNext=new Vector3();
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export function advanceTourLeg(route,dt,speed,heading,yawRate,out){
 const left=route.length-route.distance,at=route.distance;
 alongTour(route,at-.64,tourBehind);
 alongTour(route,at+.84,tourFront);
 alongTour(route,at+2.55,tourNext);
 const tangent=bearing(tourBehind,tourFront);
 const next=left>.89?bearing(tourFront,tourNext):tangent;
 const turn=angularDelta(heading,tangent),bend=Math.abs(angularDelta(tangent,next));
 const dockLimit=Math.sqrt(Math.max(0,left)*6.3);
 const curveLimit=14.4/(1+bend*2.6);
 const alignment=1-smooth(.30,1.14,Math.abs(turn));
 const targetSpeed=Math.min(14.4,curveLimit,dockLimit)*alignment;
 speed=Math.max(0,speed+Math.max(-8.1*dt,Math.min(3.85*dt,targetSpeed-speed)));
 const steer=stepSteering(yawRate,Math.max(-1.95,Math.min(1.95,turn*5.0)),dt);
 heading+=steer.delta;
 route.distance=Math.min(route.length,at+speed*dt);
 const done=route.length-route.distance<.048;
 if(done){route.distance=route.length;speed=0}
 alongTour(route,route.distance,out);
 return {speed,heading,yawRate:steer.rate,done};
}

// The framing is keyed to the island perimeter, not to its dock.
export const shoreCameraRange=13.9;
export function closestCameraShore(land,boat){
 let closest=null,range=shoreCameraRange;
 for(const island of land){
  const d=Math.hypot(boat.x-island.center.x,boat.z-island.center.z);
  if(d<range){closest=island;range=d;}
 }
 return closest;
}

// Announce an island from any shore, with a wider exit radius to avoid flicker.
export function nearbyIslandIndex(land,boat,current=-1,skip=-1){
 const range2=(i)=>{const p=land[i].center;return (boat.x-p.x)**2+(boat.z-p.z)**2};
 if(land[current]&&current!==skip&&range2(current)<=13**2)return current;
 let best=-1,range=11.8**2;
 for(let i=0;i<land.length;i++){
  if(i===skip)continue;
  const d=range2(i);
  if(d<=range){range=d;best=i}
 }
 return best;
}

export function newCameraRig(heading) {
 return {heading,pace:0,dock:0,fov:55};
}
export function updateCameraRig(rig,{boat,heading,turnRate=0,speed,shoreRange,portrait,reduced,dt,approach,arrivalEye,arrivalLook},position,look){
 if(reduced){chasePose(boat,heading,portrait,position,look);rig.heading=heading;rig.pace=0;rig.dock=0;rig.fov=55;return rig.fov;}
 dt=Math.max(0,Math.min(dt,.10));
 // Lead the yaw just enough to compensate for the smooth camera follow.
 const turn=angularDelta(rig.heading,heading+turnRate*.105);
 rig.heading=ease(rig.heading,rig.heading+turn,5.2,dt);
 const paceGoal=smooth(1.5,21,Math.abs(speed));
 const dockGoal=approach?1-smooth(9.35,shoreCameraRange,shoreRange):0;
 rig.pace=ease(rig.pace,paceGoal,3.35,dt);
 rig.dock=ease(rig.dock,dockGoal,2.30,dt);
 const pace=rig.pace,x=Math.sin(rig.heading),z=Math.cos(rig.heading);
 const side=portrait?.29:.42, behind=(portrait?7.85:6.7)+pace*2.65;
 const up=(portrait?3.4:3.13)+pace*.75, ahead=3.75+pace*1.85;
 position.set(boat.x-x*behind+z*side,boat.y+up,boat.z-z*behind-x*side);
 look.set(boat.x+x*ahead+z*side,boat.y+.91,boat.z+z*ahead-x*side);
 if(approach&&rig.dock>.001){
  arrivalPose(approach.center,boat,portrait,arrivalEye,arrivalLook);
  position.lerp(arrivalEye,rig.dock);look.lerp(arrivalLook,rig.dock);
 }
 rig.fov=ease(rig.fov,(portrait?55:52.5)+7.5*pace+2*smooth(.18,1,Math.abs(turn))*(1-rig.dock),3.6,dt);
 return rig.fov;
}

// Dolly back on the approach's seaward axis at an exact 45° down-angle.
// Use the boat's current shore while sailing and the dock once ashore.
export function arrivalPose(center,shorePoint,portrait,position,look){
 const dx=shorePoint.x-center.x,dz=shorePoint.z-center.z,len=Math.hypot(dx,dz);
 const x=len?dx/len:0,z=len?dz/len:1,side=portrait?2.0:4.0,back=portrait?23.9:21.2;
 look.set(center.x+x*.8,center.y+1.0,center.z+z*.8);
 position.set(center.x+x*back+z*side,look.y+Math.hypot(back-.8,side),center.z+z*back-x*side);
}

// Interpolate the actual camera view, not a guess from the boat's last yaw.
// An orbit around the moving aim point avoids cutting through it on reversals.
export function startDeparture(eye,look,fov,toEye,toLook) {
 const yaw=Math.atan2(eye.x-look.x,eye.z-look.z);
 const goalYaw=Math.atan2(toEye.x-toLook.x,toEye.z-toLook.z);
 return {
  look:look.clone(),yaw,toYaw:yaw+angularDelta(yaw,goalYaw),radius:Math.hypot(eye.x-look.x,eye.z-look.z),
  lift:eye.y-look.y,fov,elapsed:0,
  duration:1.62+.52*Math.abs(angularDelta(yaw,goalYaw))/Math.PI
 };
}
export function departureFrame(from,toEye,toLook,toFov,dt,eye,look){
 const u=Math.min(1,from.elapsed/from.duration);
 from.elapsed+=Math.max(0,dt);
 if(u===1){eye.copy(toEye);look.copy(toLook);return toFov;}
 const w=u*u*u*(u*(u*6-15)+10);
 const dx=toEye.x-toLook.x, dz=toEye.z-toLook.z;
 from.toYaw+=angularDelta(from.toYaw,Math.atan2(dx,dz));
 const yaw=from.yaw+w*(from.toYaw-from.yaw);
 const radius=from.radius+w*(Math.hypot(dx,dz)-from.radius);
 const lift=from.lift+w*(toEye.y-toLook.y-from.lift);
 look.copy(from.look).lerp(toLook,w);
 eye.set(look.x+Math.sin(yaw)*radius,look.y+lift,look.z+Math.cos(yaw)*radius);
 return from.fov+w*(toFov-from.fov);
}

// Dolly within the landing frame; yaw and pitch do not change.
export function exhibitPose(eye,look,target,progress,portrait){
 const u=smooth(.08,1,progress);
 eye.sub(look).multiplyScalar(1-u*(portrait?.39:.51));
 look.lerp(target,u*.79);
 eye.add(look);
}
