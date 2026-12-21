import assert from "node:assert/strict";
import {test} from "node:test";
import {Scene,Vector3,Raycaster} from "three";
import {projects} from "../projects.js";
import {harborGarden,harborGardenCenter,harborGardenCollision,island,islandCollision,points,constrainToLagoon} from "../scenery.js";
import {hullClearance,moveHull,planTourLeg,advanceTourLeg,sidewaysMooring} from "../navigation.js";

test("the garden fills the open water without adding a destination or blocking the tour",()=>{
 const scene=new Scene(),garden=harborGarden(scene),shore=harborGardenCollision();
 assert(garden.getObjectByName("harbor-garden-arched-bridge"));
 assert.equal(garden.userData.facet,"scenic-harbor-garden");
 assert.equal(projects.length,10);assert.equal(points.length,10);
 assert.equal(garden.cabinet,undefined);
 const shores=points.map((_,i)=>islandCollision(i)).concat(shore);
 for(const polygon of shore.contours)for(const [x,z] of polygon)assert(!constrainToLagoon(new Vector3(x,0,z)));
 const [x,z]=harborGardenCenter,pos=new Vector3(x,0,z+8);
 assert(moveHull(pos,Math.PI,Math.PI,14,shores).blocked,"the bridge and rocks are solid, not a pass-through");
 const docks=points.map(([x,z])=>new Vector3(x,0,z+8.3));
 let start={position:new Vector3(11,0,47),heading:-2.73};
 for(const [i,dock] of docks.entries()){
  const route=planTourLeg(start.position,dock,shores,start.heading);
  assert(route,`route to stop ${i+1}`);
  let speed=0,yawRate=0,heading=start.heading,done=false;const boat=start.position.clone();
  for(let frame=0;frame<2100&&!done;frame++){
   ({speed,heading,yawRate,done}=advanceTourLeg(route,1/30,speed,heading,yawRate,boat));
   assert(hullClearance(boat.x,boat.z,heading,shores)>0,`tour leg ${i+1}, frame ${frame}`);
   assert(!constrainToLagoon(boat.clone()),"tour remains inside the harbor");
  }
  assert(done,`arrival at stop ${i+1}`);
  start=sidewaysMooring(dock,Math.sign(route.mooring.position.x-dock.x));
 }
});

test("each of the ten islands has a distinct exterior vignette",()=>{
 const scene=new Scene(),names=[];
 for(let i=0;i<projects.length;i++){
  const a=island(scene,i),theme=a.object.children.find(o=>o.name.startsWith("island-theme-"));
  assert(theme,`decor on ${projects[i][1]}`);
  let rendered=0;theme.traverse(o=>{if(o.isMesh)rendered++});
  assert(rendered>3,`visible decor on ${projects[i][1]}`);
  names.push(theme.name);
 }
 assert.equal(new Set(names).size,10);
});

test("Frame’s rear production bay and its fixed loading apron are separate from the front",()=>{
 const scene=new Scene(),a=island(scene,1),shell=scene.getObjectByName("frame-soundstage");
 const bay=shell.getObjectByName("frame-loading-door"),sign=bay?.getObjectByName("frame-stage-01-sign");
 const apron=scene.getObjectByName("frame-rear-loading-apron");
 assert(sign&&apron&&shell.getObjectByName("frame-studio-marquee"));
 assert.equal(apron.parent,shell.parent.parent);
 scene.updateMatrixWorld(true);
 const eye=bay.localToWorld(new Vector3(0,1.04,8));
 const target=bay.localToWorld(new Vector3(0,1.04,.16));
 const hit=new Raycaster(eye,target.sub(eye).normalize()).intersectObject(shell,true).find(h=>h.object.isMesh);
 assert(hit?.point.z<shell.getWorldPosition(new Vector3()).z,"bay is exposed from the rear");
 const before=apron.getWorldPosition(new Vector3());
 a.cabinet.setOpen(1);scene.updateMatrixWorld(true);
 assert(apron.getWorldPosition(new Vector3()).distanceTo(before)<1e-8);
});
