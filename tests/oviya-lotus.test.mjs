import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {Scene,Vector3,PerspectiveCamera,Raycaster,Box3} from "three";
import {island,points,islandCollision,batchStatic} from "../scenery.js";
import {arrivalPose,exhibitPose,planTourLeg,sidewaysMooring} from "../navigation.js";
import {projects} from "../projects.js";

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

test("the pink lotus opens in-world and exposes the craft exhibit at phone and desktop sizes",()=>{
 const scene=new Scene(),a=island(scene,8),{cabinet}=a;
 const shell=scene.getObjectByName("oviya-lotus-pavilion");
 assert(shell&&cabinet.petals.length>=16,"a full ring of petals is used at each tier");
 const size=new Box3().setFromObject(shell).getSize(new Vector3());
 assert(size.x>6&&size.y>3.8);
 const [craft]=cabinet.furnish(1);
 assert.equal(craft.object.name,"oviya-craft-display");
 cabinet.prepare();batchStatic(scene);
 const shown=o=>o?.visible&&(!o.parent||shown(o.parent));
 cabinet.setOpen(0);scene.updateMatrixWorld(true);assert(!shown(craft.object));
 const chosen=cabinet.bloom.find(({ring,angle})=>ring>=2&&Math.cos(angle)>.65).pivot;
 const tip=chosen.quaternion.clone();
 cabinet.setOpen(1);scene.updateMatrixWorld(true);assert(shown(craft.object));
 assert(chosen.quaternion.angleTo(tip)>.6);
 for(const [w,h] of [[320,568],[390,844],[1200,800]]){
  const eye=new Vector3(),look=new Vector3(),cam=new PerspectiveCamera(55,w/h,.2,340),phone=w<661;
  arrivalPose(a.center,a.dock,phone,eye,look);
  exhibitPose(eye,look,cabinet.focus.getWorldPosition(new Vector3()),1,phone);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld(true);
  const q=craft.anchor.getWorldPosition(new Vector3()).project(cam);
  assert(Math.abs(q.x)<.82&&Math.abs(q.y)<.82&&q.z<1);
  const target=craft.object.localToWorld(new Vector3(0,.46,.035));
  const ray=new Raycaster(eye,target.sub(eye).normalize());
  let hit=ray.intersectObject(a.object,true).find(h=>shown(h.object))?.object;
  while(hit&&hit!==craft.object)hit=hit.parent;
  assert(hit,`craft visible at ${w}×${h}`);
 }
 cabinet.setOpen(0);assert(!shown(craft.object));
 assert(chosen.quaternion.angleTo(tip)<1e-7);
});

test("the bloom is built in staggered radial tiers with a substantial silhouette from all sides",()=>{
 const scene=new Scene(),a=island(scene,8),{cabinet}=a;
 scene.updateMatrixWorld(true);
 const rings=new Set(cabinet.bloom.map(p=>p.ring));
 assert(rings.size>=3);
 for(const ring of rings){
  const angles=cabinet.bloom.filter(p=>p.ring===ring).map(p=>(p.angle+Math.PI*2)%(Math.PI*2)).sort((a,b)=>a-b);
  assert(angles.length>=5);
  assert(Math.max(...angles.map((x,i)=>((angles[(i+1)%angles.length]-x+Math.PI*2)%(Math.PI*2))))<Math.PI*.47);
 }
 const verts=[];
 for(const {pivot} of cabinet.bloom)pivot.traverse(mesh=>{
  const p=mesh.geometry?.getAttribute("position");if(!p)return;
  for(let i=0;i<p.count;i+=2)verts.push(new Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));
 });
 for(let j=0;j<8;j++){
  const theta=j*Math.PI/4,side=new Vector3(Math.cos(theta),0,-Math.sin(theta));
  const eligible=verts.filter(v=>v.y>2.75&&v.y<5.1);
  const xs=eligible.map(v=>v.clone().sub(a.center).dot(side));
  assert(Math.max(...xs)-Math.min(...xs)>4.6,`thick petal silhouette at ${j*45}°`);
 }
});
