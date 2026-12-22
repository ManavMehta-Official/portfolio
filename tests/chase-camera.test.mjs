import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,PerspectiveCamera,Scene,Vector3} from 'three';
import {chasePose,newCameraRig,updateCameraRig,stepSteering,startDeparture,departureFrame,routeAround,waterLeg,closestCameraShore} from '../navigation.js';
import {boat,points} from '../scenery.js';

test('the closer camera changes yaw exactly with the boat, even across north',()=>{
 const p=new Vector3(4.6,0,44),camera=new Vector3(),look=new Vector3();
 for(const mobile of [false,true])for(const h of [0,1.2,Math.PI,Math.PI*2-.01,Math.PI*2+.01,-2.73]){
  const heading=new Vector3(Math.sin(h),0,Math.cos(h));
  chasePose(p,h,mobile,camera,look);
  const offset=camera.clone().sub(p);
  assert.ok(offset.dot(heading)<-6&&offset.dot(heading)>-9);
  const forward=look.clone().sub(camera);forward.y=0;forward.normalize();
  assert.ok(forward.distanceTo(heading)<1e-9);
 }
});
test('the cockpit and stern remain in the lower view on desktop and phone',()=>{
 const s=new Scene(),model=boat(s),v=new Vector3(),view=new Vector3();
 const bounds=new Box3().setFromObject(model);
 assert.ok(bounds.max.z>1.5&&bounds.min.z<-1.45&&bounds.max.y>.89);
 for(const [aspect,phone] of [[1440/900,false],[390/844,true],[320/740,true]])for(const h of [0,1.33,-2.73]){
  model.rotation.y=h;model.updateMatrixWorld();
  const camera=new PerspectiveCamera(55,aspect,.2,340);
  chasePose(model.position,h,phone,v,view);camera.position.copy(v);camera.lookAt(view);camera.updateMatrixWorld();
  for(const pt of [new Vector3(-.76,.3,-1.12),new Vector3(.76,.3,-1.12),new Vector3(0,1.43,0),new Vector3(0,.45,1.64)]){
   const uv=pt.applyMatrix4(model.matrixWorld).project(camera);
   assert.ok(Math.abs(uv.x)<.81&&uv.y>-.93&&uv.y<.54&&uv.z<1,JSON.stringify(uv));
  }
  const center=model.position.clone().project(camera);
  assert.ok(center.y<-.16&&center.y>-.86,JSON.stringify(center));
 }
});
test('existing island routes remain free of shoreline crossings',()=>{
 const centers=points.map(([x,z])=>new Vector3(x,0,z)),docks=centers.map(v=>v.clone().add(new Vector3(0,0,8.3)));
 for(const start of [new Vector3(4.6,0,44),...docks])for(const goal of docks){
  const trail=routeAround(start,goal,centers);
  assert.ok(trail.length);trail.forEach((v,i)=>assert.ok(waterLeg(i?trail[i-1]:start,v,centers)));
 }
});

test('adaptive yaw crosses the angle seam smoothly and recenters',()=>{
 const rig=newCameraRig(Math.PI-.04),boat=new Vector3(),eye=new Vector3(),target=new Vector3();
 const h=-Math.PI+.16;
 const step={boat,heading:h,speed:4,shoreRange:100,guided:false,portrait:false,reduced:false,dt:1/60};
 const before=rig.heading;
 updateCameraRig(rig,step,eye,target);
 assert.ok(rig.heading>before&&rig.heading-before<.065);
 for(let i=0;i<100;i++)updateCameraRig(rig,step,eye,target);
 const d=target.clone().sub(eye).setY(0).normalize(), direction=new Vector3(Math.sin(h),0,Math.cos(h));
 assert.ok(d.distanceTo(direction)<.001);
});
test('camera eases wider at speed, lifts at a shore, and returns to chase',()=>{
 const rig=newCameraRig(0),boat=new Vector3(),eye=new Vector3(),target=new Vector3();
 const approach={center:new Vector3(0,0,9.8),dock:new Vector3(0,0,1.5)},arrivalEye=new Vector3(),arrivalLook=new Vector3();
 const frames=(cfg,n=150)=>{for(let i=0;i<n;i++)updateCameraRig(rig,{boat,heading:0,portrait:false,reduced:false,dt:1/60,speed:0,shoreRange:25,guided:false,approach,arrivalEye,arrivalLook,...cfg},eye,target)};
 frames({});const idle=eye.clone(),fov=rig.fov;
 frames({speed:22},1);assert.ok(eye.y-idle.y<.09&&rig.fov-fov<.2);
 frames({speed:22});assert.ok(eye.z<idle.z-2&&rig.fov>fov+5);
 const preShoreY=eye.y;frames({shoreRange:2},1);assert.ok(eye.y-preShoreY<.7);
 frames({shoreRange:2});assert.ok(eye.y>9&&eye.z<idle.z&&target.z>5);
 frames({shoreRange:26});assert.ok(eye.distanceTo(idle)<.09);
 frames({shoreRange:9,speed:22});assert.ok(eye.y>19);
});
test('adaptive framing keeps the boat visible from a narrow phone near the dock',()=>{
 for(const aspect of [16/10,390/844,320/740])for(const [speed,shoreRange,guided] of [[0,30,false],[22,30,false],[1,9,false],[12,12,true]]){
  const rig=newCameraRig(-2.73),p=new Vector3(4.6,0,44);
  const eye=new Vector3(),look=new Vector3(), portrait=aspect<1;
  const c=p.clone().add(new Vector3(0,0,-shoreRange));
  const approach={center:c,dock:c.clone().add(new Vector3(0,0,8.3))}, arrivalEye=new Vector3(),arrivalLook=new Vector3();
  for(let i=0;i<120;i++)updateCameraRig(rig,{boat:p,heading:-2.73,speed,shoreRange,guided,approach,arrivalEye,arrivalLook,portrait,reduced:false,dt:1/60},eye,look);
  const cam=new PerspectiveCamera(rig.fov,aspect,.2,340);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  for(const v of [new Vector3(-.72,.4,-1.35),new Vector3(.72,.4,-1.35),new Vector3(0,1.4,.1),new Vector3(0,.4,1.65)]){
   v.applyAxisAngle(new Vector3(0,1,0),-2.73).add(p).project(cam);
   assert.ok(Math.abs(v.x)<.9&&Math.abs(v.y)<.93&&v.z<1,JSON.stringify({aspect,shoreRange,v}));
  }
 }
});
test('reduced motion keeps the fixed chase framing',()=>{
 const rig=newCameraRig(0),p=new Vector3(),eye=new Vector3(),look=new Vector3(),expectedEye=new Vector3(),expectedLook=new Vector3();
 chasePose(p,2,false,expectedEye,expectedLook);
 const fov=updateCameraRig(rig,{boat:p,heading:2,speed:22,shoreRange:9,portrait:false,reduced:true,dt:1/60},eye,look);
 assert.equal(fov,55);assert.deepEqual(eye,expectedEye);assert.deepEqual(look,expectedLook);
});

test('rudder ramps in and out, with consistent turns at 30, 60 and 120 Hz',()=>{
 const results=[];
 for(const hz of [30,60,120]){
  let rate=0,yaw=0;
  for(const goal of [2.23,-2.23,0])for(let i=0;i<hz;i++){
   const turn=stepSteering(rate,goal,1/hz);
   if(i===0){assert.ok(Math.abs(turn.rate-rate)<1);assert.ok(Math.abs(turn.delta)<2.23/hz)}
   rate=turn.rate;yaw+=turn.delta;
  }
  assert.ok(Math.abs(rate)<.001);
  results.push(yaw);
 }
 assert.ok(Math.max(...results)-Math.min(...results)<1e-9);
});

test('departure starts at the rendered view and reaches chase without a jump',()=>{
 for(const aspect of [16/10,390/844]) {
  const fromEye=new Vector3(4,21,22),fromLook=new Vector3(0,1,1),goalLook=new Vector3(0,1,9);
  const goalEye=new Vector3(-.12,3.1,1),eye=new Vector3(),look=new Vector3();
  const phase=startDeparture(fromEye,fromLook,55,goalEye,goalLook);
  assert.ok(Math.abs(departureFrame(phase,goalEye,goalLook,53,1/60,eye,look)-55)<1e-9);
  assert.ok(eye.distanceTo(fromEye)<1e-9&&look.distanceTo(fromLook)<1e-9);
  const cam=new PerspectiveCamera(55,aspect,.2,340);
  const direction=new Vector3();
  for(let i=0;i<140;i++){
   const before=eye.clone(),prev=look.clone().sub(eye).normalize();
   cam.fov=departureFrame(phase,goalEye,goalLook,53,1/60,eye,look);
   assert.ok(eye.distanceTo(before)<1.35);
   direction.copy(look).sub(eye).normalize();
   assert.ok(prev.angleTo(direction)<.08);
   assert.ok(Math.hypot(eye.x-look.x,eye.z-look.z)>7);
  }
  assert.deepEqual(eye,goalEye);assert.deepEqual(look,goalLook);assert.equal(cam.fov,53);
 }
});
test('the departure remains continuous if steering changes the target across north',()=>{
 const fromEye=new Vector3(0,21,20),fromLook=new Vector3(),goalLook=new Vector3(0,.91,2);
 const goalEye=new Vector3(.02,3,-8),eye=new Vector3(),look=new Vector3();
 const phase=startDeparture(fromEye,fromLook,55,goalEye,goalLook);
 for(let i=0;i<140;i++){
  const before=eye.clone();
  goalEye.x=.02*Math.cos(i*.13);
  departureFrame(phase,goalEye,goalLook,53,1/60,eye,look);
  if(i>0)assert.ok(eye.distanceTo(before)<1.3);
 }
});

test('the nearest shore lifts to 45 degrees from every approach, with the boat and island in view',()=>{
 const center=new Vector3(3,0,8),dock=center.clone().add(new Vector3(0,0,8.3));
 const island={center,dock}, farther={center:new Vector3(30,0,44)};
 for(const aspect of [16/10,390/844,320/740])for(let i=0;i<8;i++){
  const bearing=i*Math.PI/4,radial=new Vector3(Math.sin(bearing),0,Math.cos(bearing));
  const p=center.clone().addScaledVector(radial,9),heading=bearing-Math.PI;
  assert.equal(closestCameraShore([farther,island],p),island);
  const rig=newCameraRig(heading),eye=new Vector3(),look=new Vector3();
  const arrivalEye=new Vector3(),arrivalLook=new Vector3();
  const step={approach:island,arrivalEye,arrivalLook,boat:p,heading,shoreRange:9,speed:10,portrait:aspect<1,dt:1/60};
  for(let j=0;j<210;j++)updateCameraRig(rig,step,eye,look);
  const dir=eye.clone().sub(look);
  assert.ok(Math.abs(dir.y-Math.hypot(dir.x,dir.z))<.009);
  assert.ok(dir.setY(0).normalize().dot(radial)>.97);
  const cam=new PerspectiveCamera(rig.fov,aspect,.2,340);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  for(const point of [p,center]){
   const q=point.clone().project(cam);
   assert.ok(Math.abs(q.x)<.8&&Math.abs(q.y)<.9,JSON.stringify({i,aspect,q}));
  }
  assert.equal(closestCameraShore([island],p.clone().addScaledVector(radial,10)),null);
 }
});
