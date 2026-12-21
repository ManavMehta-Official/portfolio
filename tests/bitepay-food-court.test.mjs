import assert from 'node:assert/strict';
import {test} from 'node:test';
import { Scene, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, Raycaster, PerspectiveCamera } from 'three';
import * as S from '../scenery.js';
import {arrivalPose,exhibitPose} from '../navigation.js';
test('the Food Court facade, emblem sign, and existing BitePay exhibit stay visible',()=>{
 const scene=new Scene(),a=S.island(scene,2),c=a.cabinet;
 const shell=scene.getObjectByName('bitepay-food-court-1'), sign=scene.getObjectByName('bitepay-mit-logo-sign');
 assert(shell&&sign&&sign.parent.name==='bitepay-entry-terrace');
 assert.equal(shell.children.filter(o=>o.name==='food-court-concrete-rib').length,9);
 let facets=[];a.object.traverse(o=>{if(o.userData.facet)facets.push(o.userData.facet)});
 assert(facets.includes('mit-food-court-1')&&!facets.includes('machiya')&&!facets.includes('torii'));
 const logo=new Mesh(new PlaneGeometry(.735,.49),new MeshBasicMaterial({color:0x884d37}));
 logo.position.z=.056;sign.add(logo);
 assert.equal(a.dock.x,29);assert(Math.abs(a.dock.z+2.7)<1e-10);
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
  let colors=new Map();
  for(const x of [-.25,0,.25])for(const y of [-.16,0,.16]){
   const hit=pick(view,sign.localToWorld(new Vector3(x,y,.056)));
   assert(hit?.object===logo,`sign at ${w} x ${h} ${x} ${y}`);
  }
  for(let j=0;j<9;j++){
   const hit=pick(view,shell.localToWorld(new Vector3((j-4)*.67,1.61,1.878)));
   const col=hit?.object.material.color?.getHex();
   colors.set(j,col);
  }
  assert([...colors.values()].every(n=>[0xe4c9a5,0xead2ad,0xe8cfab].includes(n)));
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
