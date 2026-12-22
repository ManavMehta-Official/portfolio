import assert from 'node:assert/strict';
import {test} from 'node:test';
import { Scene, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, Raycaster, PerspectiveCamera } from 'three';
import * as S from '../scenery.js';
import {arrivalPose,exhibitPose,galleryFootprints,placeGalleryPills} from '../navigation.js';
test('the closed Food Court keeps its facade and fixed emblem',()=>{
 const scene=new Scene(),a=S.island(scene,2),c=a.cabinet;
 const shell=scene.getObjectByName('bitepay-food-court-1'), sign=scene.getObjectByName('bitepay-mit-logo-sign');
 assert(shell&&sign&&sign.parent.name==='bitepay-entry-terrace');
 const ribs=[],reveals=[];
 shell.traverse(o=>{
  if(o.name==='food-court-concrete-rib')ribs.push(o);
  if(o.name==='food-court-pale-reveal')reveals.push(o);
 });
 assert.equal(ribs.length,8);
 assert.equal(reveals.length,8);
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
 assert.equal(phone.object.name,'bitepay-payment-counter');
 for(const name of ['bitepay-service-order','bitepay-service-pickup','bitepay-terrace-table'])assert(scene.getObjectByName(name));
 let lastSign;
 for(const amount of [0,.5,1,0,1]){
  c.setOpen(amount);scene.updateMatrixWorld(true);
  assert.equal(phone.object.parent.visible,amount>.15);
  if(amount===1){
   assert(c.canopy.rotation.x<-.2&&c.canopy.position.z<-3.5);
   assert(c.paired.every(({side,hinge})=>side*hinge.rotation.y<-1.5));
   assert.equal(c.entry.visible,false);
   assert.equal(c.backing.visible,false);
  }
  if(amount===0){
   assert.equal(c.canopy.position.z,-1.28);
   assert(c.paired.every(({hinge})=>hinge.rotation.y===0));
   assert.equal(c.entry.visible,true);
   assert.equal(c.backing.visible,true);
  }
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
  const footprint=galleryFootprints([phone],camera,w,h);
  const label=placeGalleryPills([{x:(q.x+1)*w/2,y:(1-q.y)*h/2,width:105,height:26}],footprint,w,h,[
   {left:0,right:w,top:0,bottom:59},{left:0,right:w,top:h-93,bottom:h}
  ])[0];
  assert(label,`off-object checkout label at ${w}×${h}`);
  let found=false;
  for(const [x,y,z] of [[-.127,.764,.103],[-.185,.817,.097],[.438,.522,.177],[.180,.342,.261]]){
   const hit=pick(view,phone.object.localToWorld(new Vector3(x,y,z)));
   for(let node=hit?.object;node;node=node.parent)if(node===phone.object)found=true;
  }
  assert(found,`payment counter occluded at ${w}×${h}`);
 }
});
