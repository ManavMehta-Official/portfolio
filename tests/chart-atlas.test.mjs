import assert from "node:assert/strict";
import {test} from "node:test";
import {OrthographicCamera,Vector3} from "three";
import {fitIslandChart,placeChartLabels} from "../navigation.js";
import {points} from "../scenery.js";
import {projects,chartGroups} from "../projects.js";
import {readFileSync} from "node:fs";

test("portrait and wide charts keep all eleven destinations in safe, non-overlapping hit regions",()=>{
 const islands=points.map(([x,z])=>({center:new Vector3(x,0,z)}));
 for(const [width,height] of [[320,568],[390,844],[667,530],[1024,768],[1440,900],[1920,700]]){
  const camera=new OrthographicCamera(-1,1,1,-1,.1,340);
  fitIslandChart(camera,islands,width/height,islands[6].center);
  const light=islands[6].center.clone().project(camera);assert(Math.abs(light.x)<1e-9&&Math.abs(light.y)<1e-9);
  const pixels=width/(camera.right-camera.left);
  const angles=[2.64,.24,2.87,-.40,1.38,.34,1.57,-1.60,-.04,2.13,.83];
  const stops=islands.map(({center},i)=>{
   const p=center.clone().project(camera);
   return {x:(p.x+1)*width/2,y:(1-p.y)*height/2,width:Math.ceil(Math.max(64,projects[i][1].length*(width<660?6:8)+14+(i%2===0?21:0))),height:44,rx:pixels*7.25,ry:pixels*5.95,preferred:angles[i]};
  });
  const size=width<660?13:Math.min(43,width*.0288,height*.047);
  const regions=chartGroups.map(({id,x,z})=>{
   const p=new Vector3(x,0,z).project(camera);
   return {x:(p.x+1)*width/2,y:(1-p.y)*height/2,width:size*5.1,height:size*1.9,priority:id==="products"?1:0};
  });
  const {tags,labels}=placeChartLabels({stops,regions,width,height,top:height<640?59:84,bottom:height<640?73:84});
  assert(labels[1],`Products & tools has reserved map space at ${width}×${height}`);
  assert.equal(tags.length,11);
  for(let i=0;i<tags.length;i++){
   const {x,y}=tags[i],w=stops[i].width,h=stops[i].height;
   assert(x-w/2>=4&&x+w/2<=width-4&&y-h/2>=57&&y+h/2<=height-71);
   for(let j=0;j<i;j++)assert(Math.abs(x-tags[j].x)>=(w+stops[j].width)/2||Math.abs(y-tags[j].y)>=(h+stops[j].height)/2,`touch targets overlap at ${width}x${height} (${i},${j})`);
  }
 }
});

test("the Lighthouse anchors three complete, geographically distinct groups, with no extra picker",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.doesNotMatch(html,/Browse islands|chart-directory/);
 assert.match(html,/<nav id="chart-actions"[^>]*>\s*<button id="chart-tour"[\s\S]*Guided tour/);
 const ids=chartGroups.flatMap(g=>g.projects);
 assert.equal(new Set(ids).size,10);
 assert.deepEqual([...ids].sort(),projects.filter(x=>x[0]!=="home").map(x=>x[0]).sort());
 const site=id=>points[projects.findIndex(p=>p[0]===id)];
 assert(chartGroups[0].projects.every(id=>site(id)[0]<-20));
 assert(chartGroups[1].projects.every(id=>site(id)[1]<-9));
 assert(chartGroups[2].projects.every(id=>site(id)[1]>17));
});

test("Menu Chart has a separate close control and no visited/boat legend",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.match(html,/<h2 id="chart-title" tabindex="-1">Menu Chart<\/h2>/);
 assert.match(html,/<button id="chart-dismiss"[^>]+aria-label="Close chart"/);
 assert.doesNotMatch(html,/chart-map-key|chart-legend|id="chart-close"/);
 const main=readFileSync(new URL("../main.js",import.meta.url),"utf8");
 assert.match(main,/b\.append\(tick,document\.createTextNode\(p\[1\]\)\)/);
 assert.match(main,/toggleAttribute\("hidden",!visited\)/);
});

test("mobile island entry and exit have concise visible names and separate icons",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 for(const [id,short,long] of [["inside","Enter","Step inside"],["out","Exit","Step outside"]]){
  const button=html.match(new RegExp(`<button[^>]*id="${id}"[\\s\\S]*?</button>`))?.[0];
  assert(button);
  assert(button.includes('<svg class="island-mobile-icon" aria-hidden="true"'));
  assert(button.includes(`<span class="mobile-island-label">${short}</span>`));
  assert(button.includes(`<span class="desktop-island-label">${long}</span>`));
 }
});
