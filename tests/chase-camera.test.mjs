import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,PerspectiveCamera,Scene,Vector3} from 'three';
import {chasePose,routeAround,waterLeg} from '../navigation.js';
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
