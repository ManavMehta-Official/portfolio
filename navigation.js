import {Vector3} from "three";
const clearRadius=7.95;
// A row of overlapping disks traces the runabout from motor to pointed bow.
const hullDisks=[[-1.58,.56],[-1.08,.80],[-.48,.84],[.16,.82],[.77,.72],[1.25,.55],[1.67,.40]];
function polygonDistance(x,z,vertices){
 let inside=false,nearest=Infinity;
 for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
  const [a,b]=vertices[j],[c,d]=vertices[i],dx=c-a,dz=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  nearest=Math.min(nearest,(x-a-dx*t)**2+(z-b-dz*t)**2);
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
 }
 return Math.sqrt(nearest)*(inside?-1:1);
}
export function hullClearance(x,z,heading,shores){
 let clearance=Infinity;
 for(const shore of shores){
  if((x-shore.x)**2+(z-shore.z)**2>13**2)continue;
  const fx=Math.sin(heading),fz=Math.cos(heading);
  for(const [offset,radius] of hullDisks)for(const polygon of shore.contours){
   clearance=Math.min(clearance,polygonDistance(x+offset*fx,z+offset*fz,polygon)-radius);
  }
 }
 return clearance;
}
// Sweep both translation and yaw: a boost, long frame, or turn in place
// cannot jump through a headland. Allow an already touching hull to back out.
export function moveHull(pos,heading,requestedHeading,distance,shores){
 const goalX=pos.x+Math.sin(requestedHeading)*distance,goalZ=pos.z+Math.cos(requestedHeading)*distance;
 const startX=pos.x,startZ=pos.z,turn=angularDelta(heading,requestedHeading);
 const count=Math.max(1,Math.ceil((Math.abs(distance)+2.08*Math.abs(turn))/.23));
 let clearance=hullClearance(pos.x,pos.z,heading,shores),angle=heading,blocked=false;
 for(let i=1;i<=count;i++){
  const t=i/count,x=startX+(goalX-startX)*t,z=startZ+(goalZ-startZ)*t,h=heading+turn*t;
  const next=hullClearance(x,z,h,shores);
  if(next<.025&&next<clearance-1e-6){blocked=true;break;}
  pos.x=x;pos.z=z;angle=h;clearance=next;
 }
 if(blocked&&Math.abs(turn)>.0001&&hullClearance(pos.x,pos.z,heading+turn,shores)>=Math.min(clearance,.025))angle=heading+turn;
 return {heading:angle,blocked};
}

// Push gently into the nearest open water, rather than reversing the boat's
// heading or freezing the rudder against an irregular shoreline.
export function planHullRecoil(pos,heading,shores){
 const delta=.12,clear=hullClearance(pos.x,pos.z,heading,shores);
 if(!Number.isFinite(clear))return null;
 const dx=hullClearance(pos.x+delta,pos.z,heading,shores)-hullClearance(pos.x-delta,pos.z,heading,shores);
 const dz=hullClearance(pos.x,pos.z+delta,heading,shores)-hullClearance(pos.x,pos.z-delta,heading,shores);
 const normal=Math.atan2(dx,dz);
 let best=null,score=0;
 for(const turn of [0,-.48,.48,-.96,.96,-1.48,1.48,Math.PI]){
  const angle=normal+turn,x=Math.sin(angle),z=Math.cos(angle);
  let travel=0,previous=clear;
  for(let i=1;i<=8;i++){
   const d=i*.15,value=hullClearance(pos.x+x*d,pos.z+z*d,heading,shores);
   if(value<Math.min(.035,previous)-1e-5)break;
   travel=d;previous=value;
  }
  if(travel<.3)continue;
  const merit=Math.min(1.27,previous-clear)+travel*.21-Math.abs(turn)*.075;
  if(merit>score){score=merit;best={x,z,travel,progress:0,elapsed:0};}
 }
 return best;
}
export function advanceHullRecoil(pos,heading,recoil,dt,shores){
 recoil.elapsed=Math.min(.29,recoil.elapsed+dt);
 const t=recoil.elapsed/.29,wanted=recoil.travel*(1-(1-t)**3);
 const remaining=wanted-recoil.progress,steps=Math.max(1,Math.ceil(remaining/.12));
 const step=remaining/steps;
 let clearance=hullClearance(pos.x,pos.z,heading,shores);
 for(let i=0;i<steps;i++){
  const x=pos.x+recoil.x*step,z=pos.z+recoil.z*step,next=hullClearance(x,z,heading,shores);
  if(next<Math.min(.03,clearance)-1e-5)return true;
  pos.x=x;pos.z=z;clearance=next;recoil.progress+=step;
 }
 return t>=1;
}
export function waterLeg(a,b,centers){
 if(centers[0]?.contours){
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  if(len<1e-7)return hullClearance(a.x,a.z,0,centers)>.055;
  const fx=dx/len,fz=dz/len;
  // A full-width swept capsule conservatively encloses the hull.
  // Its short end caps leave the sideways mooring lane unobstructed.
  const ax=a.x-fx*1.37,az=a.z-fz*1.37,bx=b.x+fx*1.25,bz=b.z+fz*1.25;
  const u=bx-ax,v=bz-az,uu=u*u+v*v,inv=1/uu,margin=.93;
  for(const shore of centers){
   const t=Math.max(0,Math.min(1,((shore.x-ax)*u+(shore.z-az)*v)*inv));
   if((shore.x-ax-u*t)**2+(shore.z-az-v*t)**2>11**2)continue;
   for(const poly of shore.contours){
    if(polygonDistance(ax,az,poly)<margin||polygonDistance(bx,bz,poly)<margin)return false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
     const [x,z]=poly[j],[nextX,nextZ]=poly[i],ex=nextX-x,ez=nextZ-z;
     const q=Math.max(0,Math.min(1,((x-ax)*u+(z-az)*v)*inv));
     if((x-ax-u*q)**2+(z-az-v*q)**2<margin**2)return false;
     const cross=u*ez-v*ex;
     if(Math.abs(cross)>1e-8){
      const k=((x-ax)*ez-(z-az)*ex)/cross,l=((x-ax)*v-(z-az)*u)/cross;
      if(k>=0&&k<=1&&l>=0&&l<=1)return false;
     }
    }
   }
  }
  return hullClearance(b.x,b.z,Math.atan2(dx,dz),centers)>.035;
 }
 const dx=b.x-a.x,dz=b.z-a.z,q=dx*dx+dz*dz;
 return centers.every(c=>{
  const t=q?Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.z-a.z)*dz)/q)):0;
  return (c.x-a.x-t*dx)**2+(c.z-a.z-t*dz)**2>=clearRadius**2
 });
}
// Visibility graph: each island gets an outer ring of safe waypoints.
export function routeAround(start,end,centers,ringRadius=9.75){
 if(waterLeg(start,end,centers))return [end.clone()];
 const nodes=[start.clone(),end.clone()];
 for(const c of centers)for(let j=0;j<14;j++){
  const a=2*Math.PI*j/14;
  const n=new Vector3(c.x+Math.cos(a)*ringRadius,0,c.z+Math.sin(a)*ringRadius);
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

// Moor across the tip of the jetty: the bow points left or right, not ashore.
export function sidewaysMooring(dock,side){
 return {position:dock.clone().add(new Vector3(side*.49,0,.23)),heading:-side*Math.PI/2};
}

// True circular fillets preserve a tangent through every rounded waypoint.
function fillet(a,b,c,centers){
 const u=b.clone().sub(a),v=c.clone().sub(b);
 let cut=Math.min(8.9,u.length()*.43,v.length()*.43);
 u.normalize();v.normalize();
 const cross=u.x*v.z-u.z*v.x,theta=Math.atan2(cross,u.dot(v));
 if(Math.abs(theta)<.025||Math.abs(theta)>Math.PI-.02)return null;
 const sign=Math.sign(theta);
 for(;cut>.16;cut*=.63){
  const radius=cut/Math.tan(Math.abs(theta)/2);
  const entry=b.clone().addScaledVector(u,-cut);
  const center=entry.clone().addScaledVector(new Vector3(-u.z,0,u.x),radius*sign);
  const delta=entry.clone().sub(center),count=Math.max(12,Math.ceil(radius*Math.abs(theta)/.30));
  const arc=[entry];
  for(let j=1;j<=count;j++){
   const t=theta*j/count;
   arc.push(new Vector3(center.x+delta.x*Math.cos(t)-delta.z*Math.sin(t),b.y,center.z+delta.x*Math.sin(t)+delta.z*Math.cos(t)));
  }
  if(arc.every((p,j)=>!j||waterLeg(arc[j-1],p,centers)))return {arc,radius};
 }
 return null;
}
export function planTourLeg(start,dock,centers,heading){
 const preps=[];
 for(const side of [-1,1]){
  const mooring=sidewaysMooring(dock,side);
  const arrivalLane=mooring.position.clone().add(new Vector3(side*9.4,0,0));
  if(!waterLeg(arrivalLane,mooring.position,centers))continue;
  // A moored boat must sail along the jetty before turning away from it.
  const moored=centers[0]?.contours&&Math.abs(Math.cos(heading))<.22&&centers.some(c=>
   Math.abs(start.x-c.x)<1.2&&Math.abs(start.z-c.z-8.53)<.48);
  const leadDistance=moored?9.85:4.1;
  const lead=start.clone().add(new Vector3(Math.sin(heading)*leadDistance,0,Math.cos(heading)*leadDistance));
  const leadClear=waterLeg(start,lead,centers);
  // A west-facing departure from Techshila toward the eastern shore must
  // round the southwest tip in open water before turning back across the
  // harbor. Keep the authored bend scoped to the two nearby destinations.
  const awardsDock=dock.x>26&&dock.x<30&&dock.z>55&&dock.z<57;
  const caseStudiesDock=dock.x>-6&&dock.x<-2&&dock.z>42&&dock.z<45;
  const techshilaBend=moored&&start.x>-39.5&&start.x< -37&&start.z>53&&start.z<54&&
   (awardsDock||caseStudiesDock)&&Math.sin(heading)<-.96;
  const harborBend=techshilaBend?[
   new Vector3(-41.2,0,start.z),new Vector3(-42.2,0,55.05),new Vector3(-40.8,0,56.30)
  ]:[];
  const leads=techshilaBend?[harborBend.at(-1)]:moored&&leadClear?[lead]:[start];
  if(!moored&&start.distanceTo(arrivalLane)>9&&lead.distanceTo(arrivalLane)<start.distanceTo(arrivalLane)+.5&&leadClear)leads.push(lead);
  for(const from of leads){
   const points=routeAround(from,arrivalLane,centers,11.8);
   if(!points.length)continue;
   const knots=[start.clone(),...(techshilaBend?harborBend:from===start?[]:[from]),...points,mooring.position];
   const spaced=knots.filter((p,i)=>!i||p.distanceToSquared(knots[i-1])>1e-6);
   const samples=[{pos:spaced[0],distance:0}];
   const push=(p)=>{
    const prev=samples.at(-1),d=prev.pos.distanceTo(p);
    if(d>1e-5)samples.push({pos:p,distance:prev.distance+d});
   };
   let penalty=0;
   for(let i=1;i<spaced.length-1;i++){
    const a=spaced[i-1],b=spaced[i],c=spaced[i+1],turn=angularDelta(bearing(a,b),bearing(b,c));
    const curve=fillet(a,b,c,centers);
    if(curve){curve.arc.forEach(push);penalty+=Math.abs(turn)*Math.max(0,5-curve.radius)*1.8}
    else{push(b);penalty+=Math.abs(turn)*6;}
   }
   push(mooring.position);
   const length=samples.at(-1).distance;
   if(length>0){
    const launch=Math.abs(angularDelta(heading,bearing(samples[0].pos,samples[1].pos)));
    preps.push({samples,length,distance:0,mooring,score:length+penalty+launch*4.2});
   }
  }
 }
 preps.sort((a,b)=>a.score-b.score);
 return preps[0]??null;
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
 const lead=Math.min(1.1,speed*.045,left*.24);
 alongTour(route,at-.64+lead,tourBehind);
 alongTour(route,at+.84+lead,tourFront);
 alongTour(route,at+2.55+lead,tourNext);
 const tangent=bearing(tourBehind,tourFront);
 const next=left>1.05+lead?bearing(tourFront,tourNext):tangent;
 const turn=angularDelta(heading,tangent),bend=Math.abs(angularDelta(tangent,next));
 const dockLimit=Math.min(Math.sqrt(Math.max(0,left-speed*dt*.42)*20.8),.58+2.8*left);
 const curveLimit=23.2-Math.min(5.5,bend*6.2);
 const alignment=1-smooth(.30,1.14,Math.abs(turn));
 const targetSpeed=Math.min(curveLimit,dockLimit)*alignment;
 speed=Math.max(0,speed+Math.max(-12.8*dt,Math.min(7.4*dt,targetSpeed-speed)));
 const steer=stepSteering(yawRate,Math.max(-2.28,Math.min(2.28,turn*5.9)),dt);
 heading+=steer.delta;
 route.distance=Math.min(route.length,at+speed*dt);
 const done=route.length-route.distance<.048;
 if(done){route.distance=route.length;speed=0;heading+=angularDelta(heading,route.mooring.heading)}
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
// Keep the Chart north-up and fit all island labels inside the safe area,
// including on narrow phones and wide desktop windows.
export function fitIslandChart(camera,stops,aspect,focus=null){
 const xs=stops.map(({center})=>center.x),zs=stops.map(({center})=>center.z);
 const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
 const x=focus?.x??(x0+x1)*.5,z=focus?.z??(z0+z1)*.5;
 const span=Math.max(Math.max(z-z0,z1-z)+16,(Math.max(x-x0,x1-x)+14)/aspect);
 camera.left=-span*aspect;camera.right=span*aspect;camera.top=span;camera.bottom=-span;
 camera.position.set(x,115,z);camera.up.set(0,0,-1);camera.lookAt(x,0,z);
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}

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
export function exhibitPose(eye,look,target,progress,portrait,keeper=false,lotus=false){
 const u=smooth(.08,1,progress);
 const zoom=lotus?(portrait?.50:.63):keeper?(portrait?.50:.60):(portrait?.39:.51);
 eye.sub(look).multiplyScalar(1-u*zoom);
 look.lerp(target,u*(lotus?.94:keeper?.92:.79));
 eye.add(look);
}


// Resolve screen-space label collisions instead of silently dropping a label.
const pillOffsets=[];
for(const dx of [0,-12,12,-24,24,-38,38,-54,54,-72,72]){
 for(const dy of [0,-12,12,-24,24,-36,36,-50,50,-68,68,-90,90])pillOffsets.push({dx,dy});
}
pillOffsets.sort((a,b)=>(a.dx*a.dx+a.dy*a.dy*1.12)-(b.dx*b.dx+b.dy*b.dy*1.12));
const overlapped=(a,b,gap)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;
export function placeExhibitPills(anchors,width,height,blockers=[]){
 const rendered=[];
 return anchors.map((a)=>{
  if(!a||a.hidden||!a.width||!a.height||a.x<0||a.x>width||a.y<0||a.y>height)return null;
  const hw=a.width/2,hh=a.height/2;
  if(width<2*hw+12||height<2*hh+12)return null;
  for(const {dx,dy} of pillOffsets){
   const x=Math.round(Math.max(hw+6,Math.min(width-hw-6,a.x+dx))*4)/4;
   const y=Math.round(Math.max(hh+6,Math.min(height-hh-6,a.y+dy))*4)/4;
   const bounds={left:x-hw,right:x+hw,top:y-hh,bottom:y+hh};
   if(blockers.some(b=>overlapped(bounds,b,5))||rendered.some(b=>overlapped(bounds,b,5)))continue;
   rendered.push(bounds);
   return {x,y,shifted:Math.hypot(x-a.x,y-a.y)>10};
  }
  return null;
 });
}


// World-space craft bounds become screen-space no-label zones.
export function galleryFootprints(props,view,width,height,work=new Vector3()){
 return props.map(({object,corners})=>{
  const box={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
  for(const p of corners){
   work.copy(p).applyMatrix4(object.matrixWorld).project(view);
   const x=(work.x+1)*width/2,y=(1-work.y)*height/2;
   box.left=Math.min(box.left,x);box.right=Math.max(box.right,x);
   box.top=Math.min(box.top,y);box.bottom=Math.max(box.bottom,y);
  }
  return box;
 });
}

const galleryOffsets=[0,-12,12,-25,25,-42,42,-64,64,-90,90,-125,125];
export function placeGalleryPills(anchors,faces,width,height,blockers=[]){
 const occupied=[...blockers,...faces],out=anchors.map(()=>null);
 const edge=7,gap=7;
 const candidates=anchors.map((a,i)=>{
  if(!a||a.hidden||!a.width||!a.height||width<a.width+2*edge||height<a.height+2*edge)return [];
  const f=faces[i],hw=a.width/2,hh=a.height/2;
  const positions=[],seen=new Set();
  const add=(x,y)=>{
   x=Math.round(Math.max(hw+edge,Math.min(width-hw-edge,x)));
   y=Math.round(Math.max(hh+edge,Math.min(height-hh-edge,y)));
   const key=x+":"+y;
   if(seen.has(key))return;
   seen.add(key);
   const b={left:x-hw,right:x+hw,top:y-hh,bottom:y+hh};
   if(occupied.some(o=>overlapped(b,o,gap)))return;
   positions.push({x,y,b,shifted:true,cost:Math.hypot(x-a.x,(y-a.y)*1.04)+(y>a.y?4:0)});
  };
  for(const d of [gap+1,25,45,68,94,130]){
   for(const offset of galleryOffsets){
    add(a.x+offset,f.top-hh-d);add(a.x+offset,f.bottom+hh+d);
    add(f.left-hw-d,a.y+offset);add(f.right+hw+d,a.y+offset);
   }
  }
  // The next closest free point can be on the other side of a neighbor.
  return positions.sort((a,b)=>a.cost-b.cost).slice(0,96);
 });
 const order=candidates.map((_,i)=>i).sort((a,b)=>candidates[a].length-candidates[b].length);
 const placed=[];
 let remaining=850;
 function assign(k){
  if(k===order.length)return true;
  const i=order[k];
  if(!candidates[i].length)return assign(k+1);
  for(const p of candidates[i]){
   if(--remaining<0)return false;
   if(placed.some(b=>overlapped(p.b,b,5)))continue;
   out[i]=p;placed.push(p.b);
   if(assign(k+1))return true;
   placed.pop();out[i]=null;
  }
  return false;
 }
 if(!assign(0)){
  out.fill(null);placed.length=0;
  for(const i of order){
   const p=candidates[i].find(p=>!placed.some(b=>overlapped(p.b,b,5)));
   if(p){out[i]=p;placed.push(p.b);}
  }
 }
 return out;
}

// Cottage chips are signposts, not overlays on the logos. Place them around
// the actual projected plaques, then give the cat whatever space is left.
const keeperBox=(x,y,w,h)=>({left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2});
export function placeKeeperOverlays({anchors,faces,cat,width,height,blockers=[],meowWidth=52,meowHeight=20}){
 const occupied=[...blockers,...faces.filter(Boolean)];
 const fits=(b,gap=4)=>b.left>=6&&b.right<=width-6&&b.top>=6&&b.bottom<=height-6&&
  !occupied.some(o=>overlapped(b,o,gap));
 const spots=anchors.map((a,i)=>{
  const face=faces[i];
  if(!a||a.hidden||!face||!a.width||!a.height)return null;
  const fx=(face.left+face.right)/2,fy=(face.top+face.bottom)/2,hw=a.width/2,hh=a.height/2;
  const outside=(i===2?-1:1);
  const right=face.right+hw+9,left=face.left-hw-9;
  const side=outside>0?right:left,other=outside>0?left:right;
  const down=face.bottom+hh+9,up=face.top-hh-9;
  const options=[[side,fy],[side,face.bottom-hh],[side,face.top+hh],[fx,down],[fx,up],[other,fy],
   [fx-18,down],[fx+18,down],[fx-18,up],[fx+18,up]];
  for(const [x,y] of options){
   const b=keeperBox(x,y,a.width,a.height);
   if(!fits(b))continue;
   occupied.push(b);return {x,y,shifted:true};
  }
  return null;
 });
 let bubble=null;
 if(cat&&!cat.hidden&&cat.x>=0&&cat.x<=width&&cat.y>=0&&cat.y<=height){
  const half=meowWidth/2,above=cat.y-9,below=cat.y+38;
  const choices=[[cat.x,above],[cat.x-46,above],[cat.x+46,above],[cat.x-57,above+20],[cat.x+57,above+20],
   [cat.x-53,below],[cat.x+53,below],[cat.x-30,below+12],[cat.x+30,below+12]];
  for(const [rawX,y] of choices){
   const x=Math.max(half+7,Math.min(width-half-7,rawX));
   const b=keeperBox(x,y-meowHeight/2,meowWidth,meowHeight+6);
   if(fits(b)){bubble={x,y};break;}
  }
 }
 return {spots,bubble};
}
export const keeperMeowDelay=(random=Math.random)=>6500+random()*6500;

// Map a circular thumb range to analog rudder and throttle with a quiet center.
export function joystickInput(dx,dy,radius){
 const length=Math.hypot(dx,dy);
 if(!Number.isFinite(length)||!Number.isFinite(radius)||length===0||radius<=0)return {x:0,y:0,steer:0,drive:0};
 const travel=Math.min(length,radius),dead=.14;
 const power=Math.max(0,(travel/radius-dead)/(1-dead));
 const ux=dx/length,uy=dy/length;
 return {x:ux*travel,y:uy*travel,steer:ux*power,drive:-uy*power};
}


// Only the closest island gets a sailing cue, just outside the shore camera's range.
export function islandCueIndex(land,boat,current=-1){
 const entry=shoreCameraRange+4.2;
 const range=(i)=>Math.hypot(land[i].center.x-boat.x,land[i].center.z-boat.z);
 let best=-1,distance=entry;
 for(let i=0;i<land.length;i++){
  const r=range(i);if(r<=distance){distance=r;best=i;}
 }
 if(land[current]&&range(current)<=entry+.9&&(best<0||range(current)<=distance+1.2))return current;
 return best;
}
export function islandCueBearing(boat,center,forward){
 const dx=center.x-boat.x,dz=center.z-boat.z;
 const right=-forward.z*dx+forward.x*dz,depth=forward.x*dx+forward.z*dz;
 return Math.atan2(right,depth);
}

// Follow the projected roof, with a compass-style fallback only for an island
// behind the camera. Clamp to the usable viewport and avoid the island card.
export function placeIslandCue({facing,bearing,width,height,labelWidth,labelHeight,roofX,roofY,top,bottom,blocker}){
 const half=labelWidth/2,padY=labelHeight/2;
 const left=Math.min(width/2,half+12),right=width-left;
 const minY=Math.min(top+padY,height-padY),maxY=Math.max(minY,bottom-padY);
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const x=clamp(facing?roofX:width/2+Math.sin(bearing)*(width/2-left),left,right);
 let y=clamp(facing?roofY-padY-12:(minY+maxY)/2-Math.cos(bearing)*(maxY-minY)/2,minY,maxY);
 if(blocker&&x+half>blocker.left-7&&x-half<blocker.right+7&&y+padY>blocker.top-7&&y-padY<blocker.bottom+7){
  y=clamp(blocker.top-padY-8,minY,maxY);
 }
 return {x,y};
}

// Place the ten interactive labels around the islands, prioritizing an uncluttered map.
// The second pass can tuck a label closer to its own shore on a small phone.
export function placeChartLabels({stops,regions=[],width,height,top=74,bottom=72}){
 const occupied=[],boxes=stops.map(({x,y,rx,ry})=>keeperBox(x,y,rx*1.56,ry*1.52));
 const safe=b=>b.left>=5&&b.right<=width-5&&b.top>=top&&b.bottom<=height-bottom;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 // Reserve the neighborhood titles before placing destination pills, so a long
 // island name cannot make the nearby region disappear. Try nearby clear water
 // first and then less restrictive locations on dense layouts.
 const labelOrder=regions.map((r,i)=>({i,...r})).sort((a,b)=>(b.priority||0)-(a.priority||0));
 const labels=regions.map(()=>null);
 for(const {i,x,y,width:w,height:h} of labelOrder){
  if(!w||!h)continue;
  const offsets=[[0,0],[12,0],[-12,0],[0,16],[0,-16],[20,22],[-20,22],[20,-22],[-20,-22],[0,34],[0,-34],[34,0],[-34,0],[46,22],[-46,22],[46,-22],[-46,-22],[0,54],[0,-54],[63,0],[-63,0],[36,51],[-36,51],[36,-51],[-36,-51],[0,75],[0,-75],[69,44],[-69,44],[69,-44],[-69,-44],[90,0],[-90,0],[112,-32],[-112,-32],[112,32],[-112,32],[130,0],[-130,0]];
  for(const [dx,dy] of offsets){
   const px=clamp(x+dx,w/2+5,width-w/2-5),py=clamp(y+dy,top+h/2,height-bottom-h/2);
   const b=keeperBox(px,py,w,h);
   if(!safe(b)||occupied.some(o=>overlapped(b,o,7))||boxes.some(o=>overlapped(b,o,5)))continue;
   occupied.push(b);labels[i]={x:px,y:py};break;
  }
 }
 const tags=stops.map(()=>null);
 const order=stops.map((s,i)=>({i,w:s.width})).sort((a,b)=>b.w-a.w);
 for(const {i} of order){
  const {x,y,width:w,height:h,rx,ry,preferred=0}=stops[i];
  const angles=[preferred,preferred+.77,preferred-.77,preferred+1.56,preferred-1.56,preferred+2.32,preferred-2.32,preferred+Math.PI];
  const place=(tx,ty)=>keeperBox(clamp(tx,w/2+5,width-w/2-5),clamp(ty,top+h/2,height-bottom-h/2),w,h);
  let result=null;
  for(const strict of [true,false]){
   const choices=[];
   for(const extra of [0,12,26,43,62])for(const phi of angles){
    const dx=Math.cos(phi),dy=Math.sin(phi);
    const tx=x+dx*(rx+w*.46+extra+5),ty=y+dy*(ry+h*.5+extra+4);
    choices.push(place(tx,ty));
   }
   result=choices.find(b=>safe(b)&&!occupied.some(o=>overlapped(b,o,3))&&
    (!strict||!boxes.some(o=>overlapped(b,o,2))));
   if(result)break;
  }
  // Dense or landscape viewports can use the closest free row rather than hiding a destination.
  if(!result){
   const free=[];
   for(let ty=top+h*.5;ty<=height-bottom-h*.5;ty+=Math.max(8,h*.36)){
    for(let tx=w*.5+5;tx<=width-w*.5-5;tx+=Math.max(8,w*.19)){
     const b=place(tx,ty);
     if(safe(b)&&!occupied.some(o=>overlapped(b,o,3)))free.push({b,d:(tx-x)**2+(ty-y)**2});
    }
   }
   free.sort((a,b)=>a.d-b.d);result=free[0]?.b??place(x,y);
  }
  occupied.push(result);
  tags[i]={x:(result.left+result.right)/2,y:(result.top+result.bottom)/2};
 }
 return {tags,labels};
}
