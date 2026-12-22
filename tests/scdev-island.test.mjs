import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {Scene,Vector3,PerspectiveCamera,Raycaster} from "three";
import {island,points,islandCollision,batchStatic} from "../scenery.js";
import {arrivalPose,exhibitPose,planTourLeg,sidewaysMooring,galleryFootprints,placeGalleryPills} from "../navigation.js";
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
 c.setOpen(0);assert(!exhibits.some(({object})=>shown(object)));assert(shown(c.roof));
 c.setOpen(1);scene.updateMatrixWorld(true);
 assert(!shown(c.roof));assert(c.walls.every(w=>Math.abs(w.rotation[w.userData.fold.axis])===Math.PI/2));
 for(const [w,h] of [[320,568],[390,844],[667,420],[1200,800],[1366,900],[1920,1080]]){
  const eye=new Vector3(),look=new Vector3(),cam=new PerspectiveCamera(55,w/h,.2,340),phone=w<661,s=new Vector3();
  arrivalPose(a.center,a.dock,phone,eye,look);
  exhibitPose(eye,look,c.focus.getWorldPosition(new Vector3()),1,phone);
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
