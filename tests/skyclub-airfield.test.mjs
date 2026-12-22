import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Scene,PerspectiveCamera,Vector3,Raycaster,Box3} from 'three';
import * as S from '../scenery.js';
import {arrivalPose,exhibitPose} from '../navigation.js';
test('SkyClub runway is grounded and the hangar opens around an always-visible civilian plane',()=>{
 const scene=new Scene(),a=S.island(scene,5),c=a.cabinet,has={};
 scene.updateMatrixWorld(true);
 const r=new Raycaster();
 for(const v of ['runway-center-dash','runway-threshold-stripe']){let n=0;scene.traverse(o=>{if(o.name===v)n++});has[v]=n}
 assert.deepEqual(has,{'runway-center-dash':9,'runway-threshold-stripe':12});
 const support=[];
 for(const x of [1.11,1.4,2.38,3.45,3.65])for(const z of [-3.69,-3,0,3,3.64]){
  r.set(new Vector3(a.center.x+x,8,a.center.z+z),new Vector3(0,-1,0));
  const hit=r.intersectObject(a.object,true).find(h=>h.object.material?.userData?.islandInk);
  support.push([x,z,hit?.point.y]);assert(hit&&hit.point.y>.59,JSON.stringify({x,z,hit:hit?.point}));
 }
 for(const x of [-4.16,-2.05,.071])for(const z of [-3.46,-1.91,-.38]){
  r.set(new Vector3(a.center.x+x,8,a.center.z+z),new Vector3(0,-1,0));
  const hit=r.intersectObject(a.object,true).find(h=>h.object.material?.userData?.islandInk);
  assert(hit&&hit.point.y>.59,JSON.stringify({x,z,hit:hit?.point}));
 }
 const [p]=c.furnish(0);assert(p&&p.object.name==='skyclub-parked-plane'&&c.furnish().length===1);
 assert.deepEqual(a.dock.toArray(),[a.center.x,0,a.center.z+8.3]);
 const isVisible=o=>o.visible&&(!o.parent||isVisible(o.parent));
 const selected=(eye,point)=>{
  r.set(eye,point.clone().sub(eye).normalize());
  const hit=r.intersectObject(a.object,true).find(h=>h.object.isMesh&&isVisible(h.object));
  for(let o=hit?.object;o;o=o.parent)if(o===p.object)return true;
  return hit?.object?.name||hit?.object.material.color?.getHex();
 };
 c.prepare();S.batchStatic(scene);
 for(const amount of [0,.5,1,0,1]){
  c.setOpen(amount);scene.updateMatrixWorld(true);
  const angle=c.hinge.rotation.x;if(amount===0)assert.equal(Math.abs(angle),0);if(amount===1)assert.equal(angle,-1.41);
 }
 const cases=[[320,568],[390,844],[667,420],[1200,800]];
 for(const [w,h] of cases){
  const phone=w<661,cam=new PerspectiveCamera(55,w/h,.2,340),eye=new Vector3(),look=new Vector3();
  arrivalPose(a.center,a.dock,phone,eye,look);
  c.setOpen(0);scene.updateMatrixWorld(true);
  const spinner=p.object.localToWorld(new Vector3(0,.527,1.234));
  assert.equal(selected(eye,spinner),true,`closed ${w}x${h}`);
  c.setOpen(1);scene.updateMatrixWorld(true);
  exhibitPose(eye,look,c.focus.getWorldPosition(new Vector3()),1,phone);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  const badge=p.anchor.getWorldPosition(new Vector3()).project(cam);assert(Math.abs(badge.x)<.86&&Math.abs(badge.y)<.85);
  const canopy=p.object.localToWorld(new Vector3(0,.784,.35));
  assert.equal(selected(eye,canopy),true,`open ${w}x${h}`);
  const l=p.object.localToWorld(new Vector3(-1.69,.54,.17)).project(cam),q=p.object.localToWorld(new Vector3(1.69,.54,.17)).project(cam);
 }
});
