import {test} from "node:test";
import assert from "node:assert/strict";
import {islandCueIndex,islandCueBearing,shoreCameraRange} from "../navigation.js";

const land=[{center:{x:0,z:0}},{center:{x:32,z:0}}];
test("a single cue appears near the shore-camera threshold and clears offshore",()=>{
 assert.equal(islandCueIndex(land,{x:0,z:39}),-1);
 assert.equal(islandCueIndex(land,{x:0,z:shoreCameraRange+1.1}),0);
 assert.equal(islandCueIndex(land,{x:28,z:8}),1);
 assert.equal(islandCueIndex(land,{x:0,z:16},0),0);
 assert.equal(islandCueIndex(land,{x:0,z:17},0),-1);
});
test("cue bearing follows the camera for ahead, port, starboard and astern",()=>{
 const boat={x:0,z:0},forward={x:0,z:-1};
 assert.equal(islandCueBearing(boat,{x:0,z:-10},forward),0);
 assert.equal(islandCueBearing(boat,{x:10,z:0},forward),Math.PI/2);
 assert.equal(islandCueBearing(boat,{x:-10,z:0},forward),-Math.PI/2);
 assert.equal(Math.abs(islandCueBearing(boat,{x:0,z:10},forward)),Math.PI);
 assert.equal(islandCueBearing(boat,{x:0,z:-10},{x:1,z:0}),-Math.PI/2);
});
