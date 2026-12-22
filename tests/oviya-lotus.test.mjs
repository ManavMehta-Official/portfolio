import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {Scene,Vector3,PerspectiveCamera,Raycaster,Box3} from "three";
import {island,points,islandCollision,batchStatic} from "../scenery.js";
import {arrivalPose,exhibitPose,galleryFootprints,placeGalleryPills,planTourLeg,sidewaysMooring} from "../navigation.js";
import {projects,oviyaCollections} from "../projects.js";

test("House of Oviya is the ninth stop, with a petal-shaped shore and a working route",()=>{
 const i=projects.findIndex(([id])=>id==="oviya");
 assert.equal(i,8);assert.equal(projects.length,points.length);
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const card=html.match(/<article id="oviya"[\s\S]*?<\/article>/)?.[0];
 assert.match(card,/<h3>House of Oviya<\/h3>/);
 assert.doesNotMatch(card,/github\.com|data:image/);
 const shores=points.map((_,j)=>islandCollision(j)), {contours,x,z}=shores[i];
 assert.equal(contours[0].length,96);
 const r=k=>Math.hypot(contours[0][k][0]-x,(contours[0][k][1]-z)/.8);
 assert(r(72)>r(77)+1.15,"center petal tapers back to a valley");
 assert(r(94)>r(4)+1.8,"the side petal is reflected in the collision shape");
 const [dx,dz]=points[7],start=sidewaysMooring(new Vector3(dx,0,dz+8.3),1);
 assert(planTourLeg(start.position,new Vector3(x,0,z+8.3),shores,start.heading)?.samples.length>1);
});

test("the pink lotus opens in-world and exposes all five clickable craft exhibits at phone and desktop sizes",()=>{
 const scene=new Scene(),a=island(scene,8),{cabinet}=a;
 const shell=scene.getObjectByName("oviya-lotus-pavilion");
 assert(shell&&cabinet.petals.length>=16,"a full ring of petals is used at each tier");
 const size=new Box3().setFromObject(shell).getSize(new Vector3());
 assert(size.x>6&&size.y>3.8);
 const crafts=cabinet.furnish();
 assert.equal(crafts.length,oviyaCollections.length);
 crafts.forEach(({object},i)=>{
  assert.equal(object.userData.exhibitIndex,i);
  assert.equal(object.name,"oviya-"+oviyaCollections[i].slug+"-display");
  assert.equal(new URL(oviyaCollections[i].href).searchParams.get("category"),oviyaCollections[i].slug);
 });
 cabinet.prepare();batchStatic(scene);
 const shown=o=>o?.visible&&(!o.parent||shown(o.parent));
 cabinet.setOpen(0);scene.updateMatrixWorld(true);assert(crafts.every(({object})=>!shown(object)));
 const chosen=shell.lotus.crown;
 const tip=chosen.quaternion.clone();
 cabinet.setOpen(1);scene.updateMatrixWorld(true);assert(crafts.every(({object})=>shown(object)));
 assert(chosen.quaternion.angleTo(tip)>.6);
 for(const [w,h] of [[320,568],[390,844],[667,420],[1024,600],[1440,900],[1920,1080]]){
  const eye=new Vector3(),look=new Vector3(),cam=new PerspectiveCamera(55,w/h,.2,340),phone=w<661;
  arrivalPose(a.center,a.dock,phone,eye,look);
  const target=cabinet.focus.getWorldPosition(new Vector3());
  const formerEye=eye.clone(),formerLook=look.clone();
  exhibitPose(formerEye,formerLook,target,1,phone);
  exhibitPose(eye,look,target,1,phone,false,true);
  assert(eye.distanceTo(look)<formerEye.distanceTo(formerLook), "the lotus uses a closer camera");
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld(true);
  const art=galleryFootprints(crafts,cam,w,h);
  const controls=[
   {left:0,top:0,right:w,bottom:phone?64:75},
   phone?{left:14,top:h-83,right:w-14,bottom:h-18}:{left:Math.max(16,w*.04),top:h-(h<500?128:168),right:Math.max(16,w*.04)+(h<500?585:350),bottom:h-16}
  ];
  const pins=crafts.map(({anchor},i)=>{
   const q=anchor.getWorldPosition(new Vector3()).project(cam);
   return {x:(q.x+1)*w/2,y:(1-q.y)*h/2,width:[109,101,79,67,139][i],height:26};
  });
  const pills=placeGalleryPills(pins,art,w,h,controls);
  assert.equal(pills.filter(Boolean).length,5, "all labels visible at "+w+"×"+h);
  const touch=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  const used=[];
  pills.forEach((p,i)=>{
   const a=pins[i],r={left:p.x-a.width/2,right:p.x+a.width/2,top:p.y-a.height/2,bottom:p.y+a.height/2};
   assert(![...art,...controls,...used].some(o=>touch(o,r)), "label stays clear at "+w+"×"+h);
   assert(r.left>=6&&r.right<=w-6&&r.top>=6&&r.bottom<=h-6);
   used.push(r);
  });
  assert(art.every(r=>r.left>0&&r.right<w&&r.top>0&&r.bottom<h), "crafts stay in frame at "+w+"×"+h);
  crafts.forEach(craft=>{
   const pick=craft.anchor.getWorldPosition(new Vector3());
   const q=pick.clone().project(cam);
   assert(Math.abs(q.x)<.93&&Math.abs(q.y)<.94&&q.z<1,`${craft.object.name} is on screen at ${w}×${h}`);
   const found=[0,-.156,.156].some(dx=>{
    const target=craft.anchor.localToWorld(new Vector3(dx,0,0));
    const ray=new Raycaster(eye,target.sub(eye).normalize());
    let hit=ray.intersectObject(a.object,true).find(h=>shown(h.object))?.object;
    while(hit&&hit!==craft.object)hit=hit.parent;
    return Boolean(hit);
   });
   assert(found,`${craft.object.name} is selectable at ${w}×${h}`);
  });
 }
 cabinet.setOpen(0);assert(crafts.every(({object})=>!shown(object)));
 assert(chosen.quaternion.angleTo(tip)<1e-7);
});

test("the original logo profile is backed by rounded lotus petals around the sides and rear",()=>{
 const scene=new Scene(),a=island(scene,8),{cabinet}=a;
 scene.updateMatrixWorld(true);
 const crown=scene.getObjectByName("oviya-heart-crown");
 assert(crown&&scene.getObjectByName("oviya-pink-heart")&&scene.getObjectByName("oviya-lower-teardrop"));
 const rings=new Set(cabinet.bloom.map(p=>p.ring));
 assert.equal(rings.size,3);
 for(const ring of rings){
  const angles=cabinet.bloom.filter(p=>p.ring===ring).map(p=>p.angle).sort((a,b)=>a-b);
  assert(angles.length>=5);
  assert(angles[0]<1.3&&angles.at(-1)>5.0);
  assert(angles.slice(1).every((angle,i)=>angle-angles[i]<1.1));
 }
 for(const yaw of [Math.PI/2,Math.PI*.75,Math.PI,Math.PI*1.25,Math.PI*1.5]){
  const eye=a.center.clone().add(new Vector3(Math.sin(yaw)*16,5.5,Math.cos(yaw)*16));
  const camera=new PerspectiveCamera(40,1,.2,100),look=a.center.clone().add(new Vector3(0,2.9,-.4));
  camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld();
  const hits=new Set();
  for(let i=0;i<9;i++)for(let j=0;j<8;j++){
   const ray=new Raycaster();ray.setFromCamera({x:(i-4)*.082,y:(j-3)*.08},camera);
   const hit=ray.intersectObject(scene.getObjectByName("oviya-lotus-pavilion"),true)[0]?.object;
   if(hit&&/oviya-(outer|middle|bud)-petal/.test(hit.name))hits.add(hit.name);
  }
  assert(hits.size>=2,`cupped petals visible at ${Math.round(yaw*180/Math.PI)}°`);
 }
});
