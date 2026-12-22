import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {Box3,Scene,Vector3,PerspectiveCamera,Raycaster} from "three";
import {island,points,islandCollision,batchStatic} from "../scenery.js";
import {arrivalPose,planTourLeg,sidewaysMooring,galleryFootprints,placeGalleryPills} from "../navigation.js";
import {projects} from "../projects.js";

test("Student Council Dev is the tenth stop, with accessible mooring and the Techshila façade",()=>{
 const i=projects.findIndex(([id])=>id==="scdev");
 assert.equal(i,9);assert.equal(projects.length,points.length);
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert(html.includes(">0/10<"));assert.match(html,/<article id="scdev"[\s\S]*?<h3>Student Council Dev<\/h3>/);
 const scene=new Scene(),a=island(scene,i);
 assert(scene.getObjectByName("scdev-techshila"));
 const shores=points.map((_,j)=>islandCollision(j));
 const [x,z]=points[8],from=sidewaysMooring(new Vector3(x,0,z+8.3),1);
 assert(planTourLeg(from.position,a.dock,shores,from.heading)?.samples.length>1);
 const exhibits=a.cabinet.furnish(6);
 assert.deepEqual(exhibits.map(({object})=>object.name),["manav","praket","pragun","sarthak","lakshya","project-laptop"].map(x=>"techshila-"+x));
 assert.deepEqual(exhibits.map(({object})=>object.userData.exhibitIndex),[0,1,2,3,4,5]);
 assert(exhibits.every(({corners})=>corners.length===8));
 const c=a.cabinet;
 assert.equal(c.walls.length,4);
 assert.deepEqual(c.walls.map(w=>w.userData.fold.dir),[1,1,-1,-1]);
 c.prepare();batchStatic(scene);
 const shown=o=>o?.visible&&(!o.parent||shown(o.parent));
 const core=scene.getObjectByName("techshila-wall-core");assert(core?.children.length);
 c.setOpen(0);assert(!exhibits.some(({object})=>shown(object)));assert(shown(c.roof));assert(shown(core));
 c.setOpen(1);scene.updateMatrixWorld(true);
 assert(!shown(c.roof));assert(!shown(core));assert(c.walls.every(w=>Math.abs(w.rotation[w.userData.fold.axis])===Math.PI/2));
 for(const [w,h] of [[320,568],[390,844],[667,420],[1200,800],[1366,900],[1920,1080]]){
  c.updateInterior((w+h)*.017,false);scene.updateMatrixWorld(true);
  const eye=new Vector3(),look=new Vector3(),cam=new PerspectiveCamera(55,w/h,.2,340),phone=w<661,s=new Vector3();
  arrivalPose(a.center,a.dock,phone,eye,look);
  const arrivalEye=eye.clone(),arrivalLook=look.clone();
  c.interiorPose(eye,look,0,phone,w/h);
  assert.deepEqual(eye,arrivalEye);assert.deepEqual(look,arrivalLook);
  c.interiorPose(eye,look,1,phone,w/h);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  const art=galleryFootprints(exhibits,cam,w,h,s),sizes=[66,67,67,70,78,114];
  const anchors=exhibits.map(({anchor},i)=>{
   anchor.getWorldPosition(s).project(cam);
   return {x:(s.x+1)*w/2,y:(1-s.y)*h/2,width:sizes[i],height:26,hidden:s.z>=1};
  });
  const blockers=[{left:0,top:0,right:w,bottom:phone?64:75},
   phone?{left:14,top:h-83,right:w-14,bottom:h-18}:{left:Math.max(16,w*.04),top:h-(h<500?128:168),right:Math.max(16,w*.04)+(h<500?585:350),bottom:h-16}];
  const pills=placeGalleryPills(anchors,art,w,h,blockers);
  assert.equal(pills.filter(Boolean).length,6, "all signs fit without overlap at "+w+"×"+h);
  const silhouettes=exhibits.slice(0,5).map(({object,face},i)=>{
   const target=new Vector3();
   let visible=0;
   for(const [x,y,z] of [[0,0,.06],[-.086,.035,.022],[.086,.035,.022],[0,.095,.010],[0,-.063,.014]]){
    face.localToWorld(target.set(x,y,z));
    const ray=new Raycaster(eye,target.clone().sub(eye).normalize());
    let hit=ray.intersectObject(a.object,true).find(h=>shown(h.object)&&h.object.isMesh)?.object;
    while(hit&&hit!==object)hit=hit.parent;
    if(hit)visible++;
   }
   assert(visible>=4,object.name+" face does not hide behind walls or another desk "+w+"×"+h+": "+visible);
   const bounds=art[i];
   assert(bounds.left>=12&&bounds.right<=w-12&&bounds.top>=74&&bounds.bottom<=h-88,object.name+" face is framed at "+w+"×"+h+": "+JSON.stringify(bounds));
   assert(bounds.right-bounds.left>=16&&bounds.bottom-bounds.top>=18,object.name+" stays readable at "+w+"×"+h);
   return bounds;
  });
  for(let i=0;i<silhouettes.length;i++)for(let j=i+1;j<silhouettes.length;j++){
   const a=silhouettes[i],b=silhouettes[j];
   assert(a.right+4<b.left||b.right+4<a.left||a.bottom+4<b.top||b.bottom+4<a.top,"head silhouettes remain separated at "+w+"×"+h);
  }
  for(const {object,anchor} of exhibits){
   const visibleSpot=[[0,0,0],[-.10,0,0],[.10,0,0],[0,-.18,.45],[0,-.36,.32]].some(([dx,dy,dz])=>{
    anchor.getWorldPosition(s).add(new Vector3(dx,dy,dz));
    const ray=new Raycaster(eye,s.sub(eye).normalize());
    let hit=ray.intersectObject(a.object,true).find(h=>shown(h.object)&&h.object.isMesh)?.object;
    while(hit&&hit!==object)hit=hit.parent;
    return !!hit;
   });
   assert(visibleSpot,object.name+" is selectable at "+w+"×"+h);
  }
 }
 c.setOpen(0);assert(shown(c.roof));assert(!exhibits.some(({object})=>shown(object)));
 assert(c.walls.every(w=>w.rotation[w.userData.fold.axis]===0));
});

test("Techshila repeats the front on the rear and has visible glass on both sides",()=>{
 const scene=new Scene(),a=island(scene,9),{cabinet}=a;
 const shell=scene.getObjectByName("scdev-techshila");
 const front=shell.getObjectByName("techshila-front-elevation"),rear=shell.getObjectByName("techshila-rear-elevation");
 assert(front&&rear);
 const signature=facade=>{
  const meshes=[];
  facade.traverse(o=>{if(o.isMesh)meshes.push([
   o.geometry.type,o.geometry.attributes.position.count,o.material.color.getHex(),o.position.toArray(),o.rotation.toArray()
  ]);});
  return meshes;
 };
 assert.deepEqual(signature(front),signature(rear));
 assert.equal(rear.rotation.y,Math.PI);
 assert(front.getObjectByName("techshila-wordmark"));
 assert(rear.getObjectByName("techshila-rear-wordmark"));
 assert.equal(front.children.filter(o=>o.name==="techshila-jaali-tile").length,55);
 const gardens=["scdev-techshila-forecourt","scdev-techshila-rear-forecourt"].map(name=>scene.getObjectByName(name));
 assert(gardens.every(Boolean));
 scene.updateMatrixWorld(true);
 const fixed=gardens.map(o=>o.getWorldPosition(new Vector3()));
 cabinet.prepare();batchStatic(scene);scene.updateMatrixWorld(true);
 const shown=o=>o?.visible&&(!o.parent||shown(o.parent));
 // The windows are the first visible surface from either flank, not hidden behind masonry.
 for(const dir of [-1,1]){
  const side=shell.getObjectByName(dir<0?"techshila-west-glazing":"techshila-east-glazing");
  assert(side);
  for(const z of [-1.105,-.209,.687])for(const y of [.393,1.157,1.921]){
   const origin=shell.localToWorld(new Vector3(dir*11,y,z));
   const target=shell.localToWorld(new Vector3(0,y,z));
   const hit=new Raycaster(origin,target.sub(origin).normalize()).intersectObject(shell,true).find(h=>h.object.isMesh&&shown(h.object));
   assert([0x384c58,0x4c6677,0x596d76,0x3b505b,0x67808d,0x435960,0x4a606b].includes(hit?.object.material.color.getHex()),`glass at flank ${dir}, ${y}, ${z}`);
  }
 }
 cabinet.setOpen(1);scene.updateMatrixWorld(true);
 assert(gardens.every((g,i)=>g.getWorldPosition(new Vector3()).distanceTo(fixed[i])<1e-8));
});

test("All five team members work from their own keyboards, with independent motion and a still reduced-motion pose",()=>{
 const scene=new Scene(),a=island(scene,9),c=a.cabinet;
 const exhibits=c.furnish(6).slice(0,5);
 c.prepare();batchStatic(scene);
 const people=exhibits.map(({object})=>{
  const keyboard=object.getObjectByName("techshila-keyboard-origin");
  const head=object.getObjectByName("techshila-avatar-head");
  const hands=["left","right"].map(side=>object.getObjectByName(`techshila-${side}-hand`));
  assert(keyboard&&head&&hands.every(Boolean));
  return {keyboard,head,hands,passive:hands.map(hand=>hand.position.clone()),rest:head.rotation.clone()};
 });
 c.setOpen(1);scene.updateMatrixWorld(true);
 for(const {keyboard,hands} of people){
  const target=keyboard.getWorldPosition(new Vector3());
  for(const hand of hands){
   const gap=hand.getWorldPosition(new Vector3()).sub(target);
   assert(Math.abs(gap.x)<.15&&gap.y>.015&&gap.y<.06&&Math.abs(gap.z)<.07,"hands sit directly above their laptop keys");
  }
 }
 const traces=people.map(()=>[]);
 for(let i=0;i<16;i++){
  c.updateInterior(.07*i,false);
  people.forEach(({hands},j)=>traces[j].push(hands.map(({position})=>position.y.toFixed(5)).join(",")));
 }
 for(const trace of traces)assert(new Set(trace).size>10);
 assert.equal(new Set(traces.map(trace=>trace.join(";"))).size,5);
 c.updateInterior(1.65,true);
 for(const {hands,passive,head,rest} of people){
  assert(hands.every((hand,i)=>hand.position.equals(passive[i])));
  assert(head.rotation.equals(rest));
 }
 c.updateInterior(8.11,true);
 for(const {hands,passive} of people)assert(hands.every((hand,i)=>hand.position.equals(passive[i])));
 c.setOpen(0);c.updateInterior(11.2,false);
 for(const {hands,passive} of people)assert(hands.every((hand,i)=>hand.position.equals(passive[i])));
});

test("Techshila characters have distinct builds and colors; Lakshya's eyes are unobstructed",()=>{
 const scene=new Scene(),a=island(scene,9),c=a.cabinet;
 const people=c.furnish(6).slice(0,5);
 c.prepare();batchStatic(scene);c.setOpen(1);scene.updateMatrixWorld(true);
 const models=people.map(({object})=>{
  const torso=object.getObjectByName("techshila-avatar-torso");
  const head=object.getObjectByName("techshila-avatar-head");
  const size=new Box3().setFromObject(torso).getSize(new Vector3());
  const shades=new Set();head.traverse(o=>{if(o.isMesh)shades.add(o.material.color.getHex());});
  return {size,shades};
 });
 const [manav,praket,pragun,sarthak,lakshya]=models;
 assert.deepEqual(models.map(({shades},i)=>shades.has([0xd39a78,0x865438,0xe8b08c,0xe9b18a,0xb78362][i])),[true,true,true,true,true]);
 assert(manav.size.x<praket.size.x&&lakshya.size.x<pragun.size.x);
 assert(sarthak.size.x<pragun.size.x&&sarthak.size.x<praket.size.x);
 assert(sarthak.size.z<pragun.size.z&&sarthak.size.z<praket.size.z);
 assert(sarthak.shades.has(0x493930)&&sarthak.shades.has(0x4e3d33));
 const head=people[3].object.getObjectByName("techshila-avatar-head");
 const seen=[];
 for(const [x,y] of [[0,-.137],[-.077,-.116],[.078,-.116],[.036,-.063]]){
  const origin=head.localToWorld(new Vector3(x,y,.42));
  const aim=head.localToWorld(new Vector3(x,y,0)).sub(origin).normalize();
  const hit=new Raycaster(origin,aim).intersectObject(head,true).find(({object})=>object.isMesh);
  seen.push(hit?.object.material.color.getHex());
 }
 assert(seen.filter(color=>color===0x493930||color===0x4e3d33).length>=3,"Sarthak’s groomed beard is actually visible along the jaw");
 assert(!lakshya.shades.has(0x292830)&&lakshya.shades.has(0x322c30));
 assert(pragun.shades.has(0x292930)&&manav.shades.has(0x34333b));
});
