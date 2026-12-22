import {test} from "node:test";
import assert from "node:assert/strict";
import {placeExhibitPills} from "../navigation.js";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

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

function pinHarness({home=false,reduced=false}={}){
 const source=readFileSync(new URL("../main.js",import.meta.url),"utf8");
 const block=source.slice(source.indexOf(" function updateKeeperMeow("),source.indexOf(" function startGuidedTour()"));
 const button={hidden:true,offsetWidth:62,offsetHeight:26,style:{}},leader={style:{},setAttribute(){}};
 const openBuilding={progress:0,closing:false,pinsLayout:-1,isHome:home,
  buttons:[button],leaders:[leader],props:[{anchor:{getWorldPosition(out){out.x=state.x;return out;}}}],
  nextMeow:2500,meowUntil:0};
 const rect={left:0,top:0,right:900,bottom:620},bound={getBoundingClientRect:()=>rect};
 const camera={},state={x:0,solved:0,settled:false,revealWrites:0};
 const layout=(anchors)=>{
  state.solved++;
  return [{x:anchors[0].x,y:anchors[0].y,shifted:false}];
 };
 const sandbox={camera,openBuilding,mode:"room",exhibitLayout:0,exhibitLayoutAt:0,
  exhibitPins:{hasAttribute(){return state.revealWrites>0},setAttribute(){state.revealWrites++}},
  panelMotion:null,dialog:{open:false},directory:{open:false},meow:{hidden:true,style:{}},
  camPos:{equals:()=>state.settled},focus:{equals:()=>state.settled},camGoal:{},lookGoal:{},reduced,
  world:{clientWidth:900,clientHeight:620,...bound},header:bound,islandPanel:bound,
  work:{x:0,y:0,z:0,project(){return this;}},
  placeExhibitPills:layout,
  placeKeeperOverlays:({anchors})=>({spots:layout(anchors),bubble:{x:100,y:80}}),
  keeperMeowDelay:()=>7300};
 const place=runInNewContext(block+"\npositionExhibits",sandbox);
 return {state,sandbox,button,openBuilding,frame:now=>place(camera,now)};
}

test("room labels reveal together after camera and fold settle, then stay put until a real resize",()=>{
 const {frame,state,openBuilding,button,sandbox}=pinHarness();
 state.settled=false;openBuilding.progress=.94;frame(940);
 assert.equal(button.hidden,true);assert.equal(state.solved,0);
 openBuilding.progress=1;frame(1100);
 assert.equal(button.hidden,true);assert.equal(state.solved,0);
 state.settled=true;sandbox.panelMotion={};frame(1200);
 assert.equal(button.hidden,true);assert.equal(state.solved,0);
 sandbox.panelMotion=null;frame(1230);
 assert.equal(button.hidden,false);assert.equal(state.solved,1);
 assert.equal(button.style.left,"450px");
 state.x=.18;frame(1260);frame(1950);
 assert.equal(button.style.left,"450px");assert.equal(state.solved,1);
 sandbox.world.clientWidth=390;sandbox.exhibitLayout++;sandbox.exhibitLayoutAt=2000;
 frame(2050);
 assert.equal(state.solved,1);
 frame(2110);
 assert.equal(state.solved,2);assert.notEqual(button.style.left,"450px");
 frame(2300);assert.equal(state.solved,2);assert.equal(state.revealWrites,1);
});

test("reduced motion reveals at once and the keeper's meow never moves the profile pins",()=>{
 const {frame,state,openBuilding,button,sandbox}=pinHarness({home:true,reduced:true});
 openBuilding.progress=1;state.settled=true;frame(0);
 assert.equal(button.hidden,false);assert.equal(state.solved,1);assert.equal(sandbox.meow.hidden,true);
 frame(2500);assert.equal(sandbox.meow.hidden,false);assert.equal(state.solved,1);
 frame(4800);assert.equal(sandbox.meow.hidden,true);assert.equal(state.solved,1);
 assert.equal(button.style.left,"450px");
});

test("settled exhibit labels fade in without changing their coordinates",()=>{
 const main=readFileSync(new URL("../main.js",import.meta.url),"utf8");
 const css=readFileSync(new URL("../style.css",import.meta.url),"utf8");
 assert.match(main,/exhibitPins\.removeAttribute\("data-revealed"\)[\s\S]*?openBuilding=open/);
 assert.match(main,/o\.pinsLayout=exhibitLayout;[\s\S]*?exhibitPins\.setAttribute\("data-revealed",""\)/);
 assert.match(css,/@keyframes exhibit-pills-in\{from\{opacity:0\}to\{opacity:1\}\}/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\s*#exhibit-pins\[data-revealed\]\{animation:none\}/);
});
