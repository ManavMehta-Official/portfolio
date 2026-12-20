import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene,SpotLight} from 'three';
import {bankAngle,moveScullingOar,island,lighthouseAngle,lighthouseLamp,waterWake,boat} from '../scenery.js';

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

test('cedar skiff keeps a separate animated oar and a woven-hat boatkeeper',()=>{
 const scene=new Scene(),v=boat(scene),facets=new Set();
 v.traverse(o=>facets.add(o.userData.facet));
 assert.ok(facets.has('wasen-skiff')&&facets.has('ro-sculling-oar')&&facets.has('woven-kasa'));
 const oar=v.userData.scull,steady=oar.rotation.clone();
 moveScullingOar(v,2,12,1/20,true);
 assert.deepEqual(oar.rotation.toArray(),steady.toArray());
 moveScullingOar(v,2,12,1/20,false);
 assert.notEqual(oar.rotation.y,steady.y);
 const pos=v.position.clone();
 for(let j=0;j<30;j++)moveScullingOar(v,2+j/60,0,1/60,false);
 assert.ok(Math.abs(oar.rotation.y)<.003);
 assert.deepEqual(v.position.toArray(),pos.toArray());
});
