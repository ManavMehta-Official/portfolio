import {test} from "node:test";
import assert from "node:assert/strict";
import {islandCueIndex,islandCueBearing,placeIslandCue,shoreCameraRange} from "../navigation.js";

const land=[{center:{x:0,z:0}},{center:{x:32,z:0}}];
test("a single cue appears near the shore-camera threshold and clears offshore",()=>{
 assert.equal(islandCueIndex(land,{x:0,z:39}),-1);
 assert.equal(islandCueIndex(land,{x:0,z:shoreCameraRange+3.2}),0);
 assert.equal(islandCueIndex(land,{x:28,z:8}),1);
 assert.equal(islandCueIndex(land,{x:18,z:0},0),1);
 assert.equal(islandCueIndex(land,{x:0,z:18.7},0),0);
 assert.equal(islandCueIndex(land,{x:0,z:19.4},0),-1);
});
test("cue bearing follows the camera for ahead, port, starboard and astern",()=>{
 const boat={x:0,z:0},forward={x:0,z:-1};
 assert.equal(islandCueBearing(boat,{x:0,z:-10},forward),0);
 assert.equal(islandCueBearing(boat,{x:10,z:0},forward),Math.PI/2);
 assert.equal(islandCueBearing(boat,{x:-10,z:0},forward),-Math.PI/2);
 assert.equal(Math.abs(islandCueBearing(boat,{x:0,z:10},forward)),Math.PI);
 assert.equal(islandCueBearing(boat,{x:0,z:-10},{x:1,z:0}),-Math.PI/2);
});

const frame={facing:true,bearing:0,width:950,height:700,top:66,bottom:648,labelWidth:142,labelHeight:20};
test("on-screen names sit 12px above the island roof rather than at a HUD edge",()=>{
 assert.deepEqual(placeIslandCue({...frame,roofX:525,roofY:282}),{x:525,y:260});
 assert.deepEqual(placeIslandCue({...frame,roofX:470,roofY:355}),{x:470,y:333});
});
test("offscreen and astern names stay readable without overlapping the arrival card",()=>{
 assert.deepEqual(placeIslandCue({...frame,roofX:1100,roofY:-90}),{x:867,y:76});
 const astern=placeIslandCue({...frame,facing:false,bearing:Math.PI});
 assert.ok(Math.abs(astern.x-475)<1e-8);assert.equal(astern.y,638);
 assert.equal(placeIslandCue({...frame,roofX:190,roofY:560,blocker:{left:18,right:350,top:500,bottom:670}}).y,482);
});
