import assert from "node:assert/strict";
import {test} from "node:test";
import {OrthographicCamera,Vector3} from "three";
import {fitIslandChart,placeChartLabels} from "../navigation.js";
import {points} from "../scenery.js";
import {projects} from "../projects.js";

test("portrait and wide charts keep all ten destinations in safe, non-overlapping hit regions",()=>{
 const islands=points.map(([x,z])=>({center:new Vector3(x,0,z)}));
 for(const [width,height] of [[320,568],[390,844],[667,530],[1024,768],[1440,900],[1920,700]]){
  const camera=new OrthographicCamera(-1,1,1,-1,.1,340);
  fitIslandChart(camera,islands,width/height);
  const pixels=width/(camera.right-camera.left);
  const angles=[2.64,-1.57,.18,2.87,1.38,.34,.40,-1.88,-1.27,1.95];
  const stops=islands.map(({center},i)=>{
   const p=center.clone().project(camera);
   return {x:(p.x+1)*width/2,y:(1-p.y)*height/2,width:Math.ceil(Math.max(64,projects[i][1].length*(width<660?6:8)+14)),height:44,rx:pixels*7.25,ry:pixels*5.95,preferred:angles[i]};
  });
  const {tags}=placeChartLabels({stops,width,height,top:height<640?59:84,bottom:height<640?73:84});
  assert.equal(tags.length,10);
  for(let i=0;i<tags.length;i++){
   const {x,y}=tags[i],w=stops[i].width,h=stops[i].height;
   assert(x-w/2>=4&&x+w/2<=width-4&&y-h/2>=57&&y+h/2<=height-71);
   for(let j=0;j<i;j++)assert(Math.abs(x-tags[j].x)>=(w+stops[j].width)/2||Math.abs(y-tags[j].y)>=(h+stops[j].height)/2,`touch targets overlap at ${width}x${height} (${i},${j})`);
  }
 }
});
