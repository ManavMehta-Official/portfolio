import * as T from "three";
import {nightSky,waterShader} from "./night.js";
import {routeAround,newCameraRig,updateCameraRig} from "./navigation.js";
import {projects} from "./projects.js";
import {island,illum,boat,interior,mesh,batchStatic,distantShore} from "./scenery.js";
const el=id=>document.getElementById(id);
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const portrait=()=>innerWidth<661;
const world=el("world"), frame=el("scene"), markers=el("beacons"), dialog=el("details");
const ids=projects.map(p=>p[0]);
let audio=null,wave=null,mute=true, focusBack=null;
function showCard(i,selected){
 focusBack=document.activeElement;
 const p=projects[i], a=document.querySelector('#index article[id="'+p[0]+'"]').cloneNode(true);a.removeAttribute('id');
 a.querySelector('h3').id='dtitle';
 if(i===2||i===3){const image=document.createElement("img");image.src=i===2?new URL("./assets/bitepay.webp",import.meta.url):new URL("./assets/tickets.webp",import.meta.url);image.alt=i===2?"BitePay wallet screen":"Artist-centric ticket passes";a.append(image)}
 el("dcontent").replaceChildren(a);if(!dialog.open)dialog.showModal();(a.querySelectorAll(".entries-links a")[selected]??el("close")).focus();
}
el("close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>focusBack?.focus?.({preventScroll:true}));
el("sound").addEventListener("click",()=>{
 try {
 if(!audio){
  audio=new AudioContext();const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),a=noise.getChannelData(0);let last=0;
  for(let j=0;j<a.length;j++){last=(last+(Math.random()*2-1)*.027)/1.027;a[j]=last*3.3}
  const src=audio.createBufferSource();src.buffer=noise;src.loop=true;const filter=audio.createBiquadFilter();filter.type="lowpass";filter.frequency.value=480;
  wave=audio.createGain();wave.gain.value=0;src.connect(filter).connect(wave).connect(audio.destination);src.start();
 }
 mute=!mute;audio.resume().catch(()=>{});wave.gain.setTargetAtTime(mute?0:.24,audio.currentTime,.18);el("sound").ariaPressed=String(!mute);el("sound").textContent=mute?"Sound off":"Sound on";
 }catch{}
});
function init(){
 const scene=new T.Scene();scene.background=new T.Color(0x141f43);scene.fog=new T.FogExp2(0x242e51,.0082);const sky=nightSky(scene);
 illum(scene);const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.45));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.93;
 frame.append(renderer.domElement);renderer.domElement.setAttribute("aria-hidden","true");
 const camera=new T.PerspectiveCamera(55,1,.2,340), ortho=new T.OrthographicCamera(-1,1,1,-1,.1,340);
 const seaUniforms={t:{value:0},mapMode:{value:0}};
 const sea=new T.Mesh(new T.PlaneGeometry(460,460,1,1),new T.ShaderMaterial({uniforms:seaUniforms,
 vertexShader:"varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
 fragmentShader:waterShader}));
 sea.rotation.x=-Math.PI/2;sea.position.y=-.045;scene.add(sea);
 const islands=new T.Group();scene.add(islands);const land=projects.map((_,i)=>island(islands,i)), rooms=new Map();distantShore(islands);batchStatic(islands);const lanternHalos=[];islands.traverse(o=>{if(o.userData.billboard)lanternHalos.push(o)});
 const vessel=boat(scene), wake=new T.Group();scene.add(wake);
 const wakeDots=Array.from({length:27},(_,j)=>{const m=new T.Mesh(new T.PlaneGeometry(.64,.97),new T.MeshBasicMaterial({color:0xf7f8d7,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;wake.add(m);m.position.y=.015+j*.0001;return {m,time:-999};});
 const buoySet=new T.Group();scene.add(buoySet);buoySet.visible=false;
 const racePos=[[-8,43],[-16,37],[-18,30],[-14,23],[-11,15],[-12,7],[-13,-1],[-8,-10],[-2,-15],[7,-15]];
 const buoys=racePos.map(([x,z])=>{const orb=mesh(buoySet,new T.TorusGeometry(.66,.105,5,18),0xf5c565,x,.44,z);orb.rotation.x=-Math.PI/2;return orb});
 let mode="sail",previousChart="sail",last=performance.now(),speed=0,heading=-2.73, target=null,race=null,docked=-1,drag=null,waypoints=[],wakeAt=0,wakeIx=0,lastRender=0,renderKey="",layout=0;
 const spawn=new T.Vector3(4.6,0,44), pos=spawn.clone(), pivot=new T.Vector3(0,0,5), camPos=new T.Vector3(12,11.5,60), focus=new T.Vector3(-.8,2.1,24), keys=new Set(), seen=new Set();
 const pins=projects.map((p,i)=>{const b=document.createElement("button");b.innerHTML='<span>'+String(i+1).padStart(2,"0")+'</span>'+p[1];b.addEventListener("click",()=>route(i));markers.append(b);return b});
 let chase=newCameraRig(heading), lastView="sail";
 const camGoal=new T.Vector3(), lookGoal=new T.Vector3(), work=new T.Vector3(), move=new T.Vector3();
 const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 const inWorld=()=>world.getBoundingClientRect().bottom>0&&world.getBoundingClientRect().top<innerHeight;
 function resize(){layout++;const w=world.clientWidth,h=world.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const ratio=w/h;const span=Math.max(53,47/ratio);ortho.left=-span*ratio;ortho.right=span*ratio;ortho.top=span;ortho.bottom=-span;ortho.updateProjectionMatrix()}
 new ResizeObserver(resize).observe(world);resize();
 function ui(){
  el("statusbar").hidden=!["sail","chart"].includes(mode);el("touch").hidden=mode!=="sail";el("arrival").hidden=mode!=="land";el("exhibit-controls").hidden=mode!=="room";el("dock").hidden=true;
  el("chart").textContent=mode==="chart"?"Back to sea":"Chart";
  el("regatta").textContent=race?"End buoy run":"Buoy run";
  markers.hidden=!["sail","chart"].includes(mode);
  el("progress").textContent=seen.size+" of "+projects.length+" islands visited";
  if(!race)el("reg-status").hidden=true;
 }
 function sail(){if(mode==="intro"){pos.copy(spawn);heading=-2.73}mode="sail";target=null;speed=0;drag=null;ui()}
 function route(i){
  if(!land[i])return;race=null;buoySet.visible=false;if(reduced){arrive(i);return}
  if(mode==="land"||mode==="room")pos.copy(land[docked].dock);
  if(mode==="intro")pos.copy(spawn);
  const centers=land.map(x=>x.center);
  for(const center of centers)if(pos.distanceTo(center)<8.0)pos.sub(center).setLength(8.05).add(center);
  waypoints=routeAround(pos,land[i].dock,centers);
  mode="sail";target=waypoints.length?i:null;ui();el("tips").textContent="Sailing to "+projects[i][1]+" · steer to take over";
 }
 function arrive(i){docked=i;seen.add(i);target=null;speed=0;drag=null;keys.clear();pos.copy(land[i].dock);mode="land";ui();const p=projects[i];el("arr-type").textContent=String(i+1).padStart(2,"0")+" / "+p[2];el("arr-title").textContent=p[1];el("arr-hook").textContent=p[3];el("prev").disabled=i===0;el("next").disabled=i===projects.length-1;el("arr-title").focus({preventScroll:true})}
 function goInside(){
  const p=projects[docked];mode="room";ui();el("exhibit-title").textContent=p[1]+" workshop";el("exhibits").replaceChildren();
  if(!rooms.has(docked)){const room=interior(docked);batchStatic(room);rooms.set(docked,room)}
  p[6].forEach(([v,u])=>{const b=document.createElement("button");b.textContent=v+" ↗";b.onclick=()=>showCard(docked,p[6].findIndex(l=>l[1]===u));el("exhibits").append(b)});
  el("exhibits").firstElementChild?.focus();
 }
 el("startTour").onclick=()=>route(0);
 el("chart").onclick=()=>{if(mode==="chart"){mode=previousChart;ui();return}previousChart=mode==="sail"?"sail":"sail";target=null;mode="chart";speed=0;ui()};
 el("inside").onclick=goInside;el("card").onclick=()=>showCard(docked);el("prev").onclick=()=>route(docked-1);el("next").onclick=()=>route(docked+1);el("depart").onclick=()=>{if(docked>=0)pos.copy(land[docked].dock).add(new T.Vector3(0,0,1.8));sail()};el("out").onclick=()=>arrive(docked);
 el("regatta").onclick=()=>{if(race){race=null;buoySet.visible=false;ui();return}mode="sail";target=null;speed=0;pos.set(-2,0,47);heading=-2.18;race={i:0,elapsed:0};buoySet.visible=true;el("reg-status").hidden=false;ui()};
 addEventListener("hashchange",()=>{if(location.hash==="#start"){pos.copy(spawn);heading=-2.73;race=null;buoySet.visible=false;sail()}});
 function steerStart(){if(mode==="chart"){mode="sail";ui()}target=null;el("tips").textContent="WASD or arrows · drag the water to steer · Space to boost"}
 const codes=new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD","Space"]);
 addEventListener("keydown",e=>{
  if(dialog.open||!inWorld()||e.altKey||e.ctrlKey||e.metaKey||e.target.matches("input,textarea,select"))return;
  if(e.code==="Enter"&&mode==="sail"&&!el("dock").hidden&&e.target===document.body){e.preventDefault();el("dock").click();return}
  if(!codes.has(e.code)||!["chart","sail"].includes(mode)||(e.code==="Space"&&e.target.matches("a,button")))return;
  e.preventDefault();steerStart();keys.add(e.code)
 });
 addEventListener("keyup",e=>keys.delete(e.code));addEventListener("blur",()=>{keys.clear();drag=null});
 el("touch").querySelectorAll("button").forEach(b=>{const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);steerStart();keys.add(k)};b.onclick=()=>{if(!keys.has(k)&&document.activeElement===b){steerStart();keys.add(k);setTimeout(()=>keys.delete(k),130)}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(k)});
 const c=renderer.domElement; const ray=new T.Raycaster(); const hitStone=new T.Plane(new T.Vector3(0,1,0),-2.3); const groundPoint=new T.Vector3();
 c.addEventListener("click",e=>{if(mode!=="room")return;const r=c.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);if(!ray.ray.intersectPlane(hitStone,groundPoint)||Math.abs(groundPoint.z+1.3)>2.25||Math.abs(groundPoint.x)>5.6)return;const i=groundPoint.x<-2.12?0:groundPoint.x>2.12?2:1;showCard(docked,Math.min(i,projects[docked][6].length-1))});
 c.onpointerdown=e=>{if(mode!=="sail"||e.button!==0)return;c.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,steer:0,drive:0};target=null};
 c.onpointermove=e=>{if(!drag)return;drag.steer=T.MathUtils.clamp((e.clientX-drag.x)/50,-1,1);drag.drive=T.MathUtils.clamp((drag.y-e.clientY)/45,-1,1)};
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>drag=null;
 const down=(...k)=>k.some(x=>keys.has(x));
 function nose(h,out){return out.set(Math.sin(h),0,Math.cos(h))}
 function loop(now){
  requestAnimationFrame(loop);
  if(!inWorld()||document.hidden){last=now;return}
  if(now-lastRender<30)return;
  let key=mode+":"+layout+":"+(mode==="room"?docked:"");
  if(["intro","chart","room"].includes(mode)&&key===renderKey){last=now;return}
  renderKey=key;lastRender=now;
  const dt=Math.min(.095,(now-last)/1000);last=now;
  const time=reduced?0:now/1000;
  if(mode==="sail"&&!dialog.open){
   const old=pos.clone();
   if(target!==null){
    const g=waypoints[0].clone().sub(pos),distance=g.length();
    speed=T.MathUtils.damp(speed,19,4,dt);
    if(distance<=Math.max(.015,speed*dt)){pos.copy(waypoints.shift());if(!waypoints.length)arrive(target)}
    else{heading+=angle(heading,Math.atan2(g.x,g.z))*Math.min(1,dt*5);pos.addScaledVector(g,dt*speed/distance)}
   }else{
    const turn=(Number(down("ArrowLeft","KeyA"))-Number(down("ArrowRight","KeyD")))-(drag?.steer??0);
    const throttle=Number(down("ArrowUp","KeyW"))-Number(down("ArrowDown","KeyS"))+(drag?.drive??0);
    heading+=turn*2.23*dt;speed=T.MathUtils.damp(speed,Math.max(-.52,Math.min(1,throttle))*(down("Space")?22:13),throttle?4:3,dt);
    pos.addScaledVector(nose(heading,move),speed*dt);
   }
   pos.x=T.MathUtils.clamp(pos.x,-54,54);pos.z=T.MathUtils.clamp(pos.z,-53,62);
   for(const a of land)if(pos.distanceToSquared(a.center)<7.65**2){const v=pos.clone().sub(a.center).setLength(7.66);pos.copy(a.center).add(v);if(target===null)speed*=.62;}
   if(!reduced&&Math.abs(speed)>1.2&&time-wakeAt>.067){wakeAt=time;const dot=wakeDots[wakeIx++%wakeDots.length];dot.time=time;const drift=(wakeIx%2?1:-1)*.19;dot.m.position.x=old.x-Math.sin(heading)*1.59+Math.cos(heading)*drift;dot.m.position.z=old.z-Math.cos(heading)*1.59-Math.sin(heading)*drift;dot.m.rotation.z=-heading;dot.m.scale.setScalar(.6)}
   let near=-1,min=4;
   land.forEach((a,i)=>{const d=pos.distanceTo(a.dock);if(d<min){min=d;near=i}});
   el("dock").hidden=mode!=="sail"||near<0||target!==null;
   if(near>=0){el("dock").textContent="Go ashore · "+projects[near][1];el("dock").onclick=()=>arrive(near)}
   if(race&&race.i<racePos.length){race.elapsed+=dt;const [x,z]=racePos[race.i];if(Math.hypot(pos.x-x,pos.z-z)<2){buoys[race.i].visible=false;race.i++}
    el("reg-status").textContent=race.i===racePos.length?"Finished in "+race.elapsed.toFixed(1)+"s":race.i+" / "+racePos.length+" buoys · "+race.elapsed.toFixed(1)+"s"}
  }
  if(!race)buoys.forEach(b=>b.visible=true);
  wakeDots.forEach(({m,time:t})=>{const age=time-t;m.material.opacity=Math.max(0,.4-age*.28);if(age>0&&age<2)m.scale.setScalar(.6+age*.95)});
  if(race)buoys.forEach((b,i)=>{b.position.y=.42+(.12*Math.sin(time*3+i));b.scale.setScalar(i===race.i?1.34:1)});
  vessel.position.set(pos.x,.035+.075*Math.sin(time*2.4),pos.z);vessel.rotation.set(.037*Math.sin(time*2.4),heading,.041*Math.cos(time*2.4));
  seaUniforms.t.value=time;seaUniforms.mapMode.value=mode==="chart"||mode==="intro"?1:0;
  if(mode==="room"){
    lastView=mode;
    if(camera.fov!==55){camera.fov=55;camera.updateProjectionMatrix()}
    camera.position.set(portrait()?7.5:9.9,7.9,portrait()?14:12.6);camera.lookAt(0,1.5,-1);renderer.render(rooms.get(docked),camera);return;
  }
  let view=camera,damp=reduced?1:1-Math.exp(-dt*4.4);
  let frameFov=55;
  if(mode==="chart"||mode==="intro"){
   ortho.position.set(portrait()?-.1:3,115,7.7);ortho.lookAt(portrait()?0:2.9,0,7.49);view=ortho;
  }else{
   if(mode==="land"){const center=land[docked].center;lookGoal.copy(center).add(new T.Vector3(portrait()?0:-2,1.1,0));camGoal.copy(center).add(new T.Vector3(portrait()?8:11,portrait()?16:15,portrait()?24:22))}
   else{
    if(lastView!=="sail")chase=newCameraRig(heading);
    let dockRange=Infinity;
    if(target!==null)dockRange=pos.distanceTo(land[target].dock);
    else for(const a of land)dockRange=Math.min(dockRange,pos.distanceTo(a.dock));
    frameFov=updateCameraRig(chase,{boat:pos,heading,speed,dockRange,guided:target!==null,portrait:portrait(),reduced,dt},camGoal,lookGoal);
   }
   if(mode==="sail"){camPos.copy(camGoal);focus.copy(lookGoal);}
   else{focus.lerp(lookGoal,damp);camPos.lerp(camGoal,damp);frameFov=camera.fov+(55-camera.fov)*damp;}
   camera.position.copy(camPos);camera.lookAt(focus);
  }
  lastView=mode;
  if(view===camera&&Math.abs(camera.fov-frameFov)>.001){camera.fov=frameFov;camera.updateProjectionMatrix()}
  for(const halo of lanternHalos)halo.quaternion.copy(view.quaternion);sky.visible=mode!=="chart";sky.position.copy(view.position);renderer.render(scene,view);
  if(!markers.hidden)land.forEach(({center},i)=>{
    work.copy(center).add(new T.Vector3(0,3.35,0)).project(view);const vis=work.z<1&&Math.abs(work.x)<.92&&Math.abs(work.y)<.79;
    pins[i].hidden=!vis; if(vis){pins[i].style.left=((work.x+1)*50)+"%";pins[i].style.top=((1-work.y)*50)+"%"}
  });
 }
 ui();requestAnimationFrame(loop);
}
document.querySelectorAll('#index [data-walk]').forEach(b=>b.onclick=()=>showCard(Number(b.dataset.walk)));
try{init()}catch(err){el("fallback").hidden=false;el("startTour").hidden=true;el("chart").hidden=true;console.warn("3D world unavailable",err)}
