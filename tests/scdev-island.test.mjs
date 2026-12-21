import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {Scene,Vector3,PerspectiveCamera,Raycaster} from "three";
import {island,points,islandCollision,batchStatic} from "../scenery.js";
import {arrivalPose,exhibitPose,planTourLeg,sidewaysMooring} from "../navigation.js";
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
 const [desk]=a.cabinet.furnish(1);
 assert.equal(desk.object.name,"scdev-maker-desk");
 a.cabinet.prepare();batchStatic(scene);
 const shown=o=>o?.visible&&(!o.parent||shown(o.parent));
 a.cabinet.setOpen(0);assert(!shown(desk.object));
 a.cabinet.setOpen(1);scene.updateMatrixWorld(true);
 const eye=new Vector3(),look=new Vector3(),cam=new PerspectiveCamera(55,390/844,.2,340);
 arrivalPose(a.center,a.dock,true,eye,look);
 exhibitPose(eye,look,a.cabinet.focus.getWorldPosition(new Vector3()),1,true);
 cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
 const q=desk.anchor.getWorldPosition(new Vector3()).project(cam);
 assert(Math.abs(q.x)<.85&&Math.abs(q.y)<.85);
 const target=desk.object.localToWorld(new Vector3(0,.71,.02));
 const ray=new Raycaster(eye,target.sub(eye).normalize());
 let hit=ray.intersectObject(a.object,true).find(h=>shown(h.object))?.object;
 while(hit&&hit!==desk.object)hit=hit.parent;
 assert(hit,"the studio model does not block the workbench");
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
 // The windows are the first visible surface from either flank, not hidden behind masonry.
 for(const dir of [-1,1]){
  const side=shell.getObjectByName(dir<0?"techshila-west-glazing":"techshila-east-glazing");
  assert(side);
  for(const z of [-1.105,-.209,.687])for(const y of [.393,1.157,1.921]){
   const origin=shell.localToWorld(new Vector3(dir*11,y,z));
   const target=shell.localToWorld(new Vector3(0,y,z));
   const hit=new Raycaster(origin,target.sub(origin).normalize()).intersectObject(cabinet.hinge,true).find(h=>h.object.isMesh);
   assert([0x384c58,0x4c6677,0x596d76,0x3b505b,0x67808d,0x435960,0x4a606b].includes(hit?.object.material.color.getHex()),`glass at flank ${dir}, ${y}, ${z}`);
  }
 }
 cabinet.setOpen(1);scene.updateMatrixWorld(true);
 assert(gardens.every((g,i)=>g.getWorldPosition(new Vector3()).distanceTo(fixed[i])<1e-8));
});
