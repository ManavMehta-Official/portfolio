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
export function newCameraRig(heading) {
 return {heading,pace:0,dock:0,fov:55};
}
// Keep the boat as the anchor; ease the relative angle, framing and field of
// view independently so a fast turn cannot whip the camera off the boat.
export function updateCameraRig(rig,{boat,heading,speed,dockRange,guided,portrait,reduced,dt},position,look){
 if(reduced){chasePose(boat,heading,portrait,position,look);rig.heading=heading;rig.pace=0;rig.dock=0;rig.fov=55;return rig.fov;}
 dt=Math.max(0,Math.min(dt,.10));
 const turn=angularDelta(rig.heading,heading);
 rig.heading=ease(rig.heading,rig.heading+turn,7.5+5*smooth(.2,1.1,Math.abs(turn)),dt);
 const paceGoal=smooth(1.5,21,Math.abs(speed));
 const dockIn=guided?15:8.4,dockFull=guided?4:2.45;
 // Keep the fast open-water view while racing past any nearby mooring.
 const dockGoal=(1-smooth(dockFull,dockIn,dockRange))*(guided?1:1-.82*smooth(4,16,Math.abs(speed)));
 rig.pace=ease(rig.pace,paceGoal,3.75,dt);
 rig.dock=ease(rig.dock,dockGoal,3.25,dt);
 const pace=rig.pace,dock=rig.dock, x=Math.sin(rig.heading),z=Math.cos(rig.heading);
 const close=portrait?7.85:6.7, side=(portrait?.29:.42)*(1-dock*.8);
 const behind=(close+pace*2.65)*(1-dock)+(portrait?4.5:4.0)*dock;
 const height=((portrait?3.4:3.13)+pace*.75)*(1-dock)+(portrait?10.2:9.2)*dock;
 const ahead=(3.75+pace*1.85)*(1-dock)+2.7*dock;
 position.set(boat.x-x*behind+z*side,boat.y+height,boat.z-z*behind-x*side);
 look.set(boat.x+x*ahead+z*side,boat.y+.91,boat.z+z*ahead-x*side);
 const goal=(portrait?55:52.5)+7.5*pace-1.1*dock+1.3*smooth(.17,1,Math.abs(turn))*(1-dock);
 rig.fov=ease(rig.fov,goal,4.5,dt);
 return rig.fov;
}

// From the water side of the dock, look down and facing the island, not along
// the boat's last heading. Keep room below the island for the dock and boat.
export function arrivalPose(center,dock,portrait,position,look){
 const dx=dock.x-center.x,dz=dock.z-center.z,len=Math.hypot(dx,dz)||1;
 const x=dx/len,z=dz/len,side=portrait?3.4:5.8,back=portrait?22.8:20.6;
 position.set(center.x+x*back+z*side,center.y+(portrait?25.8:24.2),center.z+z*back-x*side);
 look.set(center.x+x*2.2,center.y+.78,center.z+z*2.2);
}
