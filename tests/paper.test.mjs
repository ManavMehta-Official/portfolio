import {test} from "node:test";
import assert from "node:assert/strict";
import {Scene,PerspectiveCamera,Vector3} from "three";
import {points} from "../scenery.js";
import {paintedHarbor,paperBoat,poseBoat,boatFrame,paintRoom} from "../paper.js";
const nop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:nop}),createLinearGradient:()=>({addColorStop:nop})},{get:(o,k)=>o[k]??nop});
globalThis.Path2D=class {};
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>ctx})};
test("the painted Japanese islands use only sprite art and flat ground planes",()=>{
 const scene=new Scene, model=paintedHarbor(scene,points);
 assert.equal(model.land.length,7);
 model.land.forEach(({object,dock,center},i)=>{
  assert.ok(object.isSprite);
  assert.deepEqual(center.toArray(),[points[i][0],0,points[i][1]]);
  assert.deepEqual(dock.toArray(),[points[i][0],0,points[i][1]+8.3]);
 });
 scene.traverse(o=>{if(o.isMesh)assert.equal(o.geometry.type,"PlaneGeometry");});
 model.tick(0,0,true);assert.ok(model.art.every(o=>!o.visible));assert.ok(model.groundQuads.every(o=>o.visible));
 model.tick(1,38,false);assert.ok(model.art.every(o=>o.visible));
});
test("the steering sprite wraps smoothly across the frame index seam",()=>{
 assert.equal(boatFrame(0),boatFrame(Math.PI*2));assert.equal(boatFrame(-.23),31);
 const world=new Scene(),boat=paperBoat(world),view=new PerspectiveCamera();
 const orig=boat.material.map;view.position.set(0,3,-9);poseBoat(boat,view,Math.PI*.51,.2,1,false);
 assert.ok(boat.isSprite);assert.notEqual(boat.material.map,orig);assert.ok(boat.material.rotation<0);
 poseBoat(boat,view,Math.PI*.51,0,0,true);assert.ok(boat.material.color.b>boat.material.color.r);
});
test("project exhibitions paint onto a flat canvas, independent of WebGL",()=>{
 const canvas=document.createElement("canvas");
 paintRoom(canvas,6,[["GitHub","https://example.com"]]);assert.equal(canvas.width,1100);assert.equal(canvas.height,620);
});
