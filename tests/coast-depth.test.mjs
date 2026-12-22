import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Raycaster,PerspectiveCamera,Scene,Vector3} from 'three';
import {arrivalPose,routeAround,waterLeg,shoreCameraRange,closestCameraShore} from '../navigation.js';
import {points,cherryColors,constrainToLagoon,island,lighthouseLamp,distantShore,batchStatic} from '../scenery.js';
import {waterHeight,seaVertexShader} from '../night.js';

test('sea keeps a gentle moving swell without large vertical peaks',()=>{
 const samples=[];for(let x=0;x<25;x++)for(let z=0;z<25;z++)samples.push(waterHeight(x,z,3));
 const height=Math.max(...samples)-Math.min(...samples);
 assert.ok(height>.31&&height<.55,height);
 assert.notEqual(waterHeight(1,2,0),waterHeight(1,2,2));
 assert.ok(seaVertexShader.includes('p.y+=seaHeight')&&seaVertexShader.includes('1.-mapMode'));
});
test('centered lighthouse tower and lamp use the raised scale',()=>{
 const scene=new Scene(),lighthouse=points[6];
 assert.ok(Math.hypot(...lighthouse)<=4);assert.ok(points.every((c,i)=>i===6||Math.hypot(...c)>11));
 const center=island(scene,6),light=lighthouseLamp(center);assert.ok(light.position.y>5.9);
 assert.equal(light.position.x,0);assert.equal(light.position.z,0);
});
test('the land camera looks down at 45 degrees into the island and includes its dock',()=>{
 for(const [ratio,mobile] of [[1440/900,false],[390/844,true],[320/740,true]])for(const [x,z] of [[0,3],[-23,15],[25,-9]]){
  const c=new Vector3(x,0,z),dock=new Vector3(x,0,z+8.3),cam=new PerspectiveCamera(55,ratio,.2,340),look=new Vector3();
  arrivalPose(c,dock,mobile,cam.position,look);cam.lookAt(look);cam.updateMatrixWorld();
  assert.ok(cam.position.y>20&&cam.position.z>dock.z&&Math.abs(look.z-c.z)<3);
  const dir=look.clone().sub(cam.position);
  assert.ok(Math.abs(-dir.y-Math.hypot(dir.x,dir.z))<1e-9);
  for(const p of [c,dock]){
   const q=p.clone().project(cam);assert.ok(Math.abs(q.x)<.8&&Math.abs(q.y)<.92,JSON.stringify(q));
  }
 }
});
test('all shores stop the boat and routes remain inside the new lagoon',()=>{
 for(const p of [[120,4],[-120,4],[0,120],[0,-120],[100,100],[-100,-100]]){
  const v=new Vector3(p[0],0,p[1]);assert.equal(constrainToLagoon(v),true);
  assert.ok(Math.abs(v.x)<=54.3&&Math.abs(v.z-4)<=59.7+.001);
 }
 const cs=points.map(([x,z])=>new Vector3(x,0,z)), docks=cs.map(c=>c.clone().add(new Vector3(0,0,8.3)));
 const spawn=new Vector3(11,0,47);
 for(const origin of [spawn,...docks])for(const goal of docks){
  const route=routeAround(origin,goal,cs);assert.ok(route.length);
  route.forEach((v,i)=>{assert.ok(waterLeg(i?route[i-1]:origin,v,cs));assert.equal(constrainToLagoon(v.clone()),false)});
 }
 const scene=new Scene();distantShore(scene);let meshes=0;scene.traverse(o=>{if(o.isMesh)meshes++});
 assert.ok(meshes>250);
 scene.traverse(o=>assert.ok(!['harbor-terrace','stone-stair'].includes(o.userData.facet)));
 batchStatic(scene);let colored=0;scene.traverse(o=>{if(o.isMesh&&o.material.vertexColors){assert.ok(o.geometry.getAttribute("color"));colored++}});
 assert.equal(colored,2);
});

test('cherry palettes appear in the island grove and distant shoreline batches',()=>{
 const hasBloom=(scene)=>{
  batchStatic(scene);
  const colors=new Set();scene.traverse(o=>{if(o.isMesh&&o.material.color)colors.add(o.material.color.getHex())});
  return cherryColors.every(c=>colors.has(c));
 };
 const garden=new Scene();island(garden,3);assert.ok(hasBloom(garden));
 const coast=new Scene();distantShore(coast);assert.ok(hasBloom(coast));
});

test('river islands have modeled stairs and distinct landmark silhouettes without moving docks',()=>{
 const scene=new Scene(),facets=[];
 for(let i=0;i<points.length;i++){
  const result=island(scene,i), kinds=[];
  result.object.traverse(o=>{
   if(o.userData.facet)kinds.push(o.userData.facet);
   if(o.userData.facet==='stone-stair')assert.ok(o.children.length>40);
  });
  facets.push(kinds);
  assert.deepEqual(result.dock.toArray(),[points[i][0],0,points[i][1]+8.3]);
  assert.ok(kinds.includes('stone-stair'));
  assert.ok(kinds.includes('japanese-jetty')&&kinds.includes('painted-island-ground'));
  assert.ok(kinds.includes(i===0?'playroom-casino':i===4?'case-studies-lab':i===3?'design-studio-villa':i===6?'keeper-cottage':i===5?'aviation-hangar':i===2?'mit-food-court-1':i===7?'deccan-headquarters':i===8?'oviya-lotus-pavilion':i===9?'scdev-techshila':i===10?'achievements':'frame-soundstage'));
 }
 assert.ok(facets[0].includes('playroom-marquee'));
 assert.ok(facets[0].includes('playroom-logo'));
 assert.ok(facets.slice(1).every(kinds=>!kinds.includes('playroom-logo')));
 assert.ok(facets[4].includes('case-studies-lab')&&!facets[4].includes('pagoda'));
 assert.ok(facets[6].includes('lighthouse'));
 assert.ok(facets.flat().includes('painted-foliage'));
});

test('island groves and coastal trees share the same planar painted canopy',()=>{
 const world=new Scene(), forms=new Set();
 for(let i=0;i<points.length;i++)island(world,i);
 distantShore(world);
 let count=0;
 world.traverse(o=>{
  if(o.userData.facet!=="painted-foliage")return;
  count++;
  forms.add(o.userData.treeForm);
  const canopy=o.children.filter(c=>c.userData.paintedCanopy);
  assert.equal(canopy.length,4);
  canopy.forEach(leaf=>{
   assert.equal(leaf.geometry.type,"BufferGeometry");
   assert.ok(leaf.material.isMeshBasicMaterial);
  });
 });
 for(const key of ["pine","blossom","broadleaf","slender"])assert.ok(forms.has(key));
 assert.ok(count>250);
});

test('narrow timber jetties leave the mooring target unchanged',()=>{
 const scene=new Scene();
 for(let i=0;i<points.length;i++){
  const {object,dock}=island(scene,i);
  let pier,ground;
  object.traverse(o=>{if(o.userData.facet==="japanese-jetty")pier=o;if(o.userData.facet==="painted-island-ground")ground=o});
  assert.ok(pier&&ground&&ground.material.isMeshBasicMaterial);
  object.updateWorldMatrix(true,true);
  const b=new Box3().setFromObject(pier);
  assert.ok(b.max.x-b.min.x<1.50);
  assert.ok(dock.z>b.max.z&&dock.z-b.max.z<1.1);
 }
});

test('waterfront buildings use terrain-fitted foundations and joined illustrated roofs',()=>{
 const world=new Scene();distantShore(world);world.updateMatrixWorld(true);
 let found=0;
 world.traverse(g=>{
  if(!g.userData.waterfrontGrounded)return;
  found++;
  const footing=g.getObjectByName("terrain-fitted-footing");
  const roof=g.getObjectByName("connected-roof");
  const wall=g.getObjectByName("painted-wall")??g.getObjectByName("pagoda-wall-course");
  assert.ok(footing&&roof&&wall);
  const slab=new Box3().setFromObject(footing),walls=new Box3().setFromObject(wall);
  const join=new Box3().setFromObject(roof.getObjectByName("roof-wall-collar"));
  assert.ok(join.intersectsBox(walls));
  assert.ok(slab.min.y<g.getWorldPosition(new Vector3()).y-.08);
  assert.ok(roof.getObjectByName("painted-roof-plane").material.isMeshBasicMaterial);
  assert.ok(roof.getObjectByName("roof-gable-join"));
 });
 assert.ok(found>=15);
});

test('the surrounding slopes have wooded cover and grounded homes on every side',()=>{
 const world=new Scene();distantShore(world);
 const cover=world.getObjectByName("wooded-shore-cover");assert.ok(cover);
 const sides=Array.from({length:4},()=>({trees:0,homes:0}));
 for(const o of cover.children){
  const {x,z}=o.position;
  assert.equal(constrainToLagoon(new Vector3(x,0,z)),true);
  const side=Math.abs(x)>Math.abs(z-4)?Number(x<0):2+Number(z<4);
  if(o.userData.facet==="painted-foliage")sides[side].trees++;
  else if(o.userData.facet==="machiya"){
   sides[side].homes++;
   assert.ok(o.userData.waterfrontGrounded&&o.getObjectByName("roof-wall-collar"));
  }
 }
 for(const {trees,homes} of sides){assert.ok(trees>=23,trees);assert.ok(homes>=4,homes);}
 batchStatic(world);
 assert.ok(world.children.filter(o=>o.isMesh).length<130);
});

test('the unframed Playroom logo fits the facade and stays visible from the landing view',()=>{
 const scene=new Scene(),{object,center,dock}=island(scene,0);
 let logo;
 object.traverse(o=>{if(o.userData.facet==='playroom-logo')logo=o;});
 assert.ok(logo&&logo.children.length===6&&logo.children.every(o=>o.geometry.type==='ShapeGeometry'));
 scene.updateMatrixWorld(true);
 const bounds=new Box3().setFromObject(logo);
 const base=logo.parent.getWorldPosition(new Vector3());
 assert.ok(bounds.min.y>base.y+2.2&&bounds.max.y<base.y+3.72);
 assert.ok(bounds.max.x-base.x<.7&&base.x-bounds.min.x<.7);
 const eye=new Vector3(),look=new Vector3(),cam=new PerspectiveCamera(55,390/844,.2,340);
 arrivalPose(center,dock,true,eye,look);
 cam.position.copy(eye);cam.lookAt(look);scene.updateMatrixWorld(true);cam.updateMatrixWorld();
 const mid=logo.getWorldPosition(new Vector3());
 const l=logo.localToWorld(new Vector3(-.54,0,.03)).project(cam),r=logo.localToWorld(new Vector3(.54,0,.03)).project(cam);
 const pixels=(r.x-l.x)*390/2;
 assert.ok(pixels>18&&pixels<36,pixels);
 const ray=new Raycaster(eye,mid.clone().sub(eye).normalize());
 const hits=ray.intersectObject(object,true);
 assert.ok(hits.length>0&&hits[0].object.parent===logo);
});

test('there is open chase-camera water between every pair of islands and at launch',()=>{
 const land=points.map(([x,z])=>({center:new Vector3(x,0,z)}));
 for(let i=0;i<land.length;i++)for(let j=0;j<i;j++){
  assert.ok(land[i].center.distanceTo(land[j].center)>2*shoreCameraRange+1);
  const mid=land[i].center.clone().lerp(land[j].center,.5);
  assert.equal(closestCameraShore([land[i],land[j]],mid),null);
 }
 assert.equal(closestCameraShore(land,new Vector3(11,0,47)),null);
});
