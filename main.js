import * as T from "three";
import {nightSky,waterShader,seaVertexShader,waveGLSL,waterHeight} from "./night.js";
import {routeAround,newCameraRig,updateCameraRig,arrivalPose,stepSteering,startDeparture,departureFrame} from "./navigation.js";
import {projects} from "./projects.js";
import {island,illum,boat,interior,mesh,batchStatic,distantShore,lighthouseLamp,lighthouseAngle,bankAngle,waterWake,cherryFall,constrainToLagoon,setIslandDaylight} from "./scenery.js";
const el=id=>document.getElementById(id);
const themeKey="portfolio-daylight";
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const portrait=()=>innerWidth<661;
const world=el("world"), frame=el("scene"), markers=el("beacons"), dialog=el("details");
const cardSource=el("project-cards").content,directory=el("project-directory");
let directoryFocus;
document.querySelectorAll("[data-project-directory]").forEach(link=>link.onclick=e=>{
 e.preventDefault();
 if(directory.open)return;
 directoryFocus=link;
 if(!el("projectlist").childElementCount)el("projectlist").append(cardSource.cloneNode(true));
 directory.showModal();el("close-directory").focus();
});
el("close-directory").onclick=()=>directory.close();
directory.addEventListener("close",()=>directoryFocus?.focus({preventScroll:true}));
let audio=null,wave=null,mute=true, focusBack=null;
function showCard(i,selected){
 focusBack=document.activeElement;
 const p=projects[i], a=cardSource.getElementById(p[0]).cloneNode(true);a.removeAttribute('id');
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

 const lights=illum(scene);
 const dayButton=el("day-night");
 let dayMode="day";
 try{if(localStorage.getItem(themeKey)==="night")dayMode="night"}catch{}
 let blendDay=location.hash==="#world"?Number(dayMode==="day"):0;
 const dayColors={night:[0x4a4569,0xa9a6da,0x4a3448,0xb2a4d8,0xffa468,0x252540].map(c=>new T.Color(c)),
  day:[0xb3bdaf,0xccd0de,0x8d8b97,0xffd8a5,0xe5c7a8,0xb9c1ae].map(c=>new T.Color(c))};
 function applyDayLabel(){
  const day=dayMode==="day";world.dataset.lighting=dayMode;dayButton.ariaPressed=String(day);
  // Keep the toggle's accessible name stable; aria-pressed conveys the mode.
  dayButton.title=day?"Switch to night":"Switch to day";
  el("day-symbol").textContent=day?"☀":"☾";el("day-text").textContent=day?"Day":"Night";
 }
 applyDayLabel();
 dayButton.onclick=()=>{dayMode=dayMode==="day"?"night":"day";applyDayLabel();try{localStorage.setItem(themeKey,dayMode)}catch{}};
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.45));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
 frame.append(renderer.domElement);renderer.domElement.setAttribute("aria-hidden","true");
 const camera=new T.PerspectiveCamera(55,1,.2,340), ortho=new T.OrthographicCamera(-1,1,1,-1,.1,340);
 const seaUniforms={t:{value:0},mapMode:{value:0},daylight:{value:blendDay},beaconOrigin:{value:new T.Vector2()},beaconDir:{value:new T.Vector2()}};
 const sea=new T.Mesh(new T.PlaneGeometry(262,262,innerWidth<661?152:192,innerWidth<661?152:192),new T.ShaderMaterial({uniforms:seaUniforms,
 vertexShader:seaVertexShader,
 fragmentShader:waterShader}));
 sea.rotation.x=-Math.PI/2;sea.position.y=-.045;scene.add(sea);
 const islands=new T.Group();scene.add(islands);const land=projects.map((_,i)=>island(islands,i)), rooms=new Map();distantShore(islands);batchStatic(islands);const lanternHalos=[],lamps=[],shorelines=[];islands.traverse(o=>{if(o.userData.billboard)lanternHalos.push(o);if(o.userData.duskOpacity!==undefined)lamps.push(o);if(o.userData.shorelineOpacity!==undefined)shorelines.push(o)});
 const petals=reduced?null:cherryFall(scene,islands,{compact:portrait()});
 const beacon=lighthouseLamp(land[6]);
 seaUniforms.beaconOrigin.value.set(land[6].center.x,land[6].center.z);
 const vessel=boat(scene),wake=waterWake(scene,waveGLSL);
 const buoySet=new T.Group();scene.add(buoySet);buoySet.visible=false;
 const racePos=[[-8,43],[-16,37],[-18,30],[-14,23],[-11,15],[-12,7],[-13,-1],[-8,-10],[-2,-15],[7,-15]];
 const buoys=racePos.map(([x,z])=>{const orb=mesh(buoySet,new T.TorusGeometry(.66,.105,5,18),0xf5c565,x,.44,z);orb.rotation.x=-Math.PI/2;return orb});
 let mode=location.hash==="#world"?"sail":"intro",previousChart="sail",last=performance.now(),speed=0,heading=-2.73, target=null,race=null,docked=-1,drag=null,waypoints=[],bank=0,yawRate=0,lastRender=0,renderKey="",layout=0;
 const spawn=new T.Vector3(9.6,0,43), pos=spawn.clone(), pivot=new T.Vector3(0,0,5), camPos=new T.Vector3(12,11.5,60), focus=new T.Vector3(-.8,2.1,24), keys=new Set(), seen=new Set();
 const pins=projects.map((p,i)=>{const b=document.createElement("button");b.innerHTML='<span>'+String(i+1).padStart(2,"0")+'</span>'+p[1];b.addEventListener("click",()=>route(i));markers.append(b);return b});
 let chase=newCameraRig(heading), lastView=null, departure=null, approach=null, releaseDock=null;
 let touring=false,tourScrollAt=0,touchStart=null,wheelSum=0,lastWheel=0;
 const opening=el("opening"), header=world.querySelector("header"), controls=header.querySelector(".actions");
 const camGoal=new T.Vector3(), lookGoal=new T.Vector3(), work=new T.Vector3(), move=new T.Vector3(), arrivalEye=new T.Vector3(), arrivalLook=new T.Vector3();
 const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 const inWorld=()=>world.getBoundingClientRect().bottom>0&&world.getBoundingClientRect().top<innerHeight;
 function resize(){layout++;const w=world.clientWidth,h=world.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const ratio=w/h;const span=Math.max(53,47/ratio);ortho.left=-span*ratio;ortho.right=span*ratio;ortho.top=span;ortho.bottom=-span;ortho.updateProjectionMatrix()}
 new ResizeObserver(resize).observe(world);resize();
 function ui(){
  controls.inert=mode==="intro";
  el("statusbar").hidden=!["sail","chart"].includes(mode);el("touch").hidden=mode!=="sail";el("arrival").hidden=mode!=="land";el("exhibit-controls").hidden=mode!=="room";el("dock").hidden=true;
  el("chart").textContent=mode==="chart"?"Back to sea":"Chart";
  el("regatta").textContent=race?"End buoy run":"Buoy run";
  markers.hidden=!["sail","chart"].includes(mode);
  el("progress").textContent=seen.size+" of "+projects.length+" islands visited";
  if(!race)el("reg-status").hidden=true;
 }
 function enterHarbor(withTour=false){
  if(mode!=="intro")return;
  opening.inert=true;
  world.dataset.opening=reduced?"closed":"leaving";
  sail();
  world.tabIndex=-1;world.focus({preventScroll:true});
  if(withTour)startGuidedTour();
  if(reduced)opening.hidden=true;
  else setTimeout(()=>{opening.hidden=true;world.dataset.opening="closed";},1670);
 }
 el("opening-tour").onclick=e=>{e.stopPropagation();enterHarbor(true)};
 opening.addEventListener("click",()=>enterHarbor());
 header.querySelector(".brand").addEventListener("click",e=>{if(mode==="intro"){e.preventDefault();enterHarbor()}});
 function scrollTour(direction){
  if(mode==="intro"&&direction>0){enterHarbor(true);return true}
  if(!touring||mode!=="land"||performance.now()<tourScrollAt)return false;
  const next=docked+Math.sign(direction);
  if(next<0||next>=land.length)return false;
  route(next);return true;
 }
 world.addEventListener("wheel",e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!(mode==="intro"||touring&&mode==="land"))return;
  const now=performance.now(),dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?world.clientHeight:1);
  if(now-lastWheel>220||Math.sign(wheelSum)!==Math.sign(dy))wheelSum=0;
  lastWheel=now;wheelSum+=dy;
  if(Math.abs(wheelSum)>=16){scrollTour(wheelSum);wheelSum=0}
  e.preventDefault();
 },{passive:false});
 world.addEventListener("touchstart",e=>{
  if(e.touches.length!==1||!(mode==="intro"||touring&&mode==="land")||e.target.closest("button,a")){touchStart=null;return}
  touchStart=[e.touches[0].clientX,e.touches[0].clientY];
 },{passive:true});
 world.addEventListener("touchend",e=>{
  if(!touchStart)return;
  const [x,y]=touchStart;touchStart=null;
  const t=e.changedTouches[0],dy=y-t.clientY;
  if(Math.abs(dy)>46&&Math.abs(dy)>Math.abs(x-t.clientX)*1.25&&scrollTour(dy)&&e.cancelable)e.preventDefault();
 },{passive:false});
 world.addEventListener("touchcancel",()=>touchStart=null);
 if(mode==="intro"){
  world.dataset.opening="open";
  opening.hidden=false;controls.inert=true;
 }
 function sail(){touring=false;if(mode==="intro"){pos.copy(spawn);heading=-2.73}mode="sail";target=null;speed=0;drag=null;ui()}
 function route(i){
  if(!land[i])return;race=null;buoySet.visible=false;if(reduced){arrive(i);return}
  if(mode==="land"||mode==="room")pos.copy(land[docked].dock);
  if(mode==="intro")pos.copy(spawn);
  const centers=land.map(x=>x.center);
  for(const center of centers)if(pos.distanceTo(center)<8.0)pos.sub(center).setLength(8.05).add(center);
  waypoints=routeAround(pos,land[i].dock,centers);
  mode="sail";target=waypoints.length?i:null;ui();el("tips").textContent="Sailing to "+projects[i][1]+" · steer to take over";
 }
 function arrive(i){tourScrollAt=performance.now()+600;el("tour-scroll-hint").hidden=!touring||i>=land.length-1;docked=i;seen.add(i);target=null;speed=0;drag=null;keys.clear();pos.copy(land[i].dock);mode="land";ui();const p=projects[i];el("arr-type").textContent=String(i+1).padStart(2,"0")+" / "+p[2];el("arr-title").textContent=p[1];el("arr-hook").textContent=p[3];el("prev").disabled=i===0;el("next").disabled=i===projects.length-1;el("arr-title").focus({preventScroll:true})}
 function goInside(){
  const p=projects[docked];mode="room";ui();el("exhibit-title").textContent=p[1]+" workshop";el("exhibits").replaceChildren();
  if(!rooms.has(docked)){const room=interior(docked);batchStatic(room);rooms.set(docked,room)}
  p[6].forEach(([v,u])=>{const b=document.createElement("button");b.textContent=v+" ↗";b.onclick=()=>showCard(docked,p[6].findIndex(l=>l[1]===u));el("exhibits").append(b)});
  el("exhibits").firstElementChild?.focus();
 }
 function startGuidedTour(){touring=true;route(0)}
 el("startTour").onclick=startGuidedTour;
 el("chart").onclick=()=>{touring=false;if(mode==="chart"){mode=previousChart;ui();return}previousChart=mode==="sail"?"sail":"sail";target=null;mode="chart";speed=0;ui()};
 el("inside").onclick=goInside;el("card").onclick=()=>showCard(docked);el("prev").onclick=()=>route(docked-1);el("next").onclick=()=>route(docked+1);el("depart").onclick=()=>{if(docked>=0)pos.copy(land[docked].dock).add(new T.Vector3(0,0,1.8));sail()};el("out").onclick=()=>arrive(docked);
 el("regatta").onclick=()=>{touring=false;if(race){race=null;buoySet.visible=false;ui();return}mode="sail";target=null;speed=0;pos.set(-2,0,47);heading=-2.18;race={i:0,elapsed:0};buoySet.visible=true;el("reg-status").hidden=false;ui()};

 function steerStart(){touring=false;if(mode==="chart"){mode="sail";ui()}target=null;el("tips").textContent="WASD or arrows · drag the water to steer · Space to boost"}
 const codes=new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD","Space"]);
 addEventListener("keydown",e=>{
  if(dialog.open||directory.open||!inWorld()||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.matches("input,textarea,select"))return;
  if(mode==="intro"){
   if(e.key==="PageDown"){e.preventDefault();if(!e.repeat)enterHarbor(true);return}
   const linkKey=e.target.closest("a,button")&&(e.key==="Enter"||e.key===" ");
   if(!e.repeat&&!linkKey&&!["Tab","Shift","Control","Alt","Meta","Escape"].includes(e.key)){e.preventDefault();enterHarbor()}
   return;
  }
  if(e.code==="Enter"&&mode==="sail"&&!el("dock").hidden&&e.target===document.body){e.preventDefault();el("dock").click();return}
  if(!codes.has(e.code)||!["chart","sail"].includes(mode)||(e.code==="Space"&&e.target.matches("a,button")))return;
  e.preventDefault();steerStart();keys.add(e.code)
 });
 addEventListener("keyup",e=>keys.delete(e.code));addEventListener("blur",()=>{keys.clear();drag=null});
 el("touch").querySelectorAll("button").forEach(b=>{const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);steerStart();keys.add(k)};b.onclick=()=>{if(!keys.has(k)&&document.activeElement===b){steerStart();keys.add(k);setTimeout(()=>keys.delete(k),130)}};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(k)});
 const c=renderer.domElement; const ray=new T.Raycaster(); const hitStone=new T.Plane(new T.Vector3(0,1,0),-2.3); const groundPoint=new T.Vector3();
 c.addEventListener("click",e=>{if(mode!=="room")return;const r=c.getBoundingClientRect();ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);if(!ray.ray.intersectPlane(hitStone,groundPoint)||Math.abs(groundPoint.z+1.3)>2.25||Math.abs(groundPoint.x)>5.6)return;const i=groundPoint.x<-2.12?0:groundPoint.x>2.12?2:1;showCard(docked,Math.min(i,projects[docked][6].length-1))});
 c.onpointerdown=e=>{if(mode!=="sail"||e.button!==0)return;touring=false;c.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,steer:0,drive:0};target=null};
 c.onpointermove=e=>{if(!drag)return;drag.steer=T.MathUtils.clamp((e.clientX-drag.x)/50,-1,1);drag.drive=T.MathUtils.clamp((drag.y-e.clientY)/45,-1,1)};
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>drag=null;
 const down=(...k)=>k.some(x=>keys.has(x));
 function nose(h,out){return out.set(Math.sin(h),0,Math.cos(h))}
 function loop(now){
  requestAnimationFrame(loop);
  if(!inWorld()||document.hidden){last=now;return}
  if(now-lastRender<15)return;
  const goalDay=mode==="intro"?0:Number(dayMode==="day");
  let key=mode+":"+layout+":"+(mode==="room"?docked:"")+":"+dayMode;
  if((mode==="chart"||mode==="room"||(reduced&&mode==="intro"))&&key===renderKey&&blendDay===goalDay){last=now;return}
  renderKey=key;lastRender=now;
  const dt=Math.max(0,Math.min(.095,(now-last)/1000));last=now;
  const time=reduced?0:now/1000;
  blendDay=reduced?goalDay:T.MathUtils.damp(blendDay,goalDay,3.7,dt);
  if(Math.abs(blendDay-goalDay)<.003)blendDay=goalDay;
  const color=(dest,i)=>dest.copy(dayColors.night[i]).lerp(dayColors.day[i],blendDay);
  lights.key.position.set(-24,18+10*blendDay,12);
  color(scene.fog.color,0);color(lights.ambient.color,1);color(lights.ambient.groundColor,2);
  color(lights.key.color,3);color(lights.rim.color,4);color(scene.background,5);
  lights.ambient.intensity=1.12+.62*blendDay;lights.key.intensity=2.08+1.15*blendDay;lights.rim.intensity=.56-.12*blendDay;
  setIslandDaylight(blendDay);
  sky.material.uniforms.daylight.value=blendDay;sky.material.uniforms.driftTime.value=time;seaUniforms.daylight.value=blendDay;
  const dusk=(1-blendDay)**1.6;
  for(const line of shorelines)line.material.opacity=line.userData.shorelineOpacity*(.49+.51*blendDay);
  for(const lamp of lamps)lamp.material.opacity=lamp.userData.duskOpacity*(.13+.87*dusk);
  if(mode==="sail"&&!dialog.open){
   if(target!==null){
    const g=waypoints[0].clone().sub(pos),distance=g.length();
    speed=T.MathUtils.damp(speed,19,4,dt);
    if(distance<=Math.max(.015,speed*dt)){pos.copy(waypoints.shift());if(!waypoints.length)arrive(target)}
    else{const turn=stepSteering(yawRate,T.MathUtils.clamp(angle(heading,Math.atan2(g.x,g.z))*5,-2.23,2.23),dt);yawRate=turn.rate;heading+=turn.delta;pos.addScaledVector(g,dt*speed/distance)}
   }else{
    const turn=(Number(down("ArrowLeft","KeyA"))-Number(down("ArrowRight","KeyD")))-(drag?.steer??0);
    const throttle=Number(down("ArrowUp","KeyW"))-Number(down("ArrowDown","KeyS"))+(drag?.drive??0);
    const steer=stepSteering(yawRate,T.MathUtils.clamp(turn,-1,1)*2.23,dt);yawRate=steer.rate;heading+=steer.delta;speed=T.MathUtils.damp(speed,Math.max(-.52,Math.min(1,throttle))*(down("Space")?22:13),throttle?4:3,dt);
    pos.addScaledVector(nose(heading,move),speed*dt);
   }
   if(constrainToLagoon(pos)&&target===null)speed*=.62;
   for(const a of land)if(pos.distanceToSquared(a.center)<7.65**2){const v=pos.clone().sub(a.center).setLength(7.66);pos.copy(a.center).add(v);if(target===null)speed*=.62;}
   let near=-1,min=4;
   land.forEach((a,i)=>{const d=pos.distanceTo(a.dock);if(d<min){min=d;near=i}});
   el("dock").hidden=mode!=="sail"||near<0||target!==null;
   if(near>=0){el("dock").textContent="Go ashore · "+projects[near][1];el("dock").onclick=()=>arrive(near)}
   if(race&&race.i<racePos.length){race.elapsed+=dt;const [x,z]=racePos[race.i];if(Math.hypot(pos.x-x,pos.z-z)<2){buoys[race.i].visible=false;race.i++}
    el("reg-status").textContent=race.i===racePos.length?"Finished in "+race.elapsed.toFixed(1)+"s":race.i+" / "+racePos.length+" buoys · "+race.elapsed.toFixed(1)+"s"}
  }
  if(mode!=="sail"||dialog.open)yawRate=stepSteering(yawRate,0,dt).rate;
  if(!race)buoys.forEach(b=>b.visible=true);
  wake.update(time,pos,heading,speed,!reduced&&mode==="sail",blendDay);
  if(race)buoys.forEach((b,i)=>{b.position.y=.31+waterHeight(b.position.x,b.position.z,time)+.05*Math.sin(time*3+i);b.scale.setScalar(i===race.i?1.34:1)});
  const turnRate=mode==="sail"?yawRate:0;
  bank=reduced?0:bankAngle(bank,turnRate,mode==="sail"?speed:0,dt);
  const fx=Math.sin(heading),fz=Math.cos(heading);
  const heightAt=(x,z)=>waterHeight(pos.x+x,pos.z+z,time);
  const head=heightAt(fx*1.2,fz*1.2),tail=heightAt(-fx*1.15,-fz*1.15);
  const pitch=reduced?0:Math.max(-.19,Math.min(.19,Math.atan2(tail-head,2.35)))-Math.max(0,speed)*.001;
  const waveRoll=reduced?0:Math.max(-.10,Math.min(.10,(heightAt(fz*.6,-fx*.6)-heightAt(-fz*.6,fx*.6))*.55));
  vessel.position.set(pos.x,.036+(head+tail)*.5,pos.z);
  vessel.rotation.set(pitch,heading,bank+waveRoll,"YXZ");
  const sweep=lighthouseAngle(time);
  beacon.rotation.y=sweep;beacon.visible=mode!=="chart"&&dusk>.006;
  beacon.userData.shaft.material.uniforms.brightness.value=dusk;beacon.userData.spot.intensity=168*dusk;
  seaUniforms.beaconDir.value.set(Math.sin(sweep),Math.cos(sweep));
  seaUniforms.t.value=time;seaUniforms.mapMode.value=mode==="chart"?1:0;
  if(mode==="room"){
    lastView=mode;
    if(camera.fov!==55){camera.fov=55;camera.updateProjectionMatrix()}
    camera.position.set(portrait()?7.5:9.9,7.9,portrait()?14:12.6);camera.lookAt(0,1.5,-1);renderer.render(rooms.get(docked),camera);return;
  }
  let view=camera;
  let frameFov=55;
  if(mode==="intro"){
   const drift=reduced?0:Math.sin(time*.30)*.32;
   camPos.set((portrait()?16.8:21.2)+drift,portrait()?13.4:15.6,portrait()?65:67.5);
   focus.set(portrait()?-3.4:-6.8,portrait()?4.5:5.2,portrait()?16:9.1);
   frameFov=portrait()?52:49;
   camera.position.copy(camPos);camera.lookAt(focus);
  }else if(mode==="chart"){
   ortho.position.set(portrait()?-.1:3,115,7.7);ortho.lookAt(portrait()?0:2.9,0,7.49);view=ortho;
  }else{
   if(mode==="land"){const a=land[docked];arrivalPose(a.center,a.dock,portrait(),camGoal,lookGoal)}
   else{
    if(lastView!=="sail"){
     chase=newCameraRig(heading);approach=null;
     releaseDock=lastView==="land"||lastView==="room"?land[docked]:null;
    }
    if(releaseDock&&pos.distanceTo(releaseDock.dock)>9)releaseDock=null;
    let dockRange=Infinity;
    const guided=target!==null&&land[target]!==releaseDock;
    if(guided){approach=land[target];dockRange=pos.distanceTo(approach.dock);}
    else {
     // Keep the active pose through its entire fade instead of dropping
     // a nearby dock as soon as the boat crosses the range boundary.
     if(approach&&chase.dock>.002)dockRange=pos.distanceTo(approach.dock);
     else{
      approach=null;
      for(const a of land){if(a===releaseDock)continue;const d=pos.distanceTo(a.dock);if(d<6&&d<dockRange){approach=a;dockRange=d;}}
     }
    }
    frameFov=updateCameraRig(chase,{boat:pos,heading,turnRate,speed,dockRange,guided,portrait:portrait(),reduced,dt,approach,arrivalEye,arrivalLook},camGoal,lookGoal);
   }
   if(!lastView||lastView==="chart"||reduced){
    camPos.copy(camGoal);focus.copy(lookGoal);departure=null;
   }else if(mode==="sail"){
    if(lastView==="land"||lastView==="room"||lastView==="intro")departure=startDeparture(camPos,focus,camera.fov,camGoal,lookGoal);
    if(departure){
     const done=departure.elapsed>=departure.duration;
     frameFov=departureFrame(departure,camGoal,lookGoal,frameFov,dt,camPos,focus);
     if(done)departure=null;
    }else{camPos.copy(camGoal);focus.copy(lookGoal);}
   }else{
    departure=null;
    const follow=1-Math.exp(-3.0*dt);
    camPos.lerp(camGoal,follow);focus.lerp(lookGoal,follow);
    frameFov=camera.fov+(frameFov-camera.fov)*follow;
   }
   camera.position.copy(camPos);camera.lookAt(focus);
  }
  lastView=mode;
  if(view===camera&&Math.abs(camera.fov-frameFov)>.001){camera.fov=frameFov;camera.updateProjectionMatrix()}
  petals?.update(time,view.position,mode==="sail"||mode==="land"||mode==="intro",blendDay);
  for(const halo of lanternHalos)halo.quaternion.copy(view.quaternion);sky.visible=mode!=="chart";sky.position.copy(view.position);renderer.render(scene,view);
  if(!markers.hidden){
   const labels=[];
   land.forEach(({center},i)=>{
    work.copy(center).add(new T.Vector3(0,i===6?5.5:3.35,0)).project(view);
    if(work.z>=1||Math.abs(work.x)>=.92||Math.abs(work.y)>=.79){pins[i].hidden=true;return;}
    const x=(work.x+1)*.5,y=(1-work.y)*.5;
    labels.push({i,x,y,r:((projects[i][1].length*(portrait()?6.2:7.2)+38)/2)/world.clientWidth,d:center.distanceTo(pos)-(i===6?7:0)});
   });
   // Overlapping signs obscure both the islands and their tap targets.
   // The chart still lists all stops, independent of sailing distance.
   labels.sort((a,b)=>(document.activeElement===pins[b.i])-(document.activeElement===pins[a.i])||a.d-b.d);
   const accepted=[];
   for(const label of labels){
    const {i,x,y,r}=label;
    const clash=mode==="sail"&&accepted.some(other=>Math.abs(other.x-x)<r+other.r&&Math.abs(other.y-y)<41/world.clientHeight);
    pins[i].hidden=clash;
    if(!clash){pins[i].style.left=(x*100)+"%";pins[i].style.top=(y*100)+"%";accepted.push(label);}
   }
  }
 }
 ui();requestAnimationFrame(loop);
}
try{init()}catch(err){el("opening").hidden=true;delete world.dataset.opening;world.querySelector(".actions").inert=false;el("fallback").hidden=false;el("startTour").hidden=true;el("chart").hidden=true;el("day-night").hidden=true;console.warn("3D world unavailable",err)}
