import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Scene, Vector3, Raycaster, PerspectiveCamera, Box3} from 'three';
import {island, batchStatic} from '../scenery.js';
import {arrivalPose, exhibitPose} from '../navigation.js';

test('Frame has a grounded production studio and still opens to its film exhibit',()=>{
 const scene=new Scene(), land=island(scene,1), {cabinet}=land;
 const hall=scene.getObjectByName('frame-soundstage');
 const marquee=scene.getObjectByName('frame-studio-marquee');
 const yard=scene.getObjectByName('frame-studio-forecourt');
 assert(hall&&marquee&&yard&&scene.getObjectByName('frame-loading-door'));
 assert.equal(hall.userData.facet,'frame-soundstage');
 assert.equal(hall.children.filter(o=>o.name==='frame-film-reel').length,2);
 assert(hall.getObjectByName('frame-soundstage-doors'));
 scene.updateMatrixWorld(true);
 const base=new Box3().setFromObject(yard), shell=new Box3().setFromObject(hall);
 assert(base.min.y < shell.min.y && base.max.y > shell.min.y,'stairs join the raised stage');
 for(const [width,height] of [[320,568],[390,844],[1200,800]]){
  const phone=width<661,view=new Vector3(),look=new Vector3();
  const camera=new PerspectiveCamera(55,width/height,.2,340);
  arrivalPose(land.center,land.dock,phone,view,look);
  camera.position.copy(view);camera.lookAt(look);camera.updateMatrixWorld();
  const point=marquee.getWorldPosition(new Vector3()).project(camera);
  assert(Math.abs(point.x)<.68&&Math.abs(point.y)<.70&&point.z<1);
 }
 cabinet.prepare();batchStatic(scene);
 const [{object,anchor}]=cabinet.furnish(1);
 assert.equal(object.userData.exhibitIndex,0);
 assert.equal(object.name,"frame-vintage-film-camera");
 for(const prop of ["frame-cyclorama","frame-practical-spotlight","frame-directors-chair","frame-flight-case"]){
  assert(object.parent.getObjectByName(prop),prop+" is on the set");
 }
 const stationary=yard.getWorldPosition(new Vector3());
 cabinet.setOpen(1);scene.updateMatrixWorld(true);
 assert(yard.getWorldPosition(new Vector3()).distanceTo(stationary)<1e-8);
 assert.equal(object.parent.visible,true);
 const shown=o=>!!o?.visible&&(!o.parent||shown(o.parent));
 for(const [width,height] of [[320,568],[390,844],[1200,800]]){
  const phone=width<661,view=new Vector3(),look=new Vector3(),camera=new PerspectiveCamera(55,width/height,.2,340);
  arrivalPose(land.center,land.dock,phone,view,look);
  exhibitPose(view,look,cabinet.focus.getWorldPosition(new Vector3()),1,phone);
  camera.position.copy(view);camera.lookAt(look);camera.updateMatrixWorld();
  const q=anchor.getWorldPosition(new Vector3()).project(camera);
  assert(Math.abs(q.x)<.7&&Math.abs(q.y)<.7&&q.z<1);
  const target=object.localToWorld(new Vector3(-.147,.806,.626));
  const ray=new Raycaster(view,target.sub(view).normalize());
  let hit=ray.intersectObject(land.object,true).find(h=>shown(h.object))?.object;
  while(hit&&hit!==object)hit=hit.parent;
  assert(hit,`film camera available to select at ${width}×${height}`);
 }
 cabinet.setOpen(0);
 assert.equal(object.parent.visible,false);
 assert(cabinet.hinge.rotation.x===0);
});
