import {test} from "node:test";
import assert from "node:assert/strict";
import {Scene,PerspectiveCamera,Vector3} from "three";
import {island} from "../scenery.js";
import {arrivalPose,exhibitPose,placeKeeperOverlays,keeperMeowDelay} from "../navigation.js";

const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
test("the closer cottage camera leaves all three actual social plaques and chips visible",()=>{
 const scene=new Scene(),a=island(scene,6);
 const props=a.cabinet.furnish(4);a.cabinet.setOpen(1);scene.updateMatrixWorld(true);
 for(const [width,height] of [[1200,780],[390,844],[320,568],[667,375]]){
  const compact=width<661,cam=new PerspectiveCamera(55,width/height,.2,340);
  const eye=new Vector3(),look=new Vector3(),target=a.cabinet.focus.getWorldPosition(new Vector3());
  arrivalPose(a.center,a.dock,compact,eye,look);
  const normalEye=eye.clone(),normalLook=look.clone();
  exhibitPose(normalEye,normalLook,target,1,compact);
  exhibitPose(eye,look,target,1,compact,true);
  assert.ok(eye.distanceTo(look)<normalEye.distanceTo(normalLook)*.84);
  cam.position.copy(eye);cam.lookAt(look);cam.updateMatrixWorld(true);
  const project=v=>{v.project(cam);return {x:(v.x+1)*width/2,y:(1-v.y)*height/2};};
  const anchors=props.map(({anchor},i)=>({...project(anchor.getWorldPosition(new Vector3())),width:[0,77,59,72][i],height:26}));
  const faces=props.map(({plaque},i)=>{
   if(i===0)return null;
   assert.ok(plaque);
   const p=[[-.31,-.30],[-.31,.30],[.31,-.30],[.31,.30]].map(([x,y])=>project(plaque.localToWorld(new Vector3(x,y,.109))));
   return {left:Math.min(...p.map(t=>t.x)),right:Math.max(...p.map(t=>t.x)),top:Math.min(...p.map(t=>t.y)),bottom:Math.max(...p.map(t=>t.y))};
  });
  const {spots,bubble}=placeKeeperOverlays({anchors,faces,cat:anchors[0],width,height,blockers:[{left:0,right:width,top:0,bottom:compact?111:56}]});
  assert.equal(spots[0],null);
  assert.ok(spots.slice(1).every(Boolean),`missing chip at ${width}×${height} ${JSON.stringify(spots)}`);
  assert.ok(bubble,`missing meow at ${width}×${height}`);
  for(const [i,s] of spots.entries())if(s){
   const b={left:s.x-anchors[i].width/2,right:s.x+anchors[i].width/2,top:s.y-13,bottom:s.y+13};
   assert.ok(faces.filter(Boolean).every(f=>!overlap(b,f)),`chip covers logo at ${width}×${height}`);
   assert.ok(!overlap(b,{left:bubble.x-26,right:bubble.x+26,top:bubble.y-20,bottom:bubble.y+3}));
  }
 }
});
test("meow pauses vary without a click",()=>{
 assert.equal(keeperMeowDelay(()=>0),6500);
 assert.equal(keeperMeowDelay(()=>.7),11050);
 assert.equal(keeperMeowDelay(()=>1),13000);
});
