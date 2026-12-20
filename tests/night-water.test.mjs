import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Scene,SpotLight,Vector3} from 'three';
import {bankAngle,island,lighthouseAngle,lighthouseLamp,waterWake,boat} from '../scenery.js';

test('the lighthouse light starts at the island center and revolves',()=>{
 const scene=new Scene(),home=island(scene,6),beacon=lighthouseLamp(home);
 assert.equal(beacon.position.x,0);assert.equal(beacon.position.z,0);
 let spot;beacon.traverse(o=>{if(o instanceof SpotLight)spot=o});
 assert.ok(spot&&spot.target.parent===spot.parent&&spot.distance===34);
 const a=lighthouseAngle(0);
 for(const [time,quadrant] of [[6,1],[12,2],[18,3],[24,4]]){
  const expected=(a+quadrant*Math.PI/2)%(2*Math.PI);
  assert.ok(Math.abs(lighthouseAngle(time)-expected)<1e-8);
 }
});
test('boat settles into a small bank toward its turn and then levels off',()=>{
 const turn=(rate)=>{let a=0;for(let i=0;i<65;i++)a=bankAngle(a,rate,15,1/60);return a};
 const left=turn(2.23),right=turn(-2.23);
 assert.ok(left<-.24&&left>-.31&&right>0);assert.ok(Math.abs(left+right)<1e-8);
 let idle=0;for(let i=0;i<70;i++)idle=bankAngle(idle,2.23,0,1/60);assert.ok(Math.abs(idle)<.06);
 let a=left;for(let i=0;i<100;i++)a=bankAngle(a,0,15,1/60);assert.ok(Math.abs(a)<.001);
 const scene=new Scene(),v=boat(scene);assert.ok(v.children.some(o=>o.material&&!o.material.flatShading));
});
test('the wake persists along a traveled curve, then clears on a jump or timeout',()=>{
 const scene=new Scene(),trail=waterWake(scene), g=trail.mesh.geometry;
 for(let j=0;j<30;j++)trail.update(j*.06,{x:Math.sin(j*.12)*2,z:j*.45},j*.12,9,true);
 assert.ok(g.drawRange.count>50);
 const pos=g.getAttribute('position'), opacity=g.getAttribute('aFade');
 assert.ok(Math.abs(pos.getX(0)-pos.getX(12))>.1);
 assert.ok(opacity.getX(0)<opacity.getX((g.drawRange.count/18)*6));
 trail.update(1.9,{x:950,z:950},0,9,true);
 assert.equal(g.drawRange.count,0);
 trail.update(2,{x:950,z:951},0,9,true);assert.ok(g.drawRange.count>0);
 trail.update(6,{x:950,z:951},0,0,true);assert.equal(g.drawRange.count,0);
 trail.update(6.2,{x:950,z:951},0,0,false);assert.equal(trail.mesh.visible,false);
});

test('the inboard runabout keeps the original saffron-jacketed driver',()=>{
 const world=new Scene(),v=boat(world),facets=new Set();
 v.traverse(o=>facets.add(o.userData.facet));
 assert.ok(facets.has('burgundy-inboard-runabout')&&facets.has('original-saffron-driver'));
 assert.ok(v.getObjectByName('split-chrome-windscreen').material.transparent);
 assert.ok(!facets.has('ro-sculling-oar'));
});

test('older wake banks distort independently instead of mirroring the new foam',()=>{
 const scene=new Scene(),trail=waterWake(scene),g=trail.mesh.geometry;
 for(let j=0;j<30;j++)trail.update(j*.063,{x:0,z:j*.49},0,11,true,1);
 const a=g.getAttribute('aAge'),p=g.getAttribute('position'),uv=g.getAttribute('uv');
 const width=i=>Math.hypot(p.getX(i+1)-p.getX(i),p.getZ(i+1)-p.getZ(i));
 assert.ok(Math.abs(width(0)-width(4))>.025);
 assert.ok(a.getX(0)>a.getX(28*6));
 assert.ok(uv.getY(28*6)>uv.getY(0)+8);
 assert.ok(width(0)+width(4)>1.2*(width(28*6)+width(28*6+4)));
});

test('the inboard drive and swim-step mounts reach into the transom',()=>{
 const world=new Scene(),v=boat(world);
 v.updateWorldMatrix(true,true);
 const stern=v.getObjectByName("fitted-stern-hardware");
 const drive=new Box3().setFromObject(stern.getObjectByName("inboard-drive-mount"));
 const step=new Box3().setFromObject(stern.getObjectByName("stern-platform-braces"));
 assert.ok(drive.containsPoint(new Vector3(0,.23,-1.365)));
 assert.ok(step.containsPoint(new Vector3(.23,.235,-1.40)));
 assert.ok(drive.min.y<.06&&step.min.z<-1.59);
});
