import * as T from "three";
const mat=new Map();
// Two broad paint values and a narrow ink-like edge on turned surfaces.
// This runs in the existing Lambert pass, including the batched coast.
function celPaint(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 printPosition;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
   printPosition=(modelMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>
  `);
  shader.fragmentShader='varying vec3 printPosition;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 brushKey=normalize(mat3(viewMatrix)*vec3(.55,.76,-.40));
   float brushLight=dot(normal,brushKey);
   float brushStep=.63+.22*smoothstep(-.23,-.08,brushLight)+.24*smoothstep(.23,.34,brushLight);
   float brushEdge=1.-smoothstep(.045,.28,abs(dot(normal,normalize(vViewPosition))));
   vec3 texel=floor(printPosition*55.);
   float paper=fract(sin(dot(texel,vec3(14.13,31.17,92.81)))*15361.57);
   float tooth=.88+.18*paper;
   float grainPos=dot(printPosition,vec3(4.6,14.8,3.4))+.27*sin(printPosition.y*7.+printPosition.z*2.);
   float hatch=1.-smoothstep(.08,.31,abs(fract(grainPos+.5)-.5));
   hatch*=1.-smoothstep(.27,.68,fwidth(grainPos));
   float carved=1.-.20*hatch*(1.-smoothstep(-.40,.16,brushLight));
   vec3 ink=vec3(.040,.045,.033);
   vec3 brushTint=mix(vec3(.79,.86,.69),vec3(1.16,1.08,.85),smoothstep(-.22,.48,brushLight));
   outgoingLight=mix(outgoingLight*brushTint*brushStep*tooth*carved,ink,.43*brushEdge) ;
   #include <opaque_fragment>
  `);
 };
 material.customProgramCacheKey=()=> 'coast-woodblock-v2';
 return material;
}
const M=c=>{if(!mat.has(c))mat.set(c,celPaint(new T.MeshLambertMaterial({color:c,flatShading:true})));return mat.get(c)};
export function mesh(p,g,c,x,y,z){const m=new T.Mesh(g,M(c));m.position.set(x,y,z);p.add(m);return m}
export const box=(p,x,y,z,a,b,c,col)=>mesh(p,new T.BoxGeometry(a,b,c),col,x,y,z);
const cyl=(p,x,y,z,a,b,h,c,n=12)=>useSoft(mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z),c);
const sphere=(p,x,y,z,r,c)=>useSoft(mesh(p,new T.IcosahedronGeometry(r,1),c,x,y,z),c);
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
export function illum(scene,room=false){
 const ambient=new T.HemisphereLight(room?0xffe6b0:0x9fb8ff,0x222d50,room?1.8:1.12);scene.add(ambient);
 const moon=new T.DirectionalLight(0xc1d3ff,room?1.15:2.08);moon.position.set(38,32,-33);scene.add(moon);
 const rim=new T.DirectionalLight(0xffbe87,room?1.3:.56);rim.position.set(-18,12,25);scene.add(rim);
 return {ambient,key:moon,rim};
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
 m.userData.duskOpacity=material.opacity;m.renderOrder=pool?2:3;p.add(m);return m;
}
function lantern(p,x,y,z,seed=0){
 cyl(p,x,y+.49,z,.048,.052,1.01,0x332f43,6);
 luminous(box(p,x,y+1.06,z,.19,.26,.19,0xffdda0),seed%3?0xffd481:0xffe3ad);
 box(p,x,y+1.21,z,.25,.061,.25,0x3a354f);
 box(p,x,y+.93,z,.24,.06,.24,0x3a354f);
 glow(p,x,y+.02,z,3.5,true);glow(p,x,y+1.05,z,.73);
}
export const points=[[-24,-12],[1,-23],[25,-9],[-23,15],[-2,31],[25,18],[0,3]];
const tones=[0x6d8060,0x8d8272,0x9b7861,0x78886a,0x8a8b51,0x6e8b77,0x75875f];
const grass=[0x74865a,0x838264,0xa36d52,0x758456,0x9e874c,0x548176,0x697d4f];
export const random=(i,seed=0)=>{const n=Math.sin(i*29.9817+seed*53.089)*41993.138;return n-Math.floor(n)};
const outline=(i,a,r)=>r*(1+.12*Math.sin(3*a+i*.918)+.07*Math.cos(5*a-i*.4)+.03*Math.sin(9*a+i));
const terrainMaterials=new Map();
function terrain(p,i,layers,col){
 const n=80,pos=[],idx=[];
 for(const [r,y] of layers)for(let k=0;k<n;k++){const a=k/n*Math.PI*2, rr=outline(i,a,r);pos.push(Math.cos(a)*rr,y,Math.sin(a)*rr*.8)}
 for(let j=0;j<layers.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n,c=b+n,d=a+n;idx.push(a,d,b,b,d,c)}
 const center=pos.length/3;pos.push(0,layers.at(-1)[1],0);for(let k=0;k<n;k++){const a=(layers.length-1)*n+k,b=(layers.length-1)*n+(k+1)%n;idx.push(a,center,b)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const o=mesh(p,g,col,0,0,0);if(!terrainMaterials.has(col))terrainMaterials.set(col,celPaint(new T.MeshLambertMaterial({color:col,side:T.DoubleSide})));o.material=terrainMaterials.get(col);return o;
}
function ring(p,i,r,y,color,opacity){const a=[];for(let k=0;k<65;k++){const t=k/64*2*Math.PI,rr=outline(i,t,r);a.push(new T.Vector3(Math.cos(t)*rr,y,Math.sin(t)*rr*.8))}const o=new T.Line(new T.BufferGeometry().setFromPoints(a),new T.LineBasicMaterial({color,transparent:true,opacity}));o.userData.shorelineOpacity=opacity;p.add(o);return o}
// Soft, tiered silhouettes without high-poly leaf clusters.
function pine(p,x,y,z,h,c){
 const g=group(p,x,y,z);
 cyl(g,0,h*.22,0,.12,.16,h*.6,0x80684e,8);
 const profile=[[0,0],[.66,0],[.94,.08],[1,.19],[.88,.39],[.65,.63],[.33,.86],[.09,.98],[0,1]];
 for(const [y0,r,height,color] of [[.20,.36,.86,c],[.58,.274,.72,c===0x4e7767?0x658d70:0x80a580]]){
  const geo=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r*h,b*height*h)),10);
  useSoft(mesh(g,geo,color,0,y0*h,0),color);
 }
 return g;
}
export const cherryColors=[0x9c453f,0xbc6958,0xdd9782,0xefb9a0];
function bough(p,a,b,thickness,color){
 const d=new T.Vector3(...b).sub(new T.Vector3(...a));
 const twig=cyl(p,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,thickness*.48,thickness,d.length(),color,7);
 twig.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
}
function cherry(p,x,y,z,h,seed){
 const g=group(p,x,y,z);g.rotation.y=random(seed,33)*Math.PI*2;g.scale.setScalar(h);
 const bark=0x774956;
 bough(g,[0,0,0],[.05,.63,0],.073,bark);
 for(let j=0;j<4;j++){
  const a=j*Math.PI/2+random(j,seed)*.7,r=.25+random(j,seed+9)*.08;
  const bx=Math.cos(a)*r,bz=Math.sin(a)*r,by=.73+random(j,seed+4)*.16;
  bough(g,[.03,.38+random(j,seed+1)*.16,0],[bx,by,bz],.043,bark);
  const bloom=sphere(g,bx,by,bz,.23+random(j,seed+15)*.07,cherryColors[j]);
  bloom.scale.set(1.22,.70,1.05);
  const top=sphere(g,bx*.82,by+.17,bz*.76,.19,cherryColors[(j+2)%4]);
  top.scale.set(1.24,.77,1.05);
 }
 for(let j=0;j<5;j++){
  const a=j*2.4,r=.25+random(j,seed+12)*.39;
  const petal=sphere(g,Math.cos(a)*r,.027,Math.sin(a)*r,.045,cherryColors[j%4]);petal.scale.set(1,.15,.71);
 }
 return g;
}
function broadleaf(p,x,y,z,h,c,variant=0){
 const g=group(p,x,y,z);g.scale.setScalar(h);
 cyl(g,0,.31,0,.047,.085,.63,0x78684d,8);
 const widths=variant?[.18,.20,.22]:[.26,.30,.32];
 for(let i=0;i<3;i++){
  const a=i*2.4,spread=variant?.085:.16, up=variant?.64+i*.16:.68+i*.10;
  const crown=sphere(g,Math.cos(a)*spread,up,Math.sin(a)*spread,widths[i],i===1?0x81965b:c);
  crown.scale.set(1,variant?1.45:.80,1);
 }
 return g;
}
function roof(p,x,y,z,w,h,d,c){const g=new T.CylinderGeometry(w/Math.sqrt(2),w/Math.sqrt(2),d,3);const m=mesh(p,g,c,x,y,z);m.rotation.z=Math.PI/2;m.rotation.y=Math.PI/2;m.scale.z=h/w*2;return m}
function carvedRoof(g,w,d,h,color){
 const nx=10,nz=6,half=w*.5+.25;
 const sample=(x,t,side)=>new T.Vector3(x,h+.81-.47*Math.sin(t*1.23)+.212*t**3*Math.pow(Math.abs(x/half),3),side*t*(d*.52+.31));
 for(const side of [-1,1]){
  const p=[],ix=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const a=sample(half*(2*i/nx-1),j/nz,side);p.push(a.x,a.y,a.z);
   if(i===nx||j===nz)continue;
   const k=j*(nx+1)+i,down=k+nx+1;
   if(side>0)ix.push(k,down,k+1,k+1,down,down+1);else ix.push(k,k+1,down,k+1,down+1,down);
  }
  const roof=new T.BufferGeometry();roof.setAttribute("position",new T.Float32BufferAttribute(p,3));roof.setIndex(ix);roof.computeVertexNormals();
  useSoft(mesh(g,roof,color,0,0,0),color);
  // Black carved eave edges and thin repeating reed/tile ribs.
  for(let i=0;i<nx;i++){
   const u=sample(half*(2*i/nx-1),1,side),v=sample(half*(2*(i+1)/nx-1),1,side);
   bough(g,u.toArray(),v.toArray(),.052,0x392d26);
  }
  for(let i=1;i<=7;i++){
   const x=w*(i/8-.5), from=sample(x,.10,side), mid=sample(x,.51,side), to=sample(x,.945,side);
   from.y+=.012;mid.y+=.014;to.y+=.013;
   bough(g,from.toArray(),mid.toArray(),.019,0x554333);
   bough(g,mid.toArray(),to.toArray(),.020,0x5f4b35);
  }
 }
 rounded(g,0,h+.824,0,w+.43,.10,.14,0x443126,.03);
}
function cabin(p,x,z,w,d,h,wall,roofColor){
 const g=group(p,x,0,z);
 rounded(g,0,h/2,0,w,h,d,wall,.085);
 rounded(g,0,.09,0,w+.13,.18,d+.12,0x6b6963,.038);
 for(let k=0;k<5;k++){const y=.24+k*(h-.27)/5;
 box(g,0,y,d*.5+.033,w+.04,.046,.04,k%2?0x8d8179:0x9b8d7b);
 box(g,w*.5+.022,y,0,.042,.046,d+.045,0x827873)}
 for(const a of [-1,1]){box(g,a*(w*.5-.045),h/2,d*.5+.043,.13,h,.095,0x786c69);
 box(g,a*(w*.5-.05),h-.07,d*.41,.18,.11,d*.23,0x6f6764)}
 carvedRoof(g,w,d,h,roofColor);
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
// Higher-resolution bevels for the objects closest to the sailing camera.
const soft = new Map();
function rounded(p,x,y,z,w,h,d,col,r=Math.min(w,h,d)*.28){
 const g=new T.BoxGeometry(w,h,d,5,5,5), a=g.getAttribute("position"), n=g.getAttribute("normal");
 const limit=new T.Vector3(w/2-r,h/2-r,d/2-r), q=new T.Vector3(), c=new T.Vector3(), dir=new T.Vector3();
 for(let i=0;i<a.count;i++){
  q.fromBufferAttribute(a,i);c.set(Math.max(-limit.x,Math.min(limit.x,q.x)),Math.max(-limit.y,Math.min(limit.y,q.y)),Math.max(-limit.z,Math.min(limit.z,q.z)));
  dir.copy(q).sub(c).normalize();q.copy(c).addScaledVector(dir,r);a.setXYZ(i,q.x,q.y,q.z);n.setXYZ(i,dir.x,dir.y,dir.z);
 }
 const o=mesh(p,g,col,x,y,z);return useSoft(o,col);
}
function useSoft(o,col){
 if(!soft.has(col))soft.set(col,celPaint(new T.MeshLambertMaterial({color:col})));
 o.material=soft.get(col);return o;
}
export function lighthouseLamp(island){
 const rotor=group(island.object,0,.73+4.36*1.22,0), bulb=group(rotor,0,0,0);
 bulb.rotation.x=.135;
 const length=27, wide=4.25;
 const shaft=new T.Mesh(new T.CylinderGeometry(wide,.115,length,24,1,true),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,uniforms:{brightness:{value:1}},
  vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform float brightness;varying vec2 v;void main(){float a=pow(max(0.,1.-v.y),1.5)*smoothstep(0.,.04,v.y);gl_FragColor=vec4(1.,.77,.39,.165*a*brightness);}"
 }));
 shaft.rotation.x=Math.PI/2;shaft.position.z=length*.5;shaft.renderOrder=4;bulb.add(shaft);
 const spot=new T.SpotLight(0xffd891,168,34,.193,.74,1.5);spot.position.z=.19;spot.target.position.z=18;bulb.add(spot,spot.target);
 luminous(box(rotor,0,0,.48,.29,.28,.15,0xffe3a5),0xffe3a5);
 rotor.userData.shaft=shaft;rotor.userData.spot=spot;
 return rotor;
}
export function lighthouseAngle(time){
 const full=Math.PI*2;
 return ((time*full/24+.47)%full+full)%full;
}
export function bankAngle(current,turn,speed,dt){
 const tilt=Math.max(-2.4,Math.min(2.4,turn)) / 2.4;
 const amount=.052+.255*Math.min(1,Math.abs(speed)/15);
 return current+(-tilt*amount-current)*(-Math.expm1(-4.8*Math.max(0,dt)));
}
export function waterWake(scene,waves="float seaHeight(vec2 p,float t){return 0.;}"){
 const samples=[], count=70, strips=3, positions=new Float32Array(count*strips*6), fades=new Float32Array(count*strips*2), coords=new Float32Array(count*strips*4);
 const g=new T.BufferGeometry(), pos=new T.BufferAttribute(positions,3), fade=new T.BufferAttribute(fades,1), uv=new T.BufferAttribute(coords,2),lane=new Float32Array(count*strips*2);
 for(let i=0;i<lane.length;i++)lane[i]=Math.floor((i%(strips*2))/2)===1?1:0;
 pos.setUsage(T.DynamicDrawUsage);fade.setUsage(T.DynamicDrawUsage);uv.setUsage(T.DynamicDrawUsage);
 const idx=[];
 for(let j=0;j<count-1;j++)for(let k=0;k<strips;k++){const n=j*strips*2+k*2,b=n+strips*2;idx.push(n,n+1,b,b,n+1,b+1)}
 g.setIndex(idx);g.setAttribute("position",pos);g.setAttribute("aFade",fade);g.setAttribute("uv",uv);g.setAttribute("lane",new T.BufferAttribute(lane,1));g.setDrawRange(0,0);
 const clock={value:0},daylight={value:0};
 const m=new T.Mesh(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:clock,daylight},
  vertexShader:"uniform float time; attribute float aFade;attribute float lane; varying float op;varying float wash; varying vec2 v; "+waves+" void main(){op=aFade;v=uv;wash=lane;vec3 p=position;p.y+=seaHeight(p.xz,time);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
  fragmentShader:`uniform float time;uniform float daylight;varying vec2 v;varying float op;varying float wash;
   float rnd(vec2 p){return fract(sin(dot(p,vec2(129.27,289.6)))*41376.55);}
   float grain(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1)),f.x),f.y);}
   void main(){
    float u=v.x*2.-1.;
    vec2 drift=vec2(v.x*7.+sin(v.y*19.)*.15,v.y*28.-time*1.1);
    float patches=grain(drift);
    float edge=1.-smoothstep(.23,1.,abs(u+(patches-.5)*.24));
    float stripes=smoothstep(.22,.72,grain(vec2(v.x*12.,v.y*44.-time*2.1)));
    float churn=smoothstep(.20,.74,patches);
    float density=mix(.43+.54*stripes,.28+.62*churn,wash);
    vec3 blue=mix(vec3(.188,.354,.359),vec3(.37,.61,.54),daylight);
    vec3 foam=mix(vec3(.89,.851,.690),vec3(.979,.935,.776),daylight);
    float etched=1.-smoothstep(.020,.083,abs(fract(2.6*v.x+v.y*7.3+.10*sin(v.y*31.)+.5)-.5));
    float rim=(1.-smoothstep(.08,.21,abs(abs(u)-.74)))*(.43+.57*stripes);
    vec3 printFoam=mix(blue,foam,max(.26+.56*density,max(etched*.79,rim)));
    gl_FragColor=vec4(printFoam,op*edge*max(density,rim*.88));
   }`
 }));
 m.frustumCulled=false;m.renderOrder=1;scene.add(m);
 const life=3.15;
 function clear(){samples.length=0;g.setDrawRange(0,0)}
 function update(time,boat,h,speed,show,day=0){
  m.visible=show;if(!show){clear();return}
  clock.value=time;daylight.value=day;
  while(samples.length&&time-samples[0].time>life)samples.shift();
  const x=Math.sin(h),z=Math.cos(h), direction=Math.sign(speed)||1;
  const originX=boat.x-x*(direction>0?1.55:-1.57), originZ=boat.z-z*(direction>0?1.55:-1.57);
  let last=samples.at(-1);
  if(last&&(Math.hypot(originX-last.x,originZ-last.z)>6||(Math.abs(speed)>1.16&&direction!==last.direction))){clear();last=null}
  if(Math.abs(speed)>1.16&&(!last||(time-last.time>=.042&&Math.hypot(originX-last.x,originZ-last.z)>.14))){
   samples.push({x:originX,z:originZ,rx:z,rz:-x,time,p:Math.min(1,Math.abs(speed)/14),direction});if(samples.length>count)samples.shift();
  }
  g.setDrawRange(0,Math.max(0,samples.length-1)*strips*6);
  for(let j=0;j<samples.length;j++){
   const a=samples[j], elapsed=Math.max(0,time-a.time), age=Math.min(1,elapsed/life);
   for(let k=0;k<strips;k++){
    const side=k-1,spread=side*(.19+elapsed*(.48+a.p*.34)), half=side===0?.32+elapsed*.16:.120+elapsed*.090;
    const wiggle=.038*Math.sin(elapsed*11+a.time*7+k);
    for(let e=0;e<2;e++){
     const i=j*strips*2+k*2+e, lateral=spread+wiggle+(e*2-1)*half;
     positions[i*3]=a.x+a.rx*lateral;positions[i*3+1]=-.028+k*.001;positions[i*3+2]=a.z+a.rz*lateral;
     fades[i]=(1-age)**1.65*(.22+.61*a.p)*(side===0?.84*(1-age*.44):.83);
     coords[i*2]=e;coords[i*2+1]=a.time;
    }
   }
  }
  pos.needsUpdate=true;fade.needsUpdate=true;uv.needsUpdate=true;
 }
 return {mesh:m,update,clear};
}
function landmark(p,i){
 if(i===0){const g=group(p,0,.1,0);cyl(g,0,.54,0,2.04,2.02,.29,0x325f63,8);cyl(g,0,.8,0,1.84,1.95,.25,0x678a73,8);for(let j=0;j<4;j++){const a=j*Math.PI/2;box(g,Math.sin(a)*2.15,.48,Math.cos(a)*2.15,.56,.69,.53,0xe3b588)}
 for(let j=0;j<3;j++){const m=box(g,-.61+j*.63,1.03,.2,.48,.052,.67,0xffeac0);m.rotation.y=j*.30}
 const m=box(g,-1.25,1.9,-.62,1.3,2.0,.17,0xf7e6c2);m.rotation.y=-.32;m.rotation.z=.16;
 const a=sphere(g,-1.24,2.07,-.48,.22,0xa54437);a.scale.set(.95,1,.21);
 for(let j=0;j<4;j++)cyl(g,.8,1+.075*j,.56,.27,.27,.076,j%2?0xe6c58e:0x713d49);
 }else if(i===1){const g=cabin(p,0,0,4.15,3,2,0xa0a9bd,0x526b89);box(g,0,1.26,1.57,2.7,1.3,.12,0x263e67);box(g,0,1.26,1.65,2.44,1.08,.06,0xf3bc80);
 cyl(g,-1.12,2.7,0,.85,.85,.25,0x294161,14).rotation.x=Math.PI/2;cyl(g,-1.12,2.7,.16,.64,.64,.1,0xcac1bc,14).rotation.x=Math.PI/2;
 }else if(i===2){const g=group(p,.15,0,-.1);const screen=group(g,0,2.17,0);screen.rotation.z=-.13;rounded(screen,0,0,0,2.32,4.12,.28,0x664154,.11);rounded(screen,0,0,.17,2.12,3.86,.11,0xf8ddce,.042);box(screen,0,.83,.251,1.7,1.08,.03,0x362844);box(screen,-.38,.69,.276,.6,.08,.025,0xfbe9c2);box(screen,0,-.45,.26,.86,.86,.05,0xd47e82);for(let x=0;x<2;x++)for(let z=0;z<2;z++)box(screen,x*.26-.13,-.29-z*.27,.30,.15,.14,.018,0xffe8d4);cyl(g,0,.21,0,2.2,2.3,.25,0xc08c7e,10);
 }else if(i===3){cabin(p,-.05,0,4.12,3.2,2.28,0xf2dbad,0xd28f66);box(p,-1.35,2.87,-.7,.41,1.18,.38,0x73584e);
 }else if(i===4){const g=group(p,0,.31,0);const t=box(g,0,.65,0,4.1,.21,2.9,0x967654);for(const x of [-1.65,1.65])for(const z of [-1,1])box(g,x,.28,z,.18,.6,.18,0x967654);for(const x of [-.77,.77]){box(g,x,.87,0,1.52,.13,1.64,0xf2e3b7);for(let j=0;j<5;j++)box(g,x,.949,-.55+j*.25,1.09,.015,.025,0xa99178)}
 box(g,.85,.975,.14,.09,.09,1.45,0x743b6e).rotation.y=.36;
 }else if(i===5){const grid=group(p,0,.38,0);box(grid,0,-.1,0,4.05,.23,4.05,0x735943);for(let x=0;x<6;x++)for(let z=0;z<6;z++)box(grid,(x-2.5)*.62,.04,(z-2.5)*.62,.62,.105,.62,(x+z)%2?0x4c7d72:0xe4d4a0);
 for(const [x,z,c] of [[-.94,.94,0x263f4c],[.94,-.94,0xf4e8c8]]){cyl(grid,x,.19,z,.4,.47,.25,c);cyl(grid,x,.58,z,.22,.34,.65,c);sphere(grid,x,.99,z,.43,c)}
 }else{cabin(p,-2.5,-1.15,2.48,2.22,1.85,0xf4e0b5,0xc16c55);const tower=group(p);tower.scale.setScalar(1.22);cyl(tower,0,2,0,.72,1.06,3.8,0xf0dbb2,20);cyl(tower,0,1.18,0,.93,1,.48,0xb96355,20);cyl(tower,0,2.58,0,.82,.88,.42,0xb96355,20);cyl(tower,0,3.97,0,.93,.9,.25,0x70524a,20);luminous(cyl(tower,0,4.37,0,.61,.61,.62,0xf1ba69,16),0xffd488);for(let k=0;k<8;k++){const a=k*Math.PI/4;cyl(tower,Math.sin(a)*.63,4.36,Math.cos(a)*.63,.029,.029,.64,0x614547,6)}glow(tower,0,4.37,0,1.85);cyl(tower,0,4.88,0,0,.84,.49,0xaf6255,18);}
}
function lacquerGate(p,x,y,z,yaw,s=1){
 const g=group(p,x,y,z);g.rotation.y=yaw;g.scale.setScalar(s);
 for(const side of [-1,1]){
  const pillar=cyl(g,side*.78,1.03,0,.088,.12,2.04,0x9b403d,12);pillar.rotation.z=side*.043;
  cyl(g,side*.82,.15,0,.14,.17,.30,0x383143,12);
 }
 rounded(g,0,1.56,0,2.03,.115,.15,0x9f4940,.035);
 rounded(g,0,2.01,0,2.26,.17,.24,0xc45e4e,.038);
 const arch=new T.Shape().moveTo(-1.31,2.08).quadraticCurveTo(0,1.93,1.31,2.08)
  .lineTo(1.25,2.22).quadraticCurveTo(0,2.06,-1.25,2.22).closePath();
 const geo=new T.ExtrudeGeometry(arch,{depth:.26,bevelEnabled:false,curveSegments:14});
 mesh(g,geo,0x29283a,0,0,-.13);
 rounded(g,0,1.79,.086,.23,.35,.082,0x714249,.027);
}
function shorePennant(p,x,y,z,angle,red){
 const g=group(p,x,y,z);g.rotation.y=angle;
 const ink=0x472e28, parchment=0xe7c791, block=red?0x9c4839:0x506653;
 cyl(g,0,1.04,0,.033,.055,2.13,ink,8);
 rounded(g,.27,1.88,0,.57,.056,.068,ink,.015);
 box(g,.265,1.40,0,.43,.91,.031,block);
 for(let i=0;i<3;i++){
  const t=box(g,.265,1.63-i*.217,.022,.104,.104,.021,parchment);t.rotation.z=Math.PI*.25;
 }
 box(g,.265,.984,.005,.35,.032,.038,parchment);
}
export function island(scene,i,preset){
 const [x,z]=points[i];const p=group(scene,x,0,z);p.userData.index=i;
 terrain(p,i,[[7.95,-.65],[8.22,-.16],[8.25,.025],[8.16,.15],[7.85,.31]],0x857e62);
 terrain(p,i,[[7.92,.29],[7.81,.393],[7.65,.502],[7.55,.54]],0xcab78b);
 terrain(p,i,[[7.14,.537],[6.99,.62],[6.83,.696],[6.66,.73],[6.42,.73]],tones[i]);
 ring(p,i,8.65,.06,0xf4e5b6,.61);ring(p,i,9.12,.049,0xeadcb2,.30);
 for(let j=0;j<27;j++){
  const a=random(j+5,i)*Math.PI*2,r=4.05+2.25*random(j+22,i);const x=Math.cos(a)*r,z=Math.sin(a)*r*.74;
  if(z>2.5&&Math.abs(x)<1.8)continue;
  if(j<13){
   const h=.9+1.12*random(j+11,i);
   if([2,3,4,5].includes(i)&&j%4===1)cherry(p,x,.72,z,h*1.17,j+i*29);
   else if(j%4===0||j%4===2)broadleaf(p,x,.72,z,h,j%4===0?0x648f65:0x6a8e6e,Number(j%4===2));
   else pine(p,x,.72,z,h,j%3?0x4e7767:0x648c68);
  }
  else{const q=sphere(p,x,.73,z,.19+.37*random(j+43,i),j%2?grass[i]:0xa99e83);q.scale.set(1.12,.52,.83)}
 }
 const town=group(p,0,.73,0);
 shorePennant(p,1.9,.73,3.13,.14,Boolean(i%2));
 if([3,4,6].includes(i))lacquerGate(p,i===4?-.35:0,.73,3.43,i===6?.15:-.12,i===6?.79:.66);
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
// Keep the wooded terraces continuous, even around corners. The navigable
// boundary follows the same rounded-rectangle shape just before the rocks.
const bankX=56.3,bankZ=61.7,coastMidZ=4;
export function constrainToLagoon(pos){
 const v=(pos.x/(bankX-2.1))**4+((pos.z-coastMidZ)/(bankZ-2.1))**4;
 if(v<=1)return false;
 const k=v**-.25;
 pos.x*=k;pos.z=coastMidZ+(pos.z-coastMidZ)*k;return true;
}
function shorePoint(a,offset){
 const co=Math.cos(a),si=Math.sin(a),sc=Math.sign(co)*Math.sqrt(Math.abs(co)),ss=Math.sign(si)*Math.sqrt(Math.abs(si));
 const broken=.54*Math.sin(a*11)+.23*Math.sin(a*17);
 return [sc*(bankX+offset+broken),coastMidZ+ss*(bankZ+offset+broken)];
}
function bankStrip(p,n,step){
 const phases=[[-1.6,-.72],[-.16,.43],[.22,.57],[2.67,.59],[2.93,.78],[3.03,1.69],[3.24,1.86],[6.27,1.89],[6.52,2.08],[6.57,2.96],[6.79,3.11],[11.15,3.13],[11.44,3.32],[11.51,4.39],[11.74,4.56],[42,4.70]];
 const colors=[0x485c53,0x485c53,0x677768,0x677768,0x536254,0x445746,0x586b53,0x586b53,0x485c46,0x405445,0x53664e,0x53664e,0x475c4e,0x3c5143,0x536854,0x536854];
 const positions=[],indices=[],shade=[],tint=new T.Color();
 for(let r=0;r<phases.length;r++)for(let k=0;k<n;k++){
  const a=k*step,[offset,y]=phases[r], [x,z]=shorePoint(a,offset);
  tint.setHex(colors[r]).multiplyScalar(.96+.05*Math.sin(a*9+r*.14)+.035*Math.cos(a*21));
  positions.push(x,y,z);shade.push(tint.r,tint.g,tint.b);
  if(r===phases.length-1)continue;
  const j=r*n+k,kNext=r*n+(k+1)%n;
  indices.push(j,kNext,kNext+n,j,kNext+n,j+n);
 }
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.setAttribute("color",new T.Float32BufferAttribute(shade,3));
 g.setIndex(indices);g.computeVertexNormals();
 const o=new T.Mesh(g,celPaint(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 p.add(o);
}
function summit(p,x,z){
 const n=38;
 const rings=[[37,3.5],[28,10.4],[18.5,19.2],[11.6,26.3],[7.4,31.7],[4.65,35.6],[1.75,36.8]];
 const colors=[0x313f3e,0x455452,0x64736a,0x7e8a79,0xb6b69b,0xd6c8a7,0xf0dfb4];
 const pos=[],shade=[],ids=[],rgb=new T.Color();
 function point(level,j){
  const a=j*Math.PI*2/n,[r,y]=rings[level];
  const jag=.9*Math.sin(a*7)+.55*Math.sin(a*11)+.33*Math.cos(a*16);
  // Irregular snow tongues run down the steep upper slope.
  return [x+Math.cos(a)*(r+jag)*1.06,y+(level===3||level===4?jag*1.16:jag*.52),z+Math.sin(a)*(r+jag)*.82];
 }
 for(let r=0;r<rings.length-1;r++)for(let j=0;j<n;j++){
  const k=pos.length/3;const land=point(r,j),side=point(r,j+1),high=point(r+1,j+1),peak=point(r+1,j);
  pos.push(...land,...side,...high,...peak);ids.push(k,k+1,k+2,k,k+2,k+3);
  const factor=.81+random(j,40)*.30;
  for(let c=0;c<4;c++){const level=r+Number(c>=2);const icy=r===3&&c<2&&(j%9===2||j%9===3);
   rgb.setHex(colors[icy?4:level]).multiplyScalar(factor);shade.push(rgb.r,rgb.g,rgb.b);}
 }
 const c=pos.length/3;pos.push(x,37.1,z);rgb.setHex(colors.at(-1));shade.push(rgb.r,rgb.g,rgb.b);
 // The irregular crest is a low jagged crater rim, capped with pale stone.
 for(let j=0;j<n;j++){
  const start=pos.length/3;pos.push(...point(rings.length-1,j),...point(rings.length-1,j+1));
  shade.push(rgb.r,rgb.g,rgb.b,rgb.r,rgb.g,rgb.b);ids.push(c,start,start+1);
 }
 const geom=new T.BufferGeometry();geom.setAttribute("position",new T.Float32BufferAttribute(pos,3));geom.setAttribute("color",new T.Float32BufferAttribute(shade,3));geom.setIndex(ids);geom.computeVertexNormals();
 p.add(new T.Mesh(geom,celPaint(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,fog:false}))));
}
export function distantShore(p){
 const n=144,step=Math.PI*2/n;bankStrip(p,n,step);
 for(let i=0;i<n;i++){
  const a=i*step+(random(i,3)-.5)*step*.7;
  for(let k=0;k<2;k++){
   const deep=k===1,offset=(deep?12:3.5)+random(i,k+4)*(deep?11:2.4);
   const [x,z]=shorePoint(a+(deep?.006:0),offset);
   const y=deep?4.3:1.9;
   const h=(deep?2.4:1.7)+random(i,k+10)*(deep?3.6:2.75);
   if(!deep&&(i%13===0||i%13===1)&&i%3===1){const o=cabin(p,x,z,1.55,1.28,1.52,0x888292,0x43546a);o.position.y=y;continue}
   const col=[0x3e6150,0x50654e,0x3b574e,0x617458,0x526951][i%5];
   if(!deep&&((i>=23&&i<=29)||(i>=47&&i<=50)||(i>=100&&i<=104)))cherry(p,x,y,z,h*.93,i);
   else if(i%5===1||i%5===3)broadleaf(p,x,y,z,h,col,Number(i%5===3));
   else pine(p,x,y,z,h,col);
   if(!deep&&i%2===0){const [bx,bz]=shorePoint(a,1.25+random(i,6)*.8);const stone=sphere(p,bx,.59,bz,.22+random(i,11)*.6,0x5e6681);stone.scale.set(1.35,.48,.92)}
  }
 }
 summit(p,-33,-91);
}
export function boat(scene){
 const b=group(scene), navy=0x2c433d, enamel=0xe0c89b, stripe=0x9e4239, wood=0x78583b;
 // The bow is +Z, matching the steering and the chase camera.
 function shell(y,h,sx,sz,color){
  const plan=new T.Shape().moveTo(-.62,-1.14).lineTo(.62,-1.14)
   .quadraticCurveTo(.80,-.70,.72,.24).quadraticCurveTo(.65,1.04,0,1.73)
   .quadraticCurveTo(-.65,1.04,-.72,.24).quadraticCurveTo(-.80,-.70,-.62,-1.14);
  const geo=new T.ExtrudeGeometry(plan,{depth:h,bevelEnabled:true,bevelSegments:5,bevelSize:.056,bevelThickness:.038,curveSegments:22});
  // ExtrudeGeometry repeats the triangle vertices. Share normals at the
  // bevel seams without welding the material groups or the deck geometry.
  const p=geo.getAttribute("position"),n=geo.getAttribute("normal"),normals=new Map(),keys=[];
  for(let i=0;i<p.count;i++){
   const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e5)).join(",");
   keys.push(key);
   if(!normals.has(key))normals.set(key,new T.Vector3());
   const v=normals.get(key);v.x+=n.getX(i);v.y+=n.getY(i);v.z+=n.getZ(i);
  }
  for(const v of normals.values())v.normalize();
  keys.forEach((k,i)=>{const v=normals.get(k);n.setXYZ(i,v.x,v.y,v.z)});
  geo.rotateX(-Math.PI/2);geo.rotateY(Math.PI);
  const m=useSoft(mesh(b,geo,color,0,y,0),color);m.scale.set(sx,1,sz);return m;
 }
 shell(-.06,.25,.88,.99,navy);shell(.16,.10,.99,1,stripe);shell(.27,.15,1,1,enamel);
 shell(.42,.025,.89,.94,0x4b4a34);
 shell(.206,.019,1.0,.998,0xd9ac65);
 // Stern bench, planked cockpit and padded rails.
 rounded(b,0,.46,-.88,1.17,.095,.21,wood);
 rounded(b,0,.46,-1.15,1.16,.075,.085,navy);
 for(const x of [-.4,.40]){
  const crest=useSoft(mesh(b,new T.TorusGeometry(.072,.013,7,20),0xe9c687,x,.345,-1.183),0xe9c687);
  crest.scale.y=.70;
  const dot=box(b,x,.344,-1.186,.043,.043,.022,0x753d32);dot.rotation.z=Math.PI*.25;
 }
 for(let i=0;i<6;i++)rounded(b,(i-2.5)*.18,.46,-.02,.17,.035,1.16,i%2?0xa68062:0xb18a66);
 for(const x of [-1,1]){
  rounded(b,x*.66,.49,-.37,.102,.12,1.17,enamel);
  const rail=rounded(b,x*.51,.49,.66,.102,.11,.84,enamel);rail.rotation.y=-x*.35;
  rounded(b,x*.65,.56,-.69,.065,.032,.19,0x63717b);
  rounded(b,x*.56,.51,-1.03,.19,.038,.075,0x6b7482)
 }
 for(let i=0;i<4;i++)rounded(b,0,.473,1.11+i*.095,.59-i*.106,.039,.09,i%2?0xc09670:0xba8a65);
 rounded(b,0,.54,1.41,.28,.048,.078,0x7a7786);
 luminous(rounded(b,-.57,.55,.79,.086,.071,.12,0xffa1a3),0xdd6e67);luminous(rounded(b,.57,.55,.79,.086,.071,.12,0x74c9ad),0x88cfb2);
 // Helm console, upright windscreen with frame and little lit instruments.
 rounded(b,0,.62,.43,.57,.32,.34,0xc7a787);rounded(b,0,.77,.46,.62,.057,.35,navy);
 const glass=new T.Mesh(new T.BoxGeometry(.66,.27,.022),new T.MeshLambertMaterial({color:0x6b9db2,transparent:true,opacity:.39,depthWrite:false}));
 glass.position.set(0,.91,.61);glass.rotation.x=-.30;b.add(glass);
 for(const x of [-.345,.345]){const post=rounded(b,x,.91,.61,.026,.27,.027,0xa4b4b9);post.rotation.x=-.30;}
 rounded(b,0,1.036,.572,.71,.027,.028,0xb4b4a9);
 for (let i=0;i<3;i++)luminous(rounded(b,(i-1)*.1,.76,.251,.037,.027,.018,0xffdbaa),i===1?0xc9e5e4:0xf5cb88);
 const wheel=mesh(b,new T.TorusGeometry(.132,.017,10,24),0x242f43,0,.817,.169);wheel.rotation.x=-.17;
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const spoke=rounded(b,Math.cos(a)*.052,.817+Math.sin(a)*.052,.168,.104,.021,.027,0x2c3242);spoke.rotation.z=a}
 // Driver, with a saffron jacket, cap and hands at the wheel.
 const driver=group(b,0,.52,-.26);
 rounded(driver,0,.035,-.03,.47,.10,.46,0x463f52);rounded(driver,0,.171,-.24,.49,.33,.075,0x4e495b);
 for(const k of [-1,1]){
  rounded(driver,k*.121,.18,.16,.17,.158,.35,0x30425b);
  rounded(driver,k*.12,.113,.29,.15,.11,.25,0x25384f);
 }
 const torso=rounded(driver,0,.353,-.035,.384,.44,.23,0x9e6840);torso.rotation.x=.10;
 // Original diamond-and-line textile, printed on the helmsman's coat.
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  const diamond=box(driver,(col-1)*.086,.271+row*.093,-.163+.007*row,.034,.034,.008,0xe4c78c);
  diamond.rotation.z=Math.PI/4;
 }
 rounded(driver,0,.245,-.16,.33,.033,.016,0x643e33);
 rounded(driver,0,.455,-.158,.36,.025,.014,0xd3aa65);
 rounded(driver,0,.517,-.04,.24,.078,.23,0xc49469);
 cyl(driver,0,.584,-.025,.078,.088,.12,0xc89976,7);
 const head=useSoft(mesh(driver,new T.SphereGeometry(.153,20,14),0xc89674,0,.712,-.008),0xc89674);head.scale.z=.89;
 const hair=useSoft(mesh(driver,new T.SphereGeometry(.159,20,12),0x3b3541,0,.738,-.04),0x3b3541);hair.scale.set(1,.81,.77);
 const brim=cyl(driver,0,.802,-.032,.243,.23,.047,0xd9b874,20);brim.scale.z=1.10;
 cyl(driver,0,.855,-.028,.104,.175,.119,0xc39b58,20);
 cyl(driver,0,.827,-.028,.16,.168,.034,0x72544c,18);
 for(const k of [-1,1]){
  const arm=rounded(driver,k*.205,.344,.11,.117,.115,.325,0x9e6840);arm.rotation.x=.21;arm.rotation.y=-k*.20;
  rounded(driver,k*.108,.31,.409,.102,.091,.114,0xc89976);
 }
 // Outboard housing, trim, prop shaft and navigation lamp above the stern.
 rounded(b,0,.39,-1.25,.44,.19,.24,0x465b70);
 rounded(b,0,.53,-1.36,.41,.33,.30,navy);rounded(b,0,.71,-1.35,.39,.071,.28,0x687780);
 rounded(b,0,.60,-1.525,.29,.033,.021,0xad7a67);
 for(let i=0;i<3;i++)rounded(b,0,.51-.034*i,-1.52,.19,.013,.019,0x84919d);
 rounded(b,0,.16,-1.36,.17,.35,.18,0x29354b);
 rounded(b,0,.043,-1.51,.31,.06,.15,0x5b6475);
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
 root.traverse(m=>{// Terrain ribbons and the summit are already batched, with per-vertex tints.
  if(!m.isMesh||Array.isArray(m.material)||m.material.transparent||m.material.vertexColors)return;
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
