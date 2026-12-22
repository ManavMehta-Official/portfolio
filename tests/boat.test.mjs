import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {boat,bankAngle} from '../scenery.js';
import {waterHeight} from '../night.js';

test('cockpit sole is continuous, solid, and above the water in sampled steering poses',()=>{
 const model=boat(new T.Scene());
 const floor=model.getObjectByName('solid-cockpit-sole');
 model.updateWorldMatrix(true,true);
 assert.equal(floor.material.transparent,false);
 assert.equal(floor.material.depthWrite,true);
 const ray=new T.Raycaster();
 for(const x of [-.58,-.33,0,.33,.58])for(const z of [-.8,-.42,0,.36,.51]){
  ray.set(new T.Vector3(x,1.5,z),new T.Vector3(0,-1,0));
  const [hit]=ray.intersectObject(floor);
  assert.ok(hit?.point.y>=.365,`Missing opaque floor at ${x},${z}`);
 }
 // The water shader displaces its plane by the same CPU wave field used here.
 // Sample the actual runtime pitch, bank and waterline budget.
 const attr=floor.geometry.getAttribute('position');
 const vertices=Array.from({length:attr.count},(_,i)=>new T.Vector3().fromBufferAttribute(attr,i));
 const v=new T.Vector3(),e=new T.Euler(0,0,0,'YXZ');let clearance=Infinity;
 for(let i=0;i<720;i++){
  const x=63*Math.sin(i*1.089),z=63*Math.cos(i*.934),heading=i*2.399%6.28,time=i*.359;
  const speed=i%2?19:10,turn=[-2.23,0,2.23][i%3],bank=bankAngle(0,turn,speed,50);
  const fx=Math.sin(heading),fz=Math.cos(heading);
  const sample=(dx,dz)=>waterHeight(x+dx,z+dz,time);
  const head=sample(fx*1.2,fz*1.2),tail=sample(-fx*1.15,-fz*1.15);
  const height=.036+(head+tail)*.5,pitch=Math.max(-.19,Math.min(.19,Math.atan2(tail-head,2.35)))-speed*.001;
  const waveRoll=Math.max(-.10,Math.min(.10,(sample(fz*.6,-fx*.6)-sample(-fz*.6,fx*.6))*.55));
  e.set(pitch,heading,bank+waveRoll,'YXZ');
  for(const local of vertices){
   v.copy(local).applyEuler(e);
   clearance=Math.min(clearance,height+v.y-(-.045+sample(v.x,v.z)));
  }
 }
 assert.ok(clearance>.12,`Cockpit water clearance was ${clearance}`);
});

test('rounded driver bends at the elbow, retains wheel grips, and honors reduced motion',()=>{
 const model=boat(new T.Scene()),update=model.userData.updateDriver;
 const body=model.getObjectByName('driver-torso-pivot'),head=model.getObjectByName('driver-head-pivot');
 const sleeves=model.getObjectByName('driver-anchored-sleeves').children;
 const base=body.position.y;
 const center=(sleeve,ring)=>{
  const p=sleeve.geometry.getAttribute('position'),n=sleeve.userData.ringSize;
  let v=new T.Vector3(),q=new T.Vector3();
  for(let i=0;i<n;i++)v.add(q.fromBufferAttribute(p,ring*n+i));
  return v.multiplyScalar(1/n);
 };
 const rest=sleeves.map(sleeve=>center(sleeve,6));
 update(1.03,{speed:15,turnRate:2.23});
 const positive=head.rotation.y;
 assert.ok(positive>.10&&positive<.22);
 assert.ok(Math.abs(body.position.y-base)<.013);
 assert.ok(Math.abs(body.rotation.z)>.025&&Math.abs(body.rotation.z)<.11);
 update(2.2,{speed:12,turnRate:-2.23});
 assert.ok(head.rotation.y<-.045);
 sleeves.forEach((sleeve,i)=>{
  const p=sleeve.geometry.getAttribute('position'),n=sleeve.userData.ringSize;
  const start=center(sleeve,0),end=center(sleeve,p.count/n-1),mid=center(sleeve,6);
  const chord=start.clone().lerp(end,.5);
  assert.ok(mid.distanceTo(chord)>.025,'Expected a curved elbow, not a straight limb');
  assert.ok(mid.distanceTo(rest[i])>.004,'Expected cloth to follow body movement');
  assert.ok(end.distanceTo(new T.Vector3(i===0?-.108:.108,.31,.385))<1e-7);
 });
 update(53,{reduced:true,speed:16,turnRate:2.23});
 assert.deepEqual(body.rotation.toArray().slice(0,3).map(x=>Math.abs(x)),[0,0,0]);
 assert.deepEqual(head.rotation.toArray().slice(0,3).map(x=>Math.abs(x)),[0,0,0]);
 assert.equal(body.position.y,base);
 sleeves.forEach((sleeve,i)=>assert.ok(center(sleeve,6).distanceTo(rest[i])<1e-8));
});

test('painted boat uses authored local ink and keeps the windshield clear',()=>{
 const model=boat(new T.Scene());
 for(const name of ['runabout-authored-chine-ink','runabout-authored-sheer-ink','runabout-drawn-teak-grain','sailor-drawn-jacket-seams','sailor-drawn-hat-brim']){
  const ink=model.getObjectByName(name);
  assert.ok(ink?.isLineSegments&&ink.userData.runaboutInk);
  assert.ok(ink.geometry.getAttribute('position').count>=12);
  assert.equal(ink.material.depthTest,true);
  assert.equal(ink.material.depthWrite,false);
 }
 const floor=model.getObjectByName('solid-cockpit-sole');
 assert.equal(floor.material.userData.runaboutPrint,true);
 assert.equal(floor.material.customProgramCacheKey(),'runabout-illustrated-flat-ink-v1');
 const glass=model.getObjectByName('split-chrome-windscreen');
 assert.ok(glass.material.transparent);
 assert.equal(glass.children.length,0);
 const head=model.getObjectByName('driver-head-pivot');
 assert.equal(model.getObjectByName('sailor-drawn-hat-brim').parent,head);
});
