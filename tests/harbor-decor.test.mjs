import assert from "node:assert/strict";
import {test} from "node:test";
import {Box3,Scene,Vector3,Raycaster,PerspectiveCamera,OrthographicCamera} from "three";
import {guidedTourOrder,projects} from "../projects.js";
import {batchStatic,island,islandCollision,points,constrainToLagoon} from "../scenery.js";
import {hullClearance,moveHull,planTourLeg,advanceTourLeg,sidewaysMooring,arrivalPose,galleryFootprints,placeGalleryPills,fitIslandChart} from "../navigation.js";

test("Achievements occupies the former garden with a solid shore and an eleventh guided stop",()=>{
 assert.equal(projects[10][0],"achievements");
 assert.equal(projects.length,11);assert.equal(points.length,11);assert.deepEqual(points[10],[28,48]);
 const scene=new Scene(),awards=island(scene,10),shore=islandCollision(10);
 assert(awards.object.getObjectByName("achievements-awards-pavilion"));
 assert(awards.object.getObjectByName("island-theme-achievements"));
 assert(!scene.getObjectByName("harbor-lantern-garden"));
 const shores=points.map((_,i)=>islandCollision(i));
 for(const polygon of shore.contours)for(const [x,z] of polygon)assert(!constrainToLagoon(new Vector3(x,0,z)));
 const [x,z]=points[10],pos=new Vector3(x,0,z+8);
 assert(moveHull(pos,Math.PI,Math.PI,14,shores).blocked,"the new jetty and reef are solid, not a pass-through");
});

test("the guided route starts at the upper-left chart stop, finishes at the Lighthouse, and is navigable in both directions",()=>{
 assert.equal(guidedTourOrder.length,projects.length);
 assert.deepEqual([...guidedTourOrder].sort((a,b)=>a-b),projects.map((_,i)=>i));
 assert.equal(projects[guidedTourOrder[0]][0],"studio");
 assert.equal(projects[guidedTourOrder.at(-1)][0],"home");
 const chartStops=points.map(([x,z])=>({center:new Vector3(x,0,z)}));
 const chart=new OrthographicCamera(-1,1,1,-1,1,340);
 fitIslandChart(chart,chartStops,1.44,chartStops[guidedTourOrder.at(-1)].center);
 const chartPositions=chartStops.map(({center})=>center.clone().project(chart));
 const highest=Math.max(...chartPositions.map(p=>p.y));
 const first=chartPositions[guidedTourOrder[0]];
 assert(Math.abs(first.y-highest)<1e-9);
 assert(first.x<0&&chartPositions.filter(p=>Math.abs(p.y-highest)<1e-9).every(p=>first.x<=p.x));

 const shores=points.map((_,i)=>islandCollision(i));
 const docks=points.map(([x,z])=>new Vector3(x,0,z+8.3));
 let start={position:new Vector3(11,0,47),heading:-2.73};
 const returnOrder=guidedTourOrder.slice(0,-1).reverse();
 const legs=[...guidedTourOrder,...returnOrder];
 for(const [step,i] of legs.entries()){
  const dock=docks[i],title=projects[i][1];
  const route=planTourLeg(start.position,dock,shores,start.heading);
  assert(route,`route to ${title}`);
  let speed=0,yawRate=0,heading=start.heading,done=false;const boat=start.position.clone();
  for(let frame=0;frame<2100&&!done;frame++){
   ({speed,heading,yawRate,done}=advanceTourLeg(route,1/30,speed,heading,yawRate,boat));
   assert(hullClearance(boat.x,boat.z,heading,shores)>0,`tour step ${step+1} to ${title}, frame ${frame}`);
   assert(!constrainToLagoon(boat.clone()),`stay inside harbor toward ${title}`);
  }
  assert(done,`arrival at ${title}`);
  start=sidewaysMooring(dock,Math.sign(route.mooring.position.x-dock.x));
 }

});

test("each of the eleven islands has a distinct exterior vignette",()=>{
 const scene=new Scene(),names=[];
 for(let i=0;i<projects.length;i++){
  const a=island(scene,i),theme=a.object.children.find(o=>o.name.startsWith("island-theme-"));
  assert(theme,`decor on ${projects[i][1]}`);
  let rendered=0;theme.traverse(o=>{if(o.isMesh)rendered++});
  assert(rendered>3,`visible decor on ${projects[i][1]}`);
  names.push(theme.name);
 }
 assert.equal(new Set(names).size,11);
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

test("Achievement pavilion opens to seven distinct, reachable exhibits without hidden objects",()=>{
 const scene=new Scene(),{object,cabinet,center,dock}=island(scene,10),exhibits=cabinet.furnish(7);
 const seen=o=>o?.visible&&(!o.parent||seen(o.parent));
 assert.deepEqual(exhibits.map(({object})=>object.name),["gold","silver","bronze","certificates","m-sharp","vaultone","freshline"].map(k=>"awards-exhibit-"+k));
 assert.deepEqual(exhibits.map(({object})=>object.userData.exhibitIndex),[0,1,2,3,4,5,6]);
 assert(exhibits[4].object.getObjectByName("awards-m-sharp-terminal"));
 assert(exhibits[4].object.getObjectByName("awards-terminal-m-sharp-mark"));
 assert(exhibits[5].object.getObjectByName("awards-vaultone-handwheel"));
 assert(exhibits[6].object.getObjectByName("awards-freshline-produce-tag"));
 assert.equal(cabinet.walls.length,4);
 cabinet.prepare();batchStatic(scene);cabinet.setOpen(0);scene.updateMatrixWorld(true);
 assert(seen(cabinet.roof));assert(exhibits.every(({object})=>!seen(object)));
 cabinet.setOpen(1);scene.updateMatrixWorld(true);
 assert(!seen(cabinet.roof));assert(exhibits.every(({object})=>seen(object)));
 assert(cabinet.walls.every(w=>Math.abs(Math.max(Math.abs(w.rotation.x),Math.abs(w.rotation.z))-Math.PI/2)<1e-8));
 const bounds=exhibits.map(({object})=>new Box3().setFromObject(object));
 for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){
  assert(!bounds[i].intersectsBox(bounds[j]),`Exhibits ${i} and ${j} stay physically separate`);
 }
 for(const [w,h] of [[320,568],[390,844],[667,420],[1200,800],[1366,900],[1920,1080]]){
  const eye=new Vector3(),look=new Vector3(),cam=new PerspectiveCamera(55,w/h,.2,340),phone=w<661,work=new Vector3();
  arrivalPose(center,dock,phone,eye,look);cabinet.interiorPose(eye,look,1,phone,w/h);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  const art=galleryFootprints(exhibits,cam,w,h,work);
  assert(art.every(({left,right,top,bottom})=>left>12&&right<w-12&&top>60&&bottom<h-82));
  const anchors=exhibits.map(({anchor},i)=>{
   anchor.getWorldPosition(work).project(cam);
   return {x:(work.x+1)*w/2,y:(1-work.y)*h/2,width:[110,113,118,110,72,97,95][i],height:26,hidden:work.z>=1};
  });
  const blockers=[{left:0,top:0,right:w,bottom:phone?64:75},
   phone?{left:14,top:h-83,right:w-14,bottom:h-18}:{left:Math.max(16,w*.04),top:h-(h<500?128:168),right:Math.max(16,w*.04)+(h<500?585:350),bottom:h-16}];
  assert.equal(placeGalleryPills(anchors,art,w,h,blockers).filter(Boolean).length,7,`all signs fit at ${w}×${h}`);
  const logo=exhibits[4].object.getObjectByName("awards-terminal-m-sharp-mark");
  const visibleGlyph=[[-.244,.056],[-.050,.041],[.12,-.030]].filter(([x,y])=>{
   logo.localToWorld(work.set(x,y,.009));
   const hit=new Raycaster(eye,work.sub(eye).normalize()).intersectObject(object,true)
    .find(({object:o})=>o.isMesh&&seen(o));
   return hit?.object.material.color.getHex()===0x9de6cb;
  });
  assert(visibleGlyph.length>=2,`M# terminal's in-scene lettering is visible at ${w}×${h}`);
  // These rays hit each special model's front detail, rather than counting
  // a hit on the shared award plinth as visibility of the design itself.
  for(const [i,key,spots,expected] of [
   [5,"awards-vaultone-handwheel",[[0,0,.083],[.15,0,.062],[0,.15,.060]],[0x9caeb0,0xe5c07b]],
   [6,"awards-freshline-produce-tag",[[0,.012,.044],[.101,.049,.026],[-.104,-.036,.025]],[0x46685f,0xe2ca9a,0xb8c29a]],
  ]){
   const detail=exhibits[i].object.getObjectByName(key);
   const seenDetail=spots.filter(([x,y,z])=>{
    detail.localToWorld(work.set(x,y,z));
    const hit=new Raycaster(eye,work.sub(eye).normalize()).intersectObject(object,true)
     .find(({object:o})=>o.isMesh&&seen(o));
    return expected.includes(hit?.object.material.color.getHex());
   });
   assert(seenDetail.length>0,`${key} is visible at ${w}×${h}`);
  }
  for(const {object:item,anchor} of exhibits){
   const hit=[[0,0,0],[.091,-.13,0],[-.10,-.20,.047],[0,-.47,.18]].some(([x,y,z])=>{
    anchor.getWorldPosition(work).add(new Vector3(x,y,z));
    const ray=new Raycaster(eye,work.sub(eye).normalize());
    let hit=ray.intersectObject(object,true).find(({object:o})=>o.isMesh&&seen(o))?.object;
    while(hit&&hit!==item)hit=hit.parent;
    return !!hit;
   });
   assert(hit,`${item.name} is not covered at ${w}×${h}`);
  }
 }
 cabinet.setOpen(0);assert(seen(cabinet.roof));assert(exhibits.every(({object})=>!seen(object)));
});
