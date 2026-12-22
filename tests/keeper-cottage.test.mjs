import assert from "node:assert/strict";
import {test} from "node:test";
import {Scene,PerspectiveCamera,Vector3,Raycaster,Box3} from "three";
import {island,lighthouseLamp,batchStatic} from "../scenery.js";
import {arrivalPose,exhibitPose,placeExhibitPills} from "../navigation.js";

test("Keeper's cottage uses four outward folding walls and carries four directly selectable props",()=>{
 const scene=new Scene(),a=island(scene,6),c=a.cabinet;
 const lamp=lighthouseLamp(a);assert.ok(lamp.position.y>5.9);assert.equal(lamp.userData.shaft.name,"lighthouse-golden-beam");
 const props=c.furnish(4);assert.deepEqual(props.map(p=>p.object.name),["keeper-ginger-cat","keeper-twitter","keeper-github","keeper-linkedin"]);
 assert.equal(c.walls.length,4);
 const home=c.walls[0].parent;
 const base=a.object.getObjectByName("keeper-stone-footing");
 assert.ok(base);
 const length=base.localToWorld(new Vector3(-1.77,0,0)).distanceTo(base.localToWorld(new Vector3(1.77,0,0)));
 assert.ok(length>=3.5&&length<=3.65,`the closed foundation stays at its original width, got ${length}`);
 const depth=base.localToWorld(new Vector3(0,0,-1.20)).distanceTo(base.localToWorld(new Vector3(0,0,1.20)));
 assert.ok(depth>3.65&&depth<3.8,`the foundation extends front to back, got ${depth}`);
 const roofTop=new Box3().setFromObject(c.roof).max.y;
 assert.ok(roofTop>3.9&&roofTop<4.07,"the single-storey cottage keeps its original roof height");
 scene.updateMatrixWorld(true);
 const terrain=[];
 a.object.traverse(o=>{if(o.userData.facet?.startsWith("painted-island-"))terrain.push(o)});
 const groundRay=new Raycaster();
 for(const x of [-1.81,0,1.81])for(const z of [-1.19,0,1.19]){
  const p=home.localToWorld(new Vector3(x,0,z));
  groundRay.set(new Vector3(p.x,12,p.z),new Vector3(0,-1,0));
  assert.ok(groundRay.intersectObjects(terrain)[0]?.point.y>.44,"the whole cottage footprint stays on the island");
 }



 c.prepare();batchStatic(scene);
 for(const u of [0,.21,.50,1,0]){
  c.setOpen(u);scene.updateMatrixWorld(true);
  assert.equal(c.roof.visible,u<.46);
  assert.equal(props[0].object.parent.visible,u>.22);
  for(const wall of c.walls){
   const {axis,dir,start}=wall.userData.fold;
   assert.ok(wall.children.some(o=>o.isMesh));
   const angle=wall.rotation[axis]*dir;
   for(const across of [-1,-.5,0,.5,1])for(const y of [0,.45,.90,1.35,1.55]){
    const p=wall.localToWorld(new Vector3(axis==="x"?across*1.82:0,y,axis==="z"?across*1.18:0));
    assert.ok(Math.hypot(p.x-a.center.x,p.z-a.center.z)>1.27,"outward wings stay clear of lighthouse");
   }
   if(u<=start)assert.equal(Math.abs(angle),0);
   else if(u===1){
    const p=home.worldToLocal(wall.getWorldPosition(new Vector3())),t=home.worldToLocal(wall.localToWorld(new Vector3(0,1,0))).sub(p);
    assert.ok(Math.abs(angle-Math.PI/2)<1e-9);
    assert.ok(t.x*Math.sign(wall.position.x)+t.z*Math.sign(wall.position.z)>.99);
   }else assert.ok(angle>0&&angle<Math.PI/2);
  }
 }
 c.setOpen(1);scene.updateMatrixWorld(true);
 const ray=new Raycaster();
 for(const [w,h] of [[1200,800],[390,844],[320,568],[667,420]]){
  const phone=w<661,cam=new PerspectiveCamera(55,w/h,.2,340),eye=new Vector3(),look=new Vector3();
  arrivalPose(a.center,a.dock,phone,eye,look);
  exhibitPose(eye,look,c.focus.getWorldPosition(new Vector3()),1,phone);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  const labels=[];
  for(const [i,{object,anchor}] of props.entries()){
   const q=anchor.getWorldPosition(new Vector3()).project(cam);
   assert.ok(Math.abs(q.x)<.9&&Math.abs(q.y)<.82&&q.z<1,JSON.stringify({w,h,i,q}));
   labels.push([Math.round((q.x+1)*w/2),Math.round((1-q.y)*h/2)]);
   const local=i===0?new Vector3(-.141,.342,.260):new Vector3(0,.51,.10);
   ray.set(eye,object.localToWorld(local).sub(eye).normalize());
   const hits=ray.intersectObject(a.object,true);
   const rendered=o=>o.visible&&(!o.parent||rendered(o.parent));
   const hit=hits.find(h=>h.object.isMesh&&rendered(h.object));
   let direct=false;for(let o=hit?.object;o;o=o.parent)if(o===object)direct=true;
   assert.ok(direct,JSON.stringify({w,h,i,target:object.name,hit:hit?.point,color:hit?.object.material?.color?.getHex()}));
  }
  const widths=w<661?[43,52,51,61]:[56,68,61,74];
  const placed=placeExhibitPills(labels.map(([x,y],i)=>({x,y,width:widths[i],height:27})),w,h,[{left:0,right:w,top:0,bottom:112}]);
  assert.ok(placed.every(Boolean),`missing badge at ${w}x${h}`);
  
 }
});

test("the ginger cat has a compact loaf pose, stays on the red cushion, and has a readable cat face",()=>{
 const scene=new Scene(),a=island(scene,6),c=a.cabinet;
 c.prepare();batchStatic(scene);
 const [{object,anchor}]=c.furnish(4);c.setOpen(1);scene.updateMatrixWorld(true);
 const head=object.getObjectByName("keeper-cat-head"),body=object.getObjectByName("keeper-cat-body");
 assert.ok(head&&body);
 const faceBounds=new Box3().setFromObject(head,true),bodyBounds=new Box3().setFromObject(body,true);
 const faceWidth=faceBounds.getSize(new Vector3()).x,bodyWidth=bodyBounds.getSize(new Vector3()).x;
 assert.ok(faceWidth>.30&&faceWidth<bodyWidth*.77,`head width ${faceWidth} vs seated body ${bodyWidth}`);
 assert.ok(head.getObjectByName("keeper-cat-ear-left")&&head.getObjectByName("keeper-cat-ear-right"),"two small pointed ears define the silhouette");
 const tailTip=body.getObjectByName("keeper-cat-tail-tip");assert.ok(tailTip&&tailTip.position.y<.19,"the tail curls low against the cushion");
 const cushionTop=object.localToWorld(new Vector3(0,.134,0)).y;
 assert.ok(bodyBounds.min.y<=cushionTop+.004&&bodyBounds.min.y>=cushionTop-.055,"paws meet cushion without floating");
 assert.ok(anchor.getWorldPosition(new Vector3()).y>faceBounds.max.y+.055,"meow remains above the complete head");
 const seen=o=>o?.visible&&(!o.parent||seen(o.parent)),lens=new Raycaster();
 for(const [w,h] of [[320,568],[390,844],[667,420],[1200,800]]){
  const phone=w<661,eye=new Vector3(),look=new Vector3(),cam=new PerspectiveCamera(55,w/h,.2,340);
  arrivalPose(a.center,a.dock,phone,eye,look);
  exhibitPose(eye,look,c.focus.getWorldPosition(new Vector3()),1,phone,true);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld();
  const face=head.localToWorld(new Vector3(0,-.005,.140));
  const q=face.clone().project(cam);assert.ok(Math.abs(q.x)<.9&&Math.abs(q.y)<.87&&q.z<1);
  lens.set(eye,face.sub(eye).normalize());
  const hits=lens.intersectObject(a.object,true);
  let mesh=hits.find(h=>h.object.isMesh&&seen(h.object))?.object;
  while(mesh&&mesh!==head)mesh=mesh.parent;
  assert.ok(mesh,`face visible at ${w}×${h}`);
 }
});
