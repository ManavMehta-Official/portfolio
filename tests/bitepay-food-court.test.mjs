import assert from 'node:assert/strict';
import {test} from 'node:test';
import { Scene, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, Raycaster, PerspectiveCamera } from 'three';
import * as S from '../scenery.js';
import {arrivalPose,exhibitPose} from '../navigation.js';
test('the Food Court facade, emblem sign, and existing BitePay exhibit stay visible',()=>{
 const scene=new Scene(),a=S.island(scene,2),c=a.cabinet;
 const shell=scene.getObjectByName('bitepay-food-court-1'), sign=scene.getObjectByName('bitepay-mit-logo-sign');
 assert(shell&&sign&&sign.parent.name==='bitepay-entry-terrace');
 const ribs=shell.children.filter(o=>o.name==='food-court-concrete-rib');
 assert.equal(ribs.length,8);
 assert.equal(shell.children.filter(o=>o.name==='food-court-pale-reveal').length,8);
 assert(ribs.every(r=>ribs.some(mirror=>r.position.x===-mirror.position.x)));
 assert(shell.getObjectByName('food-court-continuous-fascia'));
 assert(scene.getObjectByName('food-court-center-stairs'));
 let facets=[];a.object.traverse(o=>{if(o.userData.facet)facets.push(o.userData.facet)});
 assert(facets.includes('mit-food-court-1')&&!facets.includes('machiya')&&!facets.includes('torii'));
 const logo=new Mesh(new PlaneGeometry(.735,.49),new MeshBasicMaterial({color:0x884d37}));
 logo.position.z=.056;sign.add(logo);
 assert.equal(a.dock.x,a.center.x);assert(Math.abs(a.dock.z-a.center.z-8.3)<1e-10);
 c.prepare();S.batchStatic(scene);
 const [phone]=c.furnish(1);
 assert(phone&&phone.object.userData.exhibitIndex===0);
 function visible(o){return o?.visible&&(!o.parent||visible(o.parent))}
 const ray=new Raycaster(),pick=(eye,target)=>{
  ray.set(eye,target.clone().sub(eye).normalize());
  return ray.intersectObject(a.object,true).find(h=>h.object.isMesh&&visible(h.object));
 };
 let lastSign;
 for(const amount of [0,.5,1,0,1]){
  c.setOpen(amount);scene.updateMatrixWorld(true);
  assert.equal(phone.object.parent.visible,amount>.08);
  if(amount===1)assert(Math.abs(c.hinge.rotation.x+1.23)<1e-12);
  const p=sign.getWorldPosition(new Vector3());
  if(lastSign)assert(p.distanceTo(lastSign)<1e-12);
  lastSign=p;
 }
 for(const [w,h] of [[320,568],[390,844],[667,420],[1200,800]]){
  const mobile=w<661,camera=new PerspectiveCamera(55,w/h,.2,340),view=new Vector3(),look=new Vector3();
  arrivalPose(a.center,a.dock,mobile,view,look);
  c.setOpen(0);scene.updateMatrixWorld(true);
  for(const x of [-.25,0,.25])for(const y of [-.16,0,.16]){
   const hit=pick(view,sign.localToWorld(new Vector3(x,y,.056)));
   assert(hit?.object===logo,`sign at ${w} x ${h} ${x} ${y}`);
  }
  const front=(x,y)=>pick(shell.localToWorld(new Vector3(x,y,12)),shell.localToWorld(new Vector3(x,y,0)));
  assert.equal(front(0,1.91)?.object.material.color?.getHex(),0x172229,'wide dark center is not blocked by a rib');
  for(const x of [-.855,-1.632,-2.415,-3.061,.855,1.632,2.415,3.061]){
   assert([0xe1ac91,0xdfa98d,0xe3af94].includes(front(x,1.61)?.object.material.color?.getHex()),`peach rib at ${x}`);
  }
  c.setOpen(1);scene.updateMatrixWorld(true);
  exhibitPose(view,look,c.focus.getWorldPosition(new Vector3()),1,mobile);
  camera.position.copy(view);camera.lookAt(look);camera.updateMatrixWorld();
  const q=phone.anchor.getWorldPosition(new Vector3()).project(camera);
  assert(Math.abs(q.x)<.87&&Math.abs(q.y)<.82&&q.z<1);
  let found=false;
  for(const [x,y,z] of [[0,.637,.068],[0,.697,.068],[.10,.597,.068]]){
   const hit=pick(view,phone.object.localToWorld(new Vector3(x,y,z)));
   for(let node=hit?.object;node;node=node.parent)if(node===phone.object)found=true;
  }
  assert(found,`phone occluded at ${w}×${h}`);
 }
});
