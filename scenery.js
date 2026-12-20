import * as T from "three";
const mat=new Map();
const M=c=>{if(!mat.has(c))mat.set(c,new T.MeshLambertMaterial({color:c,flatShading:true}));return mat.get(c)};
export function mesh(p,g,c,x,y,z){const m=new T.Mesh(g,M(c));m.position.set(x,y,z);p.add(m);return m}
export const box=(p,x,y,z,a,b,c,col)=>mesh(p,new T.BoxGeometry(a,b,c),col,x,y,z);
const cyl=(p,x,y,z,a,b,h,c,n=12)=>mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z);
const sphere=(p,x,y,z,r,c)=>mesh(p,new T.IcosahedronGeometry(r,0),c,x,y,z);
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
export function illum(scene,room=false){
 scene.add(new T.HemisphereLight(room?0xffe6b0:0x9fb8ff,0x222d50,room?1.8:1.12));
 const moon=new T.DirectionalLight(0xc1d3ff,room?1.15:2.08);moon.position.set(38,32,-33);scene.add(moon);
 const rim=new T.DirectionalLight(0xffbe87,room?1.3:.56);rim.position.set(-18,12,25);scene.add(rim);
}
const luminance=new Map();
function luminous(o,c){if(!luminance.has(c))luminance.set(c,new T.MeshBasicMaterial({color:c,toneMapped:false}));o.material=luminance.get(c);return o}
let glowTex;
function glowTexture(){
 if(glowTex)return glowTex;
 const size=64,p=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,r=Math.hypot((x+.5)/32-1,(y+.5)/32-1);
  p[i]=255;p[i+1]=214;p[i+2]=122;p[i+3]=Math.max(0,Math.floor(255*Math.pow(Math.max(0,1-r),1.8)));
 }
 glowTex=new T.DataTexture(p,64,64);glowTex.needsUpdate=true;return glowTex;
}
const glowPlane=new T.PlaneGeometry(1,1);
const glowSurface=new T.MeshBasicMaterial({color:0xffcf8a,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
function glow(p,x,y,z,r,pool=false){
 const material=glowSurface.clone();material.map=glowTexture();material.opacity=pool?.64:.88;material.depthTest=pool;
 const m=new T.Mesh(glowPlane,material);m.position.set(x,y,z);m.scale.set(pool?r*1.8:r,r,1);
 if(pool)m.rotation.x=-Math.PI/2;else m.userData.billboard=true;
 m.renderOrder=pool?2:3;p.add(m);return m;
}
function lantern(p,x,y,z,seed=0){
 cyl(p,x,y+.49,z,.048,.052,1.01,0x332f43,6);
 luminous(box(p,x,y+1.06,z,.19,.26,.19,0xffdda0),seed%3?0xffd481:0xffe3ad);
 box(p,x,y+1.21,z,.25,.061,.25,0x3a354f);
 box(p,x,y+.93,z,.24,.06,.24,0x3a354f);
 glow(p,x,y+.02,z,3.5,true);glow(p,x,y+1.05,z,.73);
}
export const points=[[-24,-12],[1,-23],[25,-9],[-23,15],[1,8],[25,18],[-2,31]];
const tones=[0x91a767,0xa8a7ca,0xd1a18e,0xa4ad80,0xadad72,0x84b29c,0x91a77d];
const grass=[0x739265,0x888cae,0xb48576,0x819a69,0x938a5d,0x5b987f,0x658861];
export const random=(i,seed=0)=>{const n=Math.sin(i*29.9817+seed*53.089)*41993.138;return n-Math.floor(n)};
const outline=(i,a,r)=>r*(1+.12*Math.sin(3*a+i*.918)+.07*Math.cos(5*a-i*.4)+.03*Math.sin(9*a+i));
const terrainMaterials=new Map();
function terrain(p,i,layers,col){
 const n=48,pos=[],idx=[];
 for(const [r,y] of layers)for(let k=0;k<n;k++){const a=k/n*Math.PI*2, rr=outline(i,a,r);pos.push(Math.cos(a)*rr,y,Math.sin(a)*rr*.8)}
 for(let j=0;j<layers.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n,c=b+n,d=a+n;idx.push(a,d,b,b,d,c)}
 const center=pos.length/3;pos.push(0,layers.at(-1)[1],0);for(let k=0;k<n;k++){const a=(layers.length-1)*n+k,b=(layers.length-1)*n+(k+1)%n;idx.push(a,center,b)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const o=mesh(p,g,col,0,0,0);if(!terrainMaterials.has(col))terrainMaterials.set(col,new T.MeshLambertMaterial({color:col,flatShading:true,side:T.DoubleSide}));o.material=terrainMaterials.get(col);return o;
}
function ring(p,i,r,y,color,opacity){const a=[];for(let k=0;k<65;k++){const t=k/64*2*Math.PI,rr=outline(i,t,r);a.push(new T.Vector3(Math.cos(t)*rr,y,Math.sin(t)*rr*.8))}const o=new T.Line(new T.BufferGeometry().setFromPoints(a),new T.LineBasicMaterial({color,transparent:true,opacity}));p.add(o);return o}
function pine(p,x,y,z,h,c){const g=group(p,x,y,z);cyl(g,0,h*.22,0,.12,.16,h*.6,0x80684e,7);cyl(g,0,h*.63,0,0,h*.36,h*.9,c,7);cyl(g,0,h*.94,0,0,h*.28,h*.65,c===0x4e7767?0x658d70:0x80a580,7);return g}
function roof(p,x,y,z,w,h,d,c){const g=new T.CylinderGeometry(w/Math.sqrt(2),w/Math.sqrt(2),d,3);const m=mesh(p,g,c,x,y,z);m.rotation.z=Math.PI/2;m.rotation.y=Math.PI/2;m.scale.z=h/w*2;return m}
function cabin(p,x,z,w,d,h,wall,roofColor){
 const g=group(p,x,0,z);
 box(g,0,h/2,0,w,h,d,wall);
 box(g,0,.09,0,w+.13,.18,d+.12,0x6b6963);
 for(let k=0;k<5;k++){const y=.24+k*(h-.27)/5;
 box(g,0,y,d*.5+.033,w+.04,.046,.04,k%2?0x8d8179:0x9b8d7b);
 box(g,w*.5+.022,y,0,.042,.046,d+.045,0x827873)}
 for(const a of [-1,1]){box(g,a*(w*.5-.045),h/2,d*.5+.043,.13,h,.095,0x786c69);
 box(g,a*(w*.5-.05),h-.07,d*.41,.18,.11,d*.23,0x6f6764)}
 const l=box(g,0,h+.52,-d*.25,w+.34,.20,d*.64,roofColor);l.rotation.x=-.54;
 const r=box(g,0,h+.52,d*.25,w+.34,.20,d*.64,roofColor);r.rotation.x=.54;
 for(const side of [-1,1])for(let j=0;j<5;j++){const z=side*(.13+j*d*.067);const strip=box(g,0,h+.8-Math.abs(z)*.57,z,w+.38,.074,.083,j%2?0x30374b:roofColor);strip.rotation.x=side*.54}
 box(g,0,h+.84,0,w+.37,.11,.13,0x37394d);
 box(g,.07,.58,d/2+.040,.57,1.09,.08,0x835947);
 box(g,.235,.53,d/2+.091,.045,.055,.033,0xd5a674);
 for(const a of [-w*.31,w*.31]){
  box(g,a,h*.63,d/2+.043,.67,.63,.09,0x383747);
  luminous(box(g,a,h*.63,d/2+.102,.52,.48,.036,0xffd380),0xffd380);
  box(g,a,h*.63,d/2+.13,.043,.49,.019,0x744f47);
  box(g,a,h*.63,d/2+.136,.53,.037,.027,0x744f47);
  box(g,a,h*.63-.33,d/2+.145,.7,.078,.13,0xcbb193);
  const side=Math.sign(a);box(g,side*(w*.5+.052),h*.63,-.26,.095,.57,.60,0x383747);
  luminous(box(g,side*(w*.5+.111),h*.63,-.26,.034,.43,.45,0xf2b96a),0xf2b96a);
  box(g,side*(w*.5+.136),h*.63,-.26,.031,.43,.032,0x69494c);
 }
 luminous(box(g,.41,.99,d/2+.13,.092,.15,.07,0xffce77),0xffce77);
 glow(g,0,.015,d/2+.66,2.7,true);
 return g;
}
function landmark(p,i){
 if(i===0){const g=group(p,0,.1,0);cyl(g,0,.54,0,2.04,2.02,.29,0x325f63,8);cyl(g,0,.8,0,1.84,1.95,.25,0x678a73,8);for(let j=0;j<4;j++){const a=j*Math.PI/2;box(g,Math.sin(a)*2.15,.48,Math.cos(a)*2.15,.56,.69,.53,0xe3b588)}
 for(let j=0;j<3;j++){const m=box(g,-.61+j*.63,1.03,.2,.48,.052,.67,0xffeac0);m.rotation.y=j*.30}
 const m=box(g,-1.25,1.9,-.62,1.3,2.0,.17,0xf7e6c2);m.rotation.y=-.32;m.rotation.z=.16;
 const a=sphere(g,-1.24,2.07,-.48,.22,0xa54437);a.scale.set(.95,1,.21);
 for(let j=0;j<4;j++)cyl(g,.8,1+.075*j,.56,.27,.27,.076,j%2?0xe6c58e:0x713d49);
 }else if(i===1){const g=cabin(p,0,0,4.15,3,2,0xa0a9bd,0x526b89);box(g,0,1.26,1.57,2.7,1.3,.12,0x263e67);box(g,0,1.26,1.65,2.44,1.08,.06,0xf3bc80);
 cyl(g,-1.12,2.7,0,.85,.85,.25,0x294161,14).rotation.x=Math.PI/2;cyl(g,-1.12,2.7,.16,.64,.64,.1,0xcac1bc,14).rotation.x=Math.PI/2;
 }else if(i===2){const g=group(p,.15,0,-.1);const screen=group(g,0,2.17,0);screen.rotation.z=-.13;box(screen,0,0,0,2.32,4.12,.28,0x664154);box(screen,0,0,.17,2.12,3.86,.11,0xf8ddce);box(screen,0,.83,.251,1.7,1.08,.03,0x362844);box(screen,-.38,.69,.276,.6,.08,.025,0xfbe9c2);box(screen,0,-.45,.26,.86,.86,.05,0xd47e82);for(let x=0;x<2;x++)for(let z=0;z<2;z++)box(screen,x*.26-.13,-.29-z*.27,.30,.15,.14,.018,0xffe8d4);cyl(g,0,.21,0,2.2,2.3,.25,0xc08c7e,10);
 }else if(i===3){cabin(p,-.05,0,4.12,3.2,2.28,0xf2dbad,0xd28f66);box(p,-1.35,2.87,-.7,.41,1.18,.38,0x73584e);
 }else if(i===4){const g=group(p,0,.31,0);const t=box(g,0,.65,0,4.1,.21,2.9,0x967654);for(const x of [-1.65,1.65])for(const z of [-1,1])box(g,x,.28,z,.18,.6,.18,0x967654);for(const x of [-.77,.77]){box(g,x,.87,0,1.52,.13,1.64,0xf2e3b7);for(let j=0;j<5;j++)box(g,x,.949,-.55+j*.25,1.09,.015,.025,0xa99178)}
 box(g,.85,.975,.14,.09,.09,1.45,0x743b6e).rotation.y=.36;
 }else if(i===5){const grid=group(p,0,.38,0);box(grid,0,-.1,0,4.05,.23,4.05,0x735943);for(let x=0;x<6;x++)for(let z=0;z<6;z++)box(grid,(x-2.5)*.62,.04,(z-2.5)*.62,.62,.105,.62,(x+z)%2?0x4c7d72:0xe4d4a0);
 for(const [x,z,c] of [[-.94,.94,0x263f4c],[.94,-.94,0xf4e8c8]]){cyl(grid,x,.19,z,.4,.47,.25,c);cyl(grid,x,.58,z,.22,.34,.65,c);sphere(grid,x,.99,z,.43,c)}
 }else{cabin(p,-1.42,.11,2.6,2.38,1.95,0xf4e0b5,0xc16c55);cyl(p,.95,2,-.33,.72,1.06,3.8,0xf0dbb2,12);cyl(p,.95,1.18,-.33,.93,1,.48,0xb96355,12);cyl(p,.95,2.58,-.33,.82,.88,.42,0xb96355,12);cyl(p,.95,3.97,-.33,.93,.9,.25,0x70524a,12);luminous(cyl(p,.95,4.37,-.33,.61,.61,.62,0xf1ba69,10),0xffd488);glow(p,.95,4.38,-.33,2.2);cyl(p,.95,4.88,-.33,0,.84,.49,0xaf6255,10);}
}
export function island(scene,i,preset){
 const [x,z]=points[i];const p=group(scene,x,0,z);p.userData.index=i;
 terrain(p,i,[[7.95,-.65],[8.25,.06],[7.85,.31]],0xa1a885);
 terrain(p,i,[[7.89,.301],[7.58,.54]],0xe0c99b);
 terrain(p,i,[[7.03,.545],[6.66,.73]],tones[i]);
 ring(p,i,8.65,.06,0xfff5da,.63);ring(p,i,9.12,.049,0xe2ecdc,.36);
 for(let j=0;j<27;j++){
  const a=random(j+5,i)*Math.PI*2,r=4.05+2.25*random(j+22,i);const x=Math.cos(a)*r,z=Math.sin(a)*r*.74;
  if(z>2.5&&Math.abs(x)<1.8)continue;
  if(j<13)pine(p,x,.72,z,.9+1.12*random(j+11,i),j%3?0x4e7767:0x648c68);
  else{const q=sphere(p,x,.73,z,.19+.37*random(j+43,i),j%2?grass[i]:0xa99e83);q.scale.set(1.12,.52,.83)}
 }
 const town=group(p,0,.73,0);
 if(i===0){cabin(town,-1.18,-1.25,3.26,2.96,2.04,0xd0b993,0x455b57);landmark(group(town,1.3,0,1.63),i)}
 else if(i===2){cabin(town,-1.38,-1.2,3.03,2.37,2.4,0xa2888e,0x604970);landmark(group(town,1.8,0,1.03),i)}
 else if(i===4){cabin(town,-.42,-1.4,3.22,2.48,1.90,0xc4b19d,0x504350);landmark(group(town,.9,0,1.4),i)}
 else if(i===5){cabin(town,-1.2,-1.5,2.27,1.7,1.68,0xc2baa5,0x3c6167);landmark(group(town,1.2,0,1.28),i)}
 else landmark(town,i);
 // Stepped quay, stepping stones, planters, dockside lanterns and fencing.
 for(let n=0;n<4;n++)box(p,0,.61-n*.121,4.19+n*.31,1.28,.16,.37,0x9998a1);
 for(let n=0;n<7;n++){const z=2.25+n*.29,x=-.30*Math.sin(n*.51);
  const stone=cyl(p,x,.745,z,.24,.29,.049,n%2?0xbeb09a:0x9c9aa0,7);stone.scale.z=.78;}
 for(const side of [-1,1]){
  lantern(p,side*1.03,.26,6.78,i);
  lantern(p,side*3.3,.70,2.77,i+1);
  for(let c=0;c<6;c++){const a=(.32+c*.137)*Math.PI,x=side*Math.cos(a)*5.48,z=Math.sin(a)*4.17;
   if(Math.abs(x)<1.11)continue;
   box(p,x,.97,z,.088,.48,.088,0x5c585a);
   if(c!==5){const b=(.32+(c+1)*.137)*Math.PI,x2=side*Math.cos(b)*5.48,z2=Math.sin(b)*4.17;
    if(x*x2>0&&Math.abs(x2)>1.11){const v=box(p,(x+x2)/2,1.08,(z+z2)/2,Math.hypot(x2-x,z2-z),.062,.068,0x8d827c);v.rotation.y=-Math.atan2(z2-z,x2-x)}}
  }
  for(let n=0;n<3;n++){
    const x=side*(3.12+n*.54),z=1.9+Math.cos(n)*.3;
    const pot=cyl(p,x,1.00,z,.24,.20,.44,0x8b6457,7);sphere(p,x,1.29,z,.31,grass[i]);
    if(n===1){const crate=box(p,side*1.04,.48,5.99,.42,.36,.47,0x9d7455);crate.rotation.y=.21*side;}
  }
 }
 
 // One readable dock on each southern shore.
 for(let j=0;j<9;j++)box(p,0,.23,4.8+j*.28,1.48,.11,.253,j%2?0xb68663:0xc2946c);
 for(const x of [-.67,.67])for(const z of [5.18,6.91])cyl(p,x,.20,z,.095,.095,.75,0x745c4c,8);
 return {object:p,center:new T.Vector3(x,0,z),dock:new T.Vector3(x,0,z+8.3)};
}
export function distantShore(p){
 for(let i=0;i<20;i++){
  const x=-116+i*12.2,z=-65-8*random(i,3);
  const g=group(p,x,0,z);terrain(g,i,[[10.2,-.34],[10.6,.13],[9.6,.7]],i%3?0x3e5371:0x4c5e7c);
  for(let j=0;j<8;j++){const x=-7+14*random(j,i),z=-4.6+7.5*random(j+18,i);
   if(j===3&&i%3===0){cabin(g,x,z,1.65,1.26,1.53,0x697384,0x485571);continue}
   pine(g,x,.61,z,.95+2.2*random(j+12,i),j%2?0x425d78:0x566985)
  }
 }
}
export function boat(scene){
 const b=group(scene), navy=0x182943, enamel=0xdccbb0, stripe=0x936157, wood=0x906d55;
 // The bow is +Z, matching the steering and the chase camera.
 function shell(y,h,sx,sz,color){
  const plan=new T.Shape().moveTo(-.62,-1.14).lineTo(.62,-1.14)
   .quadraticCurveTo(.80,-.70,.72,.24).quadraticCurveTo(.65,1.04,0,1.73)
   .quadraticCurveTo(-.65,1.04,-.72,.24).quadraticCurveTo(-.80,-.70,-.62,-1.14);
  const geo=new T.ExtrudeGeometry(plan,{depth:h,bevelEnabled:true,bevelSegments:1,bevelSize:.045,bevelThickness:.027,curveSegments:5});
  geo.rotateX(-Math.PI/2);geo.rotateY(Math.PI);
  const m=mesh(b,geo,color,0,y,0);m.scale.set(sx,1,sz);return m;
 }
 shell(-.06,.25,.88,.99,navy);shell(.16,.10,.99,1,stripe);shell(.27,.15,1,1,enamel);
 shell(.42,.025,.89,.94,0x465267);
 // Stern bench, planked cockpit and padded rails.
 box(b,0,.46,-.88,1.17,.095,.21,wood);
 box(b,0,.46,-1.15,1.16,.075,.085,navy);
 for(let i=0;i<6;i++)box(b,(i-2.5)*.18,.46,-.02,.17,.035,1.16,i%2?0xa68062:0xb18a66);
 for(const x of [-1,1]){
  box(b,x*.66,.49,-.37,.102,.12,1.17,enamel);
  const rail=box(b,x*.51,.49,.66,.102,.11,.84,enamel);rail.rotation.y=-x*.35;
  box(b,x*.65,.56,-.69,.065,.032,.19,0x63717b);
  box(b,x*.56,.51,-1.03,.19,.038,.075,0x6b7482)
 }
 for(let i=0;i<4;i++)box(b,0,.473,1.11+i*.095,.59-i*.106,.039,.09,i%2?0xc09670:0xba8a65);
 box(b,0,.54,1.41,.28,.048,.078,0x7a7786);
 luminous(box(b,-.57,.55,.79,.086,.071,.12,0xffa1a3),0xdd6e67);luminous(box(b,.57,.55,.79,.086,.071,.12,0x74c9ad),0x88cfb2);
 // Helm console, upright windscreen with frame and little lit instruments.
 box(b,0,.62,.43,.57,.32,.34,0xc7a787);box(b,0,.77,.46,.62,.057,.35,navy);
 const glass=new T.Mesh(new T.BoxGeometry(.66,.27,.022),new T.MeshLambertMaterial({color:0x6b9db2,transparent:true,opacity:.39,depthWrite:false}));
 glass.position.set(0,.91,.61);glass.rotation.x=-.30;b.add(glass);
 for(const x of [-.345,.345]){const post=box(b,x,.91,.61,.026,.27,.027,0xa4b4b9);post.rotation.x=-.30;}
 box(b,0,1.036,.572,.71,.027,.028,0xb4b4a9);
 for (let i=0;i<3;i++)luminous(box(b,(i-1)*.1,.76,.251,.037,.027,.018,0xffdbaa),i===1?0xc9e5e4:0xf5cb88);
 const wheel=mesh(b,new T.TorusGeometry(.132,.017,6,12),0x242f43,0,.817,.169);wheel.rotation.x=-.17;
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const spoke=box(b,Math.cos(a)*.052,.817+Math.sin(a)*.052,.168,.104,.021,.027,0x2c3242);spoke.rotation.z=a}
 // Driver, with a saffron jacket, cap and hands at the wheel.
 const driver=group(b,0,.52,-.26);
 box(driver,0,.035,-.03,.47,.10,.46,0x463f52);box(driver,0,.171,-.24,.49,.33,.075,0x4e495b);
 for(const k of [-1,1]){
  box(driver,k*.121,.18,.16,.17,.158,.35,0x30425b);
  box(driver,k*.12,.113,.29,.15,.11,.25,0x25384f);
 }
 const torso=box(driver,0,.353,-.035,.384,.44,.23,0xa85c43);torso.rotation.x=.10;
 box(driver,0,.408,-.16,.372,.075,.024,0xc58d5d);
 box(driver,0,.517,-.04,.24,.078,.23,0xc49469);
 cyl(driver,0,.584,-.025,.078,.088,.12,0xc89976,7);
 const head=mesh(driver,new T.SphereGeometry(.153,8,6),0xc89674,0,.712,-.008);head.scale.z=.89;
 const hair=mesh(driver,new T.SphereGeometry(.159,8,5),0x3b3541,0,.738,-.04);hair.scale.set(1,.81,.77);
 const brim=cyl(driver,0,.802,-.032,.223,.213,.037,0xcead74,10);brim.scale.z=1.10;
 cyl(driver,0,.855,-.028,.126,.159,.10,0xc8a16b,9);
 cyl(driver,0,.827,-.028,.16,.168,.034,0x72544c,9);
 for(const k of [-1,1]){
  const arm=box(driver,k*.205,.344,.11,.117,.115,.325,0xa85c43);arm.rotation.x=.21;arm.rotation.y=-k*.20;
  box(driver,k*.108,.31,.409,.102,.091,.114,0xc89976);
 }
 // Outboard housing, trim, prop shaft and navigation lamp above the stern.
 box(b,0,.39,-1.25,.44,.19,.24,0x465b70);
 box(b,0,.53,-1.36,.41,.33,.30,navy);box(b,0,.71,-1.35,.39,.071,.28,0x687780);
 box(b,0,.60,-1.525,.29,.033,.021,0xad7a67);
 for(let i=0;i<3;i++)box(b,0,.51-.034*i,-1.52,.19,.013,.019,0x84919d);
 box(b,0,.16,-1.36,.17,.35,.18,0x29354b);
 box(b,0,.043,-1.51,.31,.06,.15,0x5b6475);
 cyl(b,-.42,.68,-1.031,.019,.026,.36,0x5e697a,7);
 luminous(sphere(b,-.42,.88,-1.031,.056,0xffdfa2),0xffd79b);
 batchStatic(b);
 return b;
}
export function interior(i){
 const s=new T.Scene();s.background=new T.Color(i===1?0x1e2743:0x2c3a52);illum(s,true);
 box(s,0,-.25,0,13,.38,9,0xb59873);
 for(let x=-6;x<=6;x+=.6)box(s,x,-.057,0,.018,.014,9,0x847c69);
 box(s,0,2.13,-4.4,13,4.3,.18,i===1?0x6c788c:0xbeb897);box(s,-6.42,2.05,-.98,.17,4.14,6.9,0x9eae99);
 for(const x of [-4.25,0,4.25]){
  box(s,x,1.12,-1.3,2.4,2.28,1.61,0x875f4c);box(s,x,2.26,-1.30,2.49,.18,1.67,0xd1b68c);
  box(s,x,3.17,-4.25,2.35,1.38,.16,0x6c6152);box(s,x,3.17,-4.15,2.1,1.15,.04,0xe9dab4);
 }
 const g=group(s,0,2.39,-1.05);g.scale.setScalar(.57);landmark(g,i);
 cyl(s,0,-.036,2.02,2.28,2.28,.035,0xb66c58,32);
 for(const x of [-4.3,4.3]){const g=group(s,x,2.37,-1.2);for(let j=0;j<4;j++){const o=box(g,(j-1.5)*.17,.44,0,.14,.87,.56,[0x38626d,0xba6e58,0xaaa178,0xf1d49b][j]);o.rotation.z=.05*(j-2)}}
 for(let j=0;j<3;j++){mesh(s,new T.SphereGeometry(.22,8,8),0xffd698,-4+j*4,4.16,-1);}
 return s;
}

// Bake stationary props into material batches so the sailing camera does not
// submit hundreds of individual trees and blocks on mobile.
export function batchStatic(root){
 root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(), groups=new Map(), used=[];
 root.traverse(m=>{if(!m.isMesh||Array.isArray(m.material)||m.material.transparent)return;
  const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
  geo.applyMatrix4(inverse.clone().multiply(m.matrixWorld));
  const bucket=groups.get(m.material)||{pos:[],norm:[],size:0};
  const p=geo.getAttribute("position").array,n=geo.getAttribute("normal").array;
  bucket.pos.push(p);bucket.norm.push(n);bucket.size+=p.length;groups.set(m.material,bucket);geo.dispose();used.push(m)
 });
 used.forEach(m=>{m.removeFromParent();m.geometry.dispose()});
 for(const [material,b] of groups){
  const p=new Float32Array(b.size),n=new Float32Array(b.size);let offset=0;
  b.pos.forEach((a,i)=>{p.set(a,offset);n.set(b.norm[i],offset);offset+=a.length});
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("normal",new T.BufferAttribute(n,3));g.computeBoundingSphere();root.add(new T.Mesh(g,material));
 }
}
