import {test} from "node:test";
import assert from "node:assert/strict";
import {placeExhibitPills} from "../navigation.js";

function labeled(centers,widths){return centers.map(([x,y],i)=>({x,y,width:widths[i],height:26}));}
function verify(anchors,frameW,frameH,blockers){
 const placed=placeExhibitPills(anchors,frameW,frameH,blockers);
 assert.ok(placed.every(Boolean),"all six artwork labels have positions");
 const bounds=placed.map((p,i)=>({left:p.x-anchors[i].width/2,right:p.x+anchors[i].width/2,top:p.y-13,bottom:p.y+13}));
 const hit=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 bounds.forEach((a,i)=>{
  assert.ok(a.left>=0&&a.top>=0&&a.right<=frameW&&a.bottom<=frameH);
  assert.ok(!blockers.some(b=>hit(a,b)));
  assert.ok(!bounds.slice(0,i).some(b=>hit(a,b)));
 });
 assert.deepEqual(placed,placeExhibitPills(anchors,frameW,frameH,blockers),"same anchors do not move");
 return placed;
}

test("a crowded desktop Studio row keeps its middle label and links it to its own anchor",()=>{
 const a=labeled([[562,260],[670,287],[778,282],[580,173],[680,181],[791,193]],[96,65,98,98,118,108]);
 const p=verify(a,1152,650,[{left:0,right:1152,top:0,bottom:61},{left:25,right:445,top:375,bottom:630}]);
 assert.ok(p[4].shifted||p[3].shifted,"rear labels move only enough to clear each other");
});
test("narrow gallery badges fit above the scrollable card and keep all six targets",()=>{
 verify(labeled([[103,294],[157,302],[204,300],[109,249],[163,249],[227,255]],[74,47,76,80,82,87]),
  320,568,[{left:0,right:320,top:0,bottom:54},{left:16,right:304,top:303,bottom:549}]);
});
