import * as T from "three";

// Original 2D artwork. Scene coordinates place these paper layers in the
// navigation world, but the scenery has no extruded or lit surfaces.
const ink="#354052", cream="#f1dfac", navy="#344e64", vermilion="#ae5046";
const palettes=[
 ["#4c676b","#e9bb83","#a64f4a"],["#52677a","#d5c29e","#a66a5b"],
 ["#64877b","#e1c29a","#ad5b52"],["#536981","#e8c89f","#a95058"],
 ["#657e70","#e5c697","#ad5c4b"],["#537873","#cfbe91","#955860"],
 ["#486379","#e5d4ad","#a64740"]
];
const tau=2*Math.PI;
const random=(i)=>{const a=Math.sin(i*93.163+11.61)*41373.33;return a-Math.floor(a)};
function paint(c,d,fill,edge=ink,w=2){
 const p=new Path2D(d);
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}
}
function poly(c,pts,fill,stroke=ink,width=2){
 if(!pts.length)return;
 c.beginPath();c.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)c.lineTo(...pts[j]);c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function box(c,x,y,w,h,fill,stroke=null,width=1.3){
 c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.strokeRect(x,y,w,h)}
}
function oval(c,x,y,a,b,fill,stroke=null,width=1.6){
 c.beginPath();c.ellipse(x,y,a,b,0,0,tau);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function line(c,pts,col=ink,w=2){
 c.beginPath();c.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)c.lineTo(...pts[j]);
 c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function lettering(c,str,x,y,size,col=cream,font="Georgia"){
 c.fillStyle=col;c.font=`700 ${size}px ${font}`;c.textAlign="center";c.textBaseline="middle";c.fillText(str,x,y);
}
function artwork(w,h,draw){
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
 const c=canvas.getContext("2d");c.lineJoin="round";c.lineCap="round";
 draw(c,w,h);
 return canvas;
}
function texture(canvas){
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 tex.anisotropy=2;return tex;
}
function sprite(parent,canvas,x,y,z,w,h,tinted,anchor=.5){
 const mat=new T.SpriteMaterial({map:texture(canvas),toneMapped:false,transparent:true,depthWrite:false,alphaTest:.055});
 const s=new T.Sprite(mat);s.position.set(x,y,z);s.scale.set(w,h,1);s.center.set(.5,anchor);parent.add(s);
 if(tinted)tinted.push(mat);
 return s;
}
function flat(parent,canvas,x,y,z,w,h,tinted){
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(canvas),toneMapped:false,transparent:true,depthWrite:false,alphaTest:.07}));
 m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=0;parent.add(m);
 if(tinted)tinted.push(m.material);
 return m;
}
function pines(c,x,y,s,variant=0){
 c.save();c.translate(x,y);c.scale(s*(variant%2?-1:1),s);
 paint(c,"M-9 0Q-8 -29 3 -48L19 -82L13 -63L44 -80L22 -60L12 -31L6 0Z","#5d5254",ink,2.1);
 for(const [dx,dy,scale,col] of [[-27,-61,1.04,"#45625e"],[22,-81,.85,"#54766b"],[-4,-101,.78,"#668473"],[37,-48,.66,"#4c6b62"]]){
  c.save();c.translate(dx,dy);c.scale(scale,scale);
  paint(c,"M-49 13C-59 7 -51 -3 -39 -7Q-33 -18 -17 -15Q-7 -27 11 -18Q28 -24 39 -13Q56 -15 61 -4Q68 6 55 13Q36 21 19 17Q3 25 -13 18Q-41 24 -49 13Z",col,ink,2.5);
  paint(c,"M-43 3Q-26 -7 -9 -4Q4 -16 24 -10M2 13Q20 6 39 9M-33 12Q-18 7 -13 11",null,"#9aab85",1.6);
  c.restore();
 }
 c.restore();
}
function sakura(c,x,y,s,seed){
 c.save();c.translate(x,y);c.scale(s,s);
 paint(c,"M-6 0Q-5 -39 9 -68L30 -96L26 -68L48 -88L26 -56L17 -31L10 0ZM6 -47L-27 -74L-36 -92L-17 -77L11 -54Z","#685357",ink,2);
 for(let j=0;j<29;j++){
  const a=j*2.399,r=49*Math.sqrt(random(seed+j)), px=Math.cos(a)*r+7, py=-79+Math.sin(a)*r*.62;
  oval(c,px,py,10+random(j)*12,7+random(j+8)*8,["#ae687a","#d48698","#e6a4ab","#ecb6ac"][j%4],j%5===0?"#8f6677":null,1.2);
 }
 c.restore();
}
function bulb(c,x,y,h){
 oval(c,x,y+h*.48,h*.25,h*.47,"#f2c27e",ink,1.8);
 for(let j=1;j<4;j++)line(c,[[x-h*.18,y+h*j*.235],[x+h*.18,y+h*j*.235]],"#a56b53",.9);
 box(c,x-h*.17,y-1,h*.34,3,ink);box(c,x-h*.17,y+h,h*.34,3,ink);
}
function screen(c,x,y,w,h,color="#e7ce98"){
 box(c,x,y,w,h,color,ink,2);
 for(let j=1;j<4;j++)line(c,[[x+j*w/4,y],[x+j*w/4,y+h]],"#665759",1.4);
 line(c,[[x,y+h*.48],[x+w,y+h*.48]],"#665759",1.5);
}
function tiledRoof(c,x,y,w,drop,color){
 c.save();c.translate(x,y);c.scale(w/160,drop/38);
 paint(c,"M-83 30Q-60 27 -40 8Q-19 -4 0 -6Q25 -5 47 13Q66 27 83 30Q67 37 40 32Q1 36 -26 33Q-63 39 -83 30Z",color,ink,2.8);
 for(let j=-3;j<=3;j++){const x=j*20;paint(c,`M${x*.41} 2 Q${x*.73} 21 ${x} 31`,null,"#a9a18c",1.3);}
 paint(c,"M-82 31Q-61 43 -30 36Q0 41 31 37Q68 42 82 31",null,ink,4.0);
 c.restore();
}
function house(c,x,y,w,h,pal,seed=0){
 const [roof,wall,accent]=pal;
 box(c,x-w*.44,y-h*.77,w*.88,h*.77,wall,ink,2.4);
 for(const a of [-1,1])box(c,x+a*w*.415-2,y-h*.69,4,h*.70,ink);
 for(let j=0;j<4;j++)screen(c,x+w*(-.37+j*.196),y-h*.52,w*.162,h*.33,j%2?"#e7c896":"#f2d5a3");
 line(c,[[x-w*.49,y-h*.12],[x+w*.49,y-h*.12]],ink,4);
 tiledRoof(c,x,y-h,w,h*.31,roof);
 box(c,x-w*.24,y-h*.56,w*.48,h*.17,accent,ink,1.9);
 for(let i=1;i<3;i++)line(c,[[x-w*.24+i*w*.16,y-h*.55],[x-w*.24+i*w*.16,y-h*.39]],cream,1.3);
 if(w>115)for(const side of [-1,1])bulb(c,x+side*w*.39,y-h*.51,14+w*.011);
}
function pagoda(c,x,y,w,h,pal,layers=3){
 const [roof,wall,red]=pal;
 for(let j=0;j<layers;j++){
  const f=j/layers, ww=w*(1-.22*j), base=y-h*f, seg=h/layers;
  box(c,x-ww*.34,base-seg*.74,ww*.68,seg*.74,wall,ink,2);
  screen(c,x-ww*.135,base-seg*.66,ww*.27,seg*.50);
  for(const side of [-1,1])box(c,x+side*ww*.28-2,base-seg*.71,4,seg*.71,red);
  tiledRoof(c,x,base-seg*.96,ww,seg*.46,roof);
 }
 const top=y-h-13;line(c,[[x,top],[x,y-h+8]],ink,2.6);
 for(let i=0;i<3;i++)oval(c,x,top+i*4,3+i,.9,"#be895d",ink,.8);
}
function torii(c,x,y,w,h){
 const a=x-w*.32,b=x+w*.32;
 poly(c,[[a-4,y],[a+5,y],[a+13,y-h+15],[a+3,y-h+15]],vermilion,ink,2);
 poly(c,[[b-5,y],[b+4,y],[b-3,y-h+15],[b-13,y-h+15]],vermilion,ink,2);
 box(c,x-w*.40,y-h*.63,w*.80,h*.084,vermilion,ink,2);
 box(c,x-6,y-h+9,12,h*.25,cream,ink,1.4);
 paint(c,`M${x-w*.55} ${y-h}Q${x} ${y-h+10} ${x+w*.55} ${y-h}L${x+w*.50} ${y-h+11}Q${x} ${y-h+18} ${x-w*.50} ${y-h+11}Z`,navy,ink,2);
}
function lighthouse(c,x,y){
 poly(c,[[x-36,y],[x+36,y],[x+25,y-150],[x-25,y-150]],"#f1e4bd",ink,3);
 poly(c,[[x-34,y-28],[x+34,y-28],[x+31,y-65],[x-31,y-65]],vermilion,ink,1.2);
 poly(c,[[x-28,y-98],[x+28,y-98],[x+26,y-129],[x-26,y-129]],vermilion,ink,1.2);
 box(c,x-39,y-150,78,8,navy,ink,2);
 screen(c,x-24,y-180,48,30,"#f8ce86");
 paint(c,`M${x-31} ${y-180}L${x} ${y-204}L${x+31} ${y-180}Z`,vermilion,ink,3);
 line(c,[[x,y-204],[x,y-211]],ink,2);
 box(c,x-6,y-91,12,19,navy,ink,1.3);box(c,x-7,y-20,14,20,navy,ink,1.3);
}
function printIsland(c,i){
 const pal=palettes[i];
 paint(c,"M19 250C64 227 107 226 159 231Q195 218 232 231Q288 219 334 232Q401 225 469 252L489 272Q441 289 404 290Q344 316 270 305Q210 324 163 309Q102 313 37 286Z","#877b70",ink,3);
 paint(c,"M20 251Q79 217 151 231Q195 216 243 229Q334 217 389 229Q450 223 487 253Q469 271 405 268Q344 292 275 278Q198 292 159 279Q72 288 20 251Z","#a5a080",ink,2.6);
 paint(c,"M31 273Q96 301 164 292Q235 310 278 293Q356 307 405 285Q449 285 470 270M55 284L94 289M330 297L378 291",null,"#cdb28a",3);
 c.save();c.globalAlpha=.85;pines(c,417,253,.77,i);pines(c,95,245,.67,i+1);c.restore();
 if(i===0){
  house(c,244,249,238,139,pal,0);house(c,122,251,104,83,["#3e536d","#ddc69c","#99544f"]);
  box(c,177,174,134,28,navy,ink,2.5);lettering(c,"PLAYROOM",244,188,16,cream,"Georgia");
  for(let j=0;j<9;j++)for(const y of [178,198])oval(c,183+j*15,y,1.4,1.4,"#f8d08b");
 }else if(i===1){house(c,215,249,192,110,pal);pagoda(c,355,249,108,141,pal,2)}
 else if(i===2){house(c,273,251,180,102,pal);torii(c,146,253,113,97);box(c,263,182,59,15,navy,ink,1.6)}
 else if(i===3){house(c,225,250,182,120,pal);house(c,353,253,104,83,pal);sakura(c,130,247,.78,31)}
 else if(i===4){house(c,159,250,161,102,pal);pagoda(c,318,248,142,184,pal,3);torii(c,207,258,95,79)}
 else if(i===5){house(c,230,248,178,98,pal);box(c,294,242,57,27,"#d8bc95",ink,2);for(let j=0;j<5;j++){box(c,299+j*10,246,4,4,ink);box(c,304+j*10,252,4,4,ink)}}
 else {house(c,142,245,131,83,pal);lighthouse(c,270,252);torii(c,367,252,73,62)}
 for(const [x,s] of [[65,.70],[451,.66]])pines(c,x,262,s,i+x);
 // Flat etched stone stairs and a central timber landing in the painted foreground.
 for(let j=0;j<5;j++){
  const y=252+j*6,ww=155+j*13;
  poly(c,[[254-ww*.50,y],[254+ww*.50,y],[254+ww*.51,y+5],[254-ww*.51,y+5]],j%2?"#d3b891":"#a99a81",ink,1.5);
 }
}
function floorArt(c,i){
 const pts=[];
 for(let j=0;j<72;j++){
  const a=tau*j/72,r=1+.06*Math.sin(3*a+i*.8)+.034*Math.cos(6*a-i);
  pts.push([201+Math.cos(a)*180*r,166+Math.sin(a)*140*r]);
 }
 poly(c,pts,"#d5bf95",ink,3.0);
 poly(c,pts.map(([x,y])=>[201+(x-201)*.90,164+(y-164)*.88]),"#a4a182","#ece0b5",3);
 for(let j=0;j<34;j++){
  const a=tau*j/34,r=105+random(j+i*11)*40;
  oval(c,200+Math.cos(a)*r,164+Math.sin(a)*r*.74,4.5,2.5,j%2?"#688172":"#c4ab80");
 }
}
function dockArt(c){
 box(c,12,8,129,210,"#a78361",ink,7);
 for(let j=0;j<10;j++){box(c,15,14+j*19,123,15,j%3===0?"#d3ab79":"#bd956d");line(c,[[17,28+j*19],[133,28+j*19]],"#774c42",2);}
 for(const x of [8,142])for(const y of [38,186])oval(c,x,y,6.5,9,"#67555a",ink,2.4);
}
function bankSheet(c,variant,far){
 const y=232;
 paint(c,"M0 209Q105 185 184 204Q257 188 341 203Q425 177 513 205L513 256L0 256Z",far?"#648681":"#808b76",ink,2.7);
 for(let j=0;j<5;j++){
  const x=28+j*108, s=.58+random(j+variant*11)*.28;
  pines(c,x,y-13,s,j+variant);if(j%3===0&&!far)sakura(c,x+25,y-8,.47,j+variant);
 }
 if(!far){
  for(let j=0;j<3;j++){const x=91+j*169;house(c,x,y-6,103+(j%2)*24,77,["#45617b","#dcbe91","#a3534d"],j)}
  if(variant%2===0)torii(c,338,y-3,75,70);else pagoda(c,350,y-4,114,133,["#476279","#d7ba90","#a6534b"],3);
 }
 paint(c,"M0 225Q80 218 143 225Q232 219 286 227Q387 215 513 227L513 245Q423 247 344 241Q246 252 159 241Q81 248 0 241Z",far?"#849a87":"#baad90",ink,2);
 paint(c,"M0 246Q70 245 158 250Q241 247 332 251Q405 246 513 250",null,"#efdeae",2);
}
function fuji(c){
 paint(c,"M5 233Q101 213 139 177Q217 127 262 63Q291 61 328 65Q377 123 429 153Q495 209 629 231Z","#8396a3","#526d85",2.2);
 paint(c,"M197 137Q235 103 262 63L292 61L328 65Q357 101 383 126L351 116L359 144L322 123L309 153L284 120L270 145L249 116L220 147L222 125Z","#f3e8cc","#708699",2);
 paint(c,"M264 90L218 156L172 184M323 92Q357 149 428 179M295 101Q287 170 265 198",null,"#637f96",2);
 paint(c,"M0 231Q82 218 146 224Q208 208 254 228Q328 220 396 232Q478 218 550 225Q607 219 640 232L640 259L0 259Z","#829b96","#698885",2);
}

// Directional 2D cel sheet. The projected paths are drawn once into flat
// textures; the runtime boat is a sprite, not a model with polygons.
const steps=32;
export function boatFrame(angle){
 const step=Math.round(angle/tau*steps);return (step%steps+steps)%steps;
}
function helmArt(c,angle){
 const sin=Math.sin(angle),cos=Math.cos(angle);
 const project=([x,y,z])=>[147+52*(x*cos+z*sin),160-53*y-23*(z*cos-x*sin)];
 const points=Array.from({length:32},(_,i)=>{const a=i*2*Math.PI/32,cs=Math.cos(a);return [Math.sin(a)*(.79-.09*cs),.40+.18*Math.max(0,cs)**3,cs*(cs>0?1.73:1.39)]});
 const brim=points.map(project),lower=points.map(([x,y,z])=>project([x*.74,y-.27,z*.95]));
 poly(c,lower,"#354960",ink,2.8);
 for(let i=0;i<points.length;i++){
  const j=(i+1)%points.length, side=(brim[i][1]+brim[j][1])/2; if(side<142)continue;
  poly(c,[brim[i],brim[j],lower[j],lower[i]],side>166?"#425874":"#658099",null);
 }
 poly(c,brim,"#ead6a5",ink,3.2);
 poly(c,points.map(([x,y,z])=>project([x*.84,y-.036,z*.90])),"#9a7159",ink,1.8);
 const deck=(x,z,w,d,y,color,border=ink)=>poly(c,[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]].map(project),color,border,1.7);
 for(let j=0;j<8;j++)deck(0,-1.034+j*.271,1.08-.13*Math.abs(j-3.8),.019,.386,"#e0aa72",null);
 deck(0,-.86,1.11,.24,.527,"#ded0ad");
 deck(-.29,-.86,.025,.185,.534,"#a89b80",null);deck(.29,-.86,.025,.185,.534,"#a89b80",null);
 deck(0,-.45,.525,.24,.498,"#d8c7a9");
 deck(0,.44,.68,.23,.54,"#526e7b");
 deck(0,.81,.89,.32,.62,"#d6ddcc");
 if(cos>.18){
  poly(c,[[-.44,.59,.64],[.44,.59,.64],[.37,.80,.73],[-.37,.80,.73]].map(project),"#b1c8ca",ink,1.7);
 }
 const torso=project([0,.69,-.30]),head=project([0,1.12,-.29]);
 paint(c,`M${torso[0]-9} ${torso[1]-15}Q${torso[0]} ${torso[1]-21} ${torso[0]+9} ${torso[1]-15}L${torso[0]+16} ${torso[1]-5}L${torso[0]+12} ${torso[1]+3}L${torso[0]+10} ${torso[1]+15}Q${torso[0]} ${torso[1]+20} ${torso[0]-10} ${torso[1]+15}L${torso[0]-12} ${torso[1]+3}L${torso[0]-16} ${torso[1]-5}Z`,"#c6bca4",ink,2.2);
 line(c,[[torso[0],torso[1]-11],[torso[0]+sin*3,torso[1]+14]],"#8d8c80",1.7);
 line(c,[[torso[0]-8,torso[1]+2],[torso[0]-15*sin,torso[1]+5]],"#f4e5bd",3);
 oval(c,head[0],head[1],8.5,9.3,"#cb956e",ink,1.7);
 const nose=Math.sign(sin)*Math.min(6,Math.abs(sin)*7);
 if(cos<.15){oval(c,head[0]+nose,head[1]+.8,1.1,1.1,ink);line(c,[[head[0]+nose,head[1]+4],[head[0]+nose+2,head[1]+4]],"#945f58",1)}
 paint(c,`M${head[0]-10} ${head[1]-1}Q${head[0]-10} ${head[1]-13} ${head[0]} ${head[1]-12}Q${head[0]+11} ${head[1]-13} ${head[0]+10} ${head[1]-2}Z`,"#405775",ink,1.7);
 line(c,[[head[0]-9,head[1]-2],[head[0]+11,head[1]-2]],"#3b4b60",2.7);
 const ox=project([0,.49,-1.367]);
 paint(c,`M${ox[0]-10} ${ox[1]-5}Q${ox[0]} ${ox[1]-11} ${ox[0]+10} ${ox[1]-5}L${ox[0]+9} ${ox[1]+13}L${ox[0]-8} ${ox[1]+13}Z`,"#40586d",ink,2.0);
}
export function paperBoat(parent){
 const frames=Array.from({length:steps},(_,i)=>texture(artwork(294,243,c=>helmArt(c,i*tau/steps))));
 const mat=new T.SpriteMaterial({map:frames[0],transparent:true,alphaTest:.07,depthWrite:false,toneMapped:false});
 const boat=new T.Sprite(mat);boat.scale.set(5.65,4.65,1);boat.center.set(.5,.172);boat.userData.frames=frames;parent.add(boat);
 return boat;
}
export function poseBoat(boat,view,heading,roll,day,chart){
 const yaw=chart?0:Math.atan2(boat.position.x-view.position.x,boat.position.z-view.position.z);
 const n=boatFrame(heading-yaw);boat.material.map=boat.userData.frames[n];
 boat.material.rotation=chart?-heading:-roll*.75;
 boat.material.color.setRGB(.65+.35*day,.70+.30*day,.82+.18*day);
}
export function paperBuoy(parent){
 return sprite(parent,artwork(76,84,c=>{
  oval(c,38,49,26,18,"#e7c29a",ink,3);oval(c,38,45,26,16,vermilion,ink,3);
  oval(c,38,45,12,7,"#8c8d86",ink,2);line(c,[[31,35],[32,43]],cream,7);line(c,[[45,50],[57,53]],cream,7);
 }),0,.42,0,.96,1.05,null,.36);
}
export function paintedHarbor(parent,locations){
 const toned=[],art=[],grounds=[],shore=[];
 const base=new T.Group();parent.add(base);
 const dockSheet=artwork(154,228,dockArt), islandSheets=locations.map((_,i)=>artwork(508,332,c=>printIsland(c,i)));
 const land=locations.map(([x,z],i)=>{
  const center=new T.Vector3(x,0,z),dock=new T.Vector3(x,0,z+8.3);
  const ground=flat(base,artwork(402,332,c=>floorArt(c,i)),x,.12,z,16.5,14.1,toned);
  grounds.push(ground);
  const object=sprite(base,islandSheets[i],x,0,z-1.3,15.4,10.07,toned,.219);
  object.userData.landmarkIndex=i;art.push(object);
  flat(base,dockSheet,x,.26,z+6.19,2.55,3.73,toned);
  return {center,dock,object};
 });
 const strips=[0,1,2,3].map(n=>artwork(513,258,c=>bankSheet(c,n,false)));
 const horizon=artwork(513,258,c=>bankSheet(c,5,true));
 const boundary=[[0,-55],[0,63],[-52,4],[52,4]];
 for(let side=0;side<boundary.length;side++){
  const [x,z]=boundary[side],across=side<2;
  for(let i=-2;i<=2;i++){
   const offset=i*24;
   shore.push(sprite(base,strips[(i+2+side)%4],x+(across?offset:0),0,z+(across?0:offset),28,14.08,toned,.113));
   shore.push(sprite(base,horizon,x+(across?offset*1.18:12*Math.sign(x)),.25,z+(across?11*Math.sign(z):offset*1.18),35,17.60,toned,.12));
  }
  const sand=artwork(480,90,c=>{
   box(c,0,13,480,77,"#a09b83");
   paint(c,"M0 25Q59 13 110 21Q156 8 211 21Q262 9 310 21Q365 11 409 21Q452 12 480 24L480 89L0 89Z","#b8ae8e","#5e6867",3);
   paint(c,"M0 8Q59 0 110 9Q158 0 211 10Q265 1 310 10Q363 1 410 10Q450 1 480 12",null,"#d9dfbf",2);
  });
  const ribbon=flat(base,sand,x,.04,z,121,7.10,toned);
  ribbon.rotation.z=side===0?Math.PI:side===1?0:side===2?Math.PI*.5:-Math.PI*.5;
 }
 const mountain=sprite(base,artwork(640,264,fuji),-51,2,-95,66,27.2,toned,.085);
 shore.push(mountain);
 const light=sprite(base,artwork(92,92,c=>{
  const grad=c.createRadialGradient(46,46,1,46,46,44);
  grad.addColorStop(0,"#fff0b7");grad.addColorStop(.18,"#f9d6939c");grad.addColorStop(1,"#f6ba6200");
  c.fillStyle=grad;c.fillRect(0,0,92,92);
 }),land[6].center.x,5.52,land[6].center.z-1.28,3.2,3.2,null);
 const beam=sprite(base,artwork(314,102,c=>{
  const g=c.createLinearGradient(18,0,309,0);g.addColorStop(0,"#ffdc9bb5");g.addColorStop(.61,"#efc08034");g.addColorStop(1,"#e8b16e00");
  paint(c,"M5 51L309 15V87Z",g,null);
  paint(c,"M6 51L308 36V66Z",g,null);
 }),0,5.44,land[6].center.z-1.27,10.2,3.32,null);
 beam.center.set(.018,.5);
 function tick(day,time,chart){
  for(const mat of toned)mat.color.setRGB(.52+.48*day,.59+.41*day,.79+.21*day);
  for(const layer of [...art,...shore])layer.visible=!chart;
  light.visible=!chart&&day<.99;light.material.opacity=(1-day)*(.55+.35*Math.cos(time*.26));
  const sweep=Math.sin(time*tau/24+.47);
  beam.visible=light.visible;
  beam.scale.x=10.2*Math.max(.06,Math.abs(sweep));
  beam.material.rotation=sweep>0?-.15:Math.PI+.15;
  beam.material.opacity=(1-day)*(.22+.47*Math.abs(sweep));
 }
 return {land,tick,groundQuads:grounds,art};
}
export function paintRoom(canvas,index,links){
 const w=1100,h=620, [roof,wall,red]=palettes[index];
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext("2d");c.lineJoin="round";c.lineCap="round";
 box(c,0,0,w,h,"#dfceaa");
 box(c,73,56,954,421,navy,ink,10);
 box(c,102,87,896,348,wall,ink,4);
 for(let j=0;j<5;j++)screen(c,120+j*182,108,126,259,j%2?"#e6c795":"#edd7ae");
 for(let j=0;j<3;j++){const x=242+j*310;box(c,x-97,231,194,154,"#776861",ink,5);box(c,x-84,245,168,119,"#efe0b3",ink,3);}
 if(index===0){lettering(c,"PLAYROOM",242,281,22,vermilion);oval(c,242,324,47,16,"#78917e",ink,2);}
 else if(index===6){c.save();c.translate(242,349);c.scale(.43,.43);lighthouse(c,0,0);c.restore();}
 else {c.save();c.translate(241,340);c.scale(.60,.54);pagoda(c,0,0,115,139,[roof,wall,red]);c.restore();}
 for(let j=0;j<3;j++){
  const x=242+j*310;
  if(j){paint(c,`M${x-59} 287h118v37h-118Z`,j===1?roof:red,ink,2);lettering(c,j===1?"WORKS":"NOTES",x,306,16);}
  const words=(links[j]??links[0])?.[0]??"Read the project";
  lettering(c,words,x,351,15,navy,"system-ui");
  bulb(c,x,104,43);
 }
 for(let j=0;j<6;j++)line(c,[[82,435+j*28],[1020,435+j*28]],"#b39678",2);
 paint(c,"M76 71H1024L1001 105H97Z","#455465",ink,3);
}
