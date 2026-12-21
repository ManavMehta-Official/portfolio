import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {Scene, Vector3, PerspectiveCamera, OrthographicCamera, Raycaster} from "three";
import {points,island,islandCollision,batchStatic} from "../scenery.js";
import {projects} from "../projects.js";
import {arrivalPose, fitIslandChart, exhibitPose, hullClearance, planTourLeg, sidewaysMooring} from "../navigation.js";

test("Deccan is a new, navigable stop with its own real project link",()=>{
 const i=projects.findIndex(([id])=>id==="deccan");
 assert.equal(i,7);
 assert.equal(projects.length,points.length);
 assert.equal(projects[6][0],"home");
 assert.equal(projects[i][6][0][1],"https://github.com/ManavMehta-Official/deccan");
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert(html.includes(`>0/${projects.length}<`));
 assert.match(html,/<article id="deccan"[\s\S]*?<h3>Deccan<\/h3>[\s\S]*?href="https:\/\/github.com\/ManavMehta-Official\/deccan"/);
 const shores=points.map((_,j)=>islandCollision(j)), [x,z]=points[i];
 const [homeX,homeZ]=points[6],start=sidewaysMooring(new Vector3(homeX,0,homeZ+8.3),1),end=new Vector3(x,0,z+8.3);
 const tour=planTourLeg(start.position,end,shores,start.heading);
 assert(tour?.samples.length>1);
 assert(tour.samples.at(-1).pos.distanceTo(tour.mooring.position)<1e-7);
 assert(hullClearance(x,z,0,shores)<0);
 assert(hullClearance(tour.mooring.position.x,tour.mooring.position.z,tour.mooring.heading,shores)>0);
});

test("Deccan’s headquarters folds open to a selectable dashboard on phone and desktop",()=>{
 const scene=new Scene(),land=island(scene,7),{cabinet}=land;
 const building=scene.getObjectByName("deccan-headquarters"),sign=scene.getObjectByName("deccan-wordmark");
 assert(building&&sign&&scene.getObjectByName("deccan-dashboard-wall"));
 assert.equal(sign.children.length,6);
 cabinet.prepare();batchStatic(scene);
 const [dashboard]=cabinet.furnish(1);
 assert.equal(dashboard.object.name,"deccan-dashboard-exhibit");
 cabinet.setOpen(0);
 assert.equal(dashboard.object.parent.visible,false);
 cabinet.setOpen(1);scene.updateMatrixWorld(true);
 assert.equal(dashboard.object.parent.visible,true);
 const shown=o=>o?.visible&&(!o.parent||shown(o.parent));
 for(const [w,h] of [[320,568],[390,844],[1200,800]]){
  const phone=w<661,eye=new Vector3(),look=new Vector3(),camera=new PerspectiveCamera(55,w/h,.2,340);
  arrivalPose(land.center,land.dock,phone,eye,look);
  exhibitPose(eye,look,cabinet.focus.getWorldPosition(new Vector3()),1,phone);
  camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld();
  const q=dashboard.anchor.getWorldPosition(new Vector3()).project(camera);
  assert(Math.abs(q.x)<.75&&Math.abs(q.y)<.75&&q.z<1);
  const target=dashboard.object.localToWorld(new Vector3(0,.84,.02));
  const ray=new Raycaster(eye,target.sub(eye).normalize());
  let hit=ray.intersectObject(land.object,true).find(h=>shown(h.object))?.object;
  while(hit&&hit!==dashboard.object)hit=hit.parent;
  assert(hit,`dashboard unobstructed at ${w} × ${h}`);
 }
});

test("all Chart destinations fit above the controls on mobile and desktop",()=>{
 const stops=points.map(([x,z])=>({center:new Vector3(x,0,z)}));
 for(const [w,h] of [[320,568],[390,844],[1440,900],[1920,700]]){
  const camera=new OrthographicCamera(-1,1,1,-1,.1,340);
  fitIslandChart(camera,stops,w/h);
  for(const {center} of stops){
   const point=new Vector3(center.x,5,center.z).project(camera);
   assert(Math.abs(point.x)<.80&&Math.abs(point.y)<.76&&point.z<1);
  }
 }
});
