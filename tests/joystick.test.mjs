import {test} from "node:test";
import assert from "node:assert/strict";
import {joystickInput} from "../navigation.js";

test("the stick has a dead zone and returns neutral input at the center",()=>{
 assert.deepEqual(joystickInput(0,0,30),{x:0,y:0,steer:0,drive:0});
 const a=joystickInput(2,1,30);
 assert.ok(a.steer===0&&a.drive===0);
});
test("the stick controls forward, reverse and left/right without discrete steps",()=>{
 assert.equal(joystickInput(0,-45,30).drive,1);
 assert.equal(joystickInput(0,45,30).drive,-1);
 assert.equal(joystickInput(-35,0,30).steer,-1);
 const mid=joystickInput(0,-18,30);
 assert.ok(mid.drive>.4&&mid.drive<.7);
});
test("diagonal thumb travel and steering are clamped to a circle",()=>{
 const a=joystickInput(50,-50,30);
 assert.ok(Math.abs(Math.hypot(a.x,a.y)-30)<1e-9);
 assert.ok(Math.abs(Math.hypot(a.steer,a.drive)-1)<1e-9);
 assert.ok(a.steer>0&&a.drive>0);
});
