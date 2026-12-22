import {test} from "node:test";
import assert from "node:assert/strict";
import {nearbyIslandIndex} from "../navigation.js";

const land=[{center:{x:0,z:0}},{center:{x:24,z:0}}];

test("a nearby island is found from the front, back, and both sides",()=>{
 for(const [x,z] of [[-10,0],[10,0],[0,10],[0,-10],[7,7],[-7,-7]]){
  assert.equal(nearbyIslandIndex(land,{x,z}),0);
 }
 assert.equal(nearbyIslandIndex(land,{x:0,z:14}),-1);
 assert.equal(nearbyIslandIndex(land,{x:24,z:10}),1);
});

test("a card stays stable at the boundary and a departed island can be skipped",()=>{
 const boat={x:12.5,z:0};
 assert.equal(nearbyIslandIndex(land,boat),1);
 assert.equal(nearbyIslandIndex(land,boat,0),0);
 assert.equal(nearbyIslandIndex(land,boat,0,0),1);
 assert.equal(nearbyIslandIndex(land,{x:0,z:10},-1,0),-1);
 assert.equal(nearbyIslandIndex(land,{x:0,z:13.1},0),-1);
});
