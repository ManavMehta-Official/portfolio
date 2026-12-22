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
   vec3 brushKey=normalize(mat3(viewMatrix)*vec3(-.56,.65,.40));
   float brushLight=dot(normal,brushKey);
   float brushStep=.70+.15*smoothstep(-.195,-.168,brushLight)+.26*smoothstep(.298,.32,brushLight);
   float brushEdge=1.-smoothstep(.045,.28,abs(dot(normal,normalize(vViewPosition))));
   // Broad color shapes, with no screen or world-space grain.
   float blot=sin(dot(printPosition,vec3(1.3,.86,1.27))+.51*sin(printPosition.z*1.73));
   float tooth=.992+.025*smoothstep(.21,.27,blot)-.043*smoothstep(.33,.39,-blot);
   vec3 ink=vec3(.040,.045,.033);
   vec3 brushTint=mix(vec3(.75,.75,1.12),vec3(1.16,1.04,.86),smoothstep(-.22,.48,brushLight));
   outgoingLight=mix(outgoingLight*brushTint*brushStep*tooth,ink,.22*brushEdge) ;
   #include <opaque_fragment>
  `);
 };
 material.customProgramCacheKey=()=> 'river-paint-clean-v4';
 return material;
}
const M=c=>{if(!mat.has(c))mat.set(c,celPaint(new T.MeshLambertMaterial({color:c,flatShading:true})));return mat.get(c)};
export function mesh(p,g,c,x,y,z){const m=new T.Mesh(g,M(c));m.position.set(x,y,z);p.add(m);return m}
export const box=(p,x,y,z,a,b,c,col)=>mesh(p,new T.BoxGeometry(a,b,c),col,x,y,z);
function inkBox(p,x,y,z,a,b,c,col){
 const o=box(p,x,y,z,a,b,c,col);o.userData.draftedEdge=true;return o;
}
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
// The shoreline positions match the chart's neighborhoods. Keep project order stable:
// west is Design & Play, north/east is Products & Tools, south is Campus & Research.
export const points=[[-28,-15],[29,22],[-27,17],[-36,-44],[-4,35],[29,-11],[0,3],[2,-27],[33,-44],[-38,45],[28,48]];
const tones=[0x717e66,0x7c826d,0x8d8b65,0x7d8a6c,0x687c63,0x708479,0x77876a,0x738583,0x818a71,0x7d886d,0x728577];
const grass=[0x74865a,0x838264,0xa36d52,0x758456,0x9e874c,0x548176,0x697d4f,0x577562,0x687e64,0x647653,0x617c67];
export const random=(i,seed=0)=>{const n=Math.sin(i*29.9817+seed*53.089)*41993.138;return n-Math.floor(n)};
// The same petal-shaped footprint feeds both the painted shore and boat collision.
const lotusShoreTips=[[-Math.PI*.5,1.11],[-2.28,1.02],[-.86,1.02],[-2.98,1.11],[-.16,1.11],[2.47,.98],[.67,.98],[Math.PI*.5,.87]];
function outline(i,a,r){
 if(i!==8)return r*(1+.12*Math.sin(3*a+i*.918)+.07*Math.cos(5*a-i*.4)+.03*Math.sin(9*a+i));
 let bloom=0;
 for(const [theta,tip] of lotusShoreTips){
  const offset=Math.abs(Math.atan2(Math.sin(a-theta),Math.cos(a-theta)));
  bloom=Math.max(bloom,(tip-.755)*Math.max(0,1-(offset/.40)**1.14)**1.17);
 }
 return r*(.755+bloom);
}
const terrainMaterials=new Map(),paperExposure={value:1};
export function setIslandDaylight(blend){paperExposure.value=blend;}
function islandPoint(i,a,r,y){
 const rr=outline(i,a,r),x=Math.cos(a)*rr,z=Math.sin(a)*rr*.8;
 // Only cut a narrow slot for the landing now, not a broad stone apron.
 const trim=y>=0?.94*Math.max(0,Math.min(1,(1.26-Math.abs(x))/.48)):0;
 return [x,y,z-Math.max(0,z-3.02)*trim];
}
function islandInk(col,kind){
 const key=col+":"+kind;
 if(!terrainMaterials.has(key)){
  // Flat ink colors are the same treatment used on the planar leaf cards.
  // Soft geometric motion is unnecessary here: the print is fixed to the island.
  const mat=new T.MeshBasicMaterial({color:col,side:T.DoubleSide,toneMapped:false});
  mat.userData.islandInk=true;
  mat.onBeforeCompile=shader=>{
   shader.uniforms.paperExposure=paperExposure;
   shader.vertexShader='varying vec3 inkIsland;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
    inkIsland=transformed;
    #include <project_vertex>
   `);
   shader.fragmentShader='varying vec3 inkIsland;uniform float paperExposure;\n'+shader.fragmentShader;
   const grass=kind==="ground";
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 q=inkIsland.xz;
    float paintField=sin(q.x*1.13+sin(q.y*.72)*.87)*cos(q.y*1.38+q.x*.33)+.37*sin(q.x*2.70-q.y*1.57);
    float lightPatch=smoothstep(.40,.445,paintField);
    float darkPatch=smoothstep(.46,.51,-paintField);
    vec3 inkShade=mix(vec3(.55,.59,.76),vec3(1.),paperExposure);
    outgoingLight*=inkShade*(1.+lightPatch*${grass?".105":".07"}-darkPatch*${grass?".114":".088"});
    #include <opaque_fragment>
   `);
  };
  mat.customProgramCacheKey=()=>kind==="ground"?"island-ink-ground":"island-ink-band";
  terrainMaterials.set(key,mat);
 }
 return terrainMaterials.get(key);
}
function terrain(p,i,layers,col,kind){
 const n=96,pos=[],idx=[];
 for(const [r,y] of layers)for(let k=0;k<n;k++)pos.push(...islandPoint(i,k/n*Math.PI*2,r,y));
 for(let j=0;j<layers.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n,c=b+n,d=a+n;idx.push(a,d,b,b,d,c)}
 const center=pos.length/3;pos.push(0,layers.at(-1)[1],0);for(let k=0;k<n;k++){const a=(layers.length-1)*n+k,b=(layers.length-1)*n+(k+1)%n;idx.push(a,center,b)}
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
 const o=new T.Mesh(geo,islandInk(col,kind));o.userData.facet="painted-island-"+kind;p.add(o);
 return o;
}
function inkRim(p,i,r,y,color,cutoutGap){
 const samples=96,positions=[];
 for(let k=0;k<samples;k++){
  const a=islandPoint(i,k/samples*Math.PI*2,r,y),b=islandPoint(i,(k+1)/samples*Math.PI*2,r,y);
  if(cutoutGap&&a[2]>2.88&&b[2]>2.88&&Math.abs((a[0]+b[0])*.5)<1.35)continue;
  positions.push(a[0],a[1]+.021,a[2],b[0],b[1]+.021,b[2]);
 }
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
 const rim=new T.LineSegments(g,new T.LineBasicMaterial({color,transparent:true,opacity:.60,depthWrite:false}));
 rim.userData.shorelineOpacity=.60;p.add(rim);
}
function ring(p,i,r,y,color,opacity){const a=[];for(let k=0;k<65;k++){const t=k/64*2*Math.PI,rr=outline(i,t,r);a.push(new T.Vector3(Math.cos(t)*rr,y,Math.sin(t)*rr*.8))}const o=new T.Line(new T.BufferGeometry().setFromPoints(a),new T.LineBasicMaterial({color,transparent:true,opacity}));o.userData.shorelineOpacity=opacity;p.add(o);return o}
export const cherryColors=[0xad626e,0xce8290,0xe3a6a6,0xf3c4bb];
function bough(p,a,b,thickness,color){
 const d=new T.Vector3(...b).sub(new T.Vector3(...a));
 const twig=cyl(p,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,thickness*.48,thickness,d.length(),color,7);
 twig.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
}
function pine(p,x,y,z,h,c){
 return paintedTree(p,x,y,z,h,Math.round(x*19+z*13),{form:"pine",color:c});
}
function cherry(p,x,y,z,h,seed){
 return paintedTree(p,x,y,z,h,seed,{form:"blossom"});
}
function broadleaf(p,x,y,z,h,c,variant=0){
 return paintedTree(p,x,y,z,h,Math.round(x*13+z*9),{form:variant?"slender":"broadleaf",color:c});
}
function roof(p,x,y,z,w,h,d,c){const g=new T.CylinderGeometry(w/Math.sqrt(2),w/Math.sqrt(2),d,3);const m=mesh(p,g,c,x,y,z);m.rotation.z=Math.PI/2;m.rotation.y=Math.PI/2;m.scale.z=h/w*2;return m}
const cardMat=new Map();
function printCard(color){
 if(!cardMat.has(color))cardMat.set(color,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
 return cardMat.get(color);
}
// All species share the same planar painted leaf shapes. Form and color
// change across species, but there are no solid spherical or cone canopies.
function paintedTree(p,x,y,z,h,seed,{form="broadleaf",color=0x56766c}={}){
 const g=group(p,x,y,z);g.userData.facet="painted-foliage";g.userData.treeForm=form;
 if(form==="blossom")g.userData.petalHeight=h*.84;
 const blossom=form==="blossom",pine=form==="pine",slender=form==="slender";
 const bark=blossom?0x785664:0x534a52, green=new T.Color(color);
 const shade=hex=>green.clone().lerp(new T.Color(hex),.33).getHex();
 const palette=blossom?cherryColors:[shade(0x323744),green.getHex(),shade(0x92a884),shade(0xbbb998)];
 const shades=palette.map(()=>({p:[],i:[]}));
 bough(g,[0,0,0],[.075*h,.69*h,0],.061*h,bark);
 // Tiered pine branches remain recognizable at distance. Broadleaf and
 // flowering crowns are looser clusters using the identical inked cards.
 for(let cl=0;cl<5;cl++){
  const a=cl*2.4+random(cl,seed), level=cl/4;
  const r=h*(pine?.34-.23*level:slender?.13+.05*random(cl+1,seed):.17+.18*random(cl+1,seed));
  const cx=Math.cos(a)*r,cz=Math.sin(a)*r,cy=h*(pine?.48+level*.50:.65+.23*random(cl+2,seed));
  bough(g,[.05*h,cy*.62,0],[cx,cy,cz],h*.031,bark);
  const leaves=h>2.45?9:12;
  for(let j=0;j<leaves;j++){
   const ang=j*2.399+cl*.80, yaw=ang+random(j,seed),lift=random(j+1,cl+seed);
   const dx=Math.cos(ang)*h*(pine?.12+.13*(1-level):slender?.09:.115+.11*random(j+13,cl+seed));
   const dz=Math.sin(ang)*h*(slender?.105:.16);
   const y=cy+h*(lift-.45)*(pine?.24:.37);
   const size=h*((blossom?.128:.109)+.069*random(j+21,cl+seed))*(pine?1.08-.27*level:1);
   const bx=Math.cos(yaw),bz=Math.sin(yaw), bend=(random(j+33,seed)-.5)*.56;
   const dest=shades[(j+cl)%4],k=dest.p.length/3;
   for(const [u,v] of [[-.94,0],[-.64,.43],[.01,.62],[.70,.38],[1.06,.025],[.64,-.28],[.05,-.49],[-.54,-.31]]){
    const yy=y+size*(v*(pine?.64:slender?1.17:1)+bend*u),xx=size*u;
    dest.p.push(cx+dx+bx*xx,yy,cz+dz+bz*xx);
   }
   for(let k2=1;k2<7;k2++)dest.i.push(k,k+k2,k+k2+1);
  }
 }
 for(let k=0;k<palette.length;k++){
  const {p,i}=shades[k],geo=new T.BufferGeometry();
  if(!p.length)continue;
  geo.setAttribute("position",new T.Float32BufferAttribute(p,3));geo.setIndex(i);geo.computeVertexNormals();
  const o=new T.Mesh(geo,printCard(palette[k]));o.userData.paintedCanopy=true;g.add(o);
 }
 return g;
}
// Closed roof and gables, painted as flat color planes like the foliage.
// The narrower structural foot sits inside the eaves, not on top of them.
function connectedRoof(parent,w,d,wallTop,color,rise=.57){
 const root=group(parent,0,0,0);root.name="connected-roof";
 const width=w*.5+.26,depth=d*.5+.27, n=9, m=7;
 const sample=(x,t,side)=>{
  const edge=Math.abs(x)/width;
  return [x,wallTop+.028+rise*(1-t)**1.31+.085*t**4*edge**3,side*t*depth];
 };
 const shade=(c,add)=>new T.Color(c).lerp(new T.Color(add),.22).getHex();
 const panel=(name,points,index,c)=>{
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(points,3));geo.setIndex(index);geo.computeVertexNormals();
  const o=new T.Mesh(geo,printCard(c));o.name=name;root.add(o);return o;
 };
 const edgeLines=[];
 for(const side of [-1,1]){
  const points=[],indices=[];
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   points.push(...sample(width*(2*i/n-1),j/m,side));
   if(i<n&&j<m){const a=j*(n+1)+i,b=a+n+1;indices.push(a,b,a+1,a+1,b,b+1);}
  }
  panel("painted-roof-plane",points,indices,side===1?color:shade(color,0x556177));
  // Solid triangular gable panels actually meet the roof on both sides.
  for(const sign of [-1,1]){
   const x=sign*w*.5,ps=[],ix=[];
   for(let j=0;j<=m;j++){
    const t=j/m*(d*.5/depth),[a,y,z]=sample(x,t,side);
    ps.push(a,wallTop-.107,z,a,y-.003,z);
    if(j<m){const k=j*2;ix.push(k,k+1,k+2,k+2,k+1,k+3);}
   }
   panel("roof-gable-join",ps,ix,side===1?0x716255:0x695d56);
  }
  for(let i=0;i<n;i++){
   const a=sample(width*(2*i/n-1),1,side),b=sample(width*(2*(i+1)/n-1),1,side);
   bough(root,[a[0],a[1]-.012,a[2]],[b[0],b[1]-.012,b[2]],.039,0x3a3846);
  }
  // Outline and tile marks are flat strokes, not reflective tile tubes.
  for(let i=1;i<8;i++){
   const x=w*(i/8-.5);
   for(let j=1;j<6;j++){
    const a=sample(x,j/7,side),b=sample(x,(j+1)/7,side);
    a[1]+=.008;b[1]+=.008;edgeLines.push(...a,...b);
   }
  }
 }
 const inkGeo=new T.BufferGeometry();inkGeo.setAttribute("position",new T.Float32BufferAttribute(edgeLines,3));
 const stamp=new T.LineSegments(inkGeo,new T.LineBasicMaterial({color:0x677587,toneMapped:false}));
 stamp.userData.inkStamp=true;root.add(stamp);
 const collar=inkBox(root,0,wallTop-.011,0,w+.063,.133,d+.066,0x514551);
 collar.name="roof-wall-collar";
 rounded(root,0,wallTop+rise+.044,0,w+.32,.090,.106,0x424354,.022);
 return root;
}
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
 const length=34,wide=5.28;
 const shaft=new T.Mesh(new T.CylinderGeometry(wide,.14,length,28,1,true),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,uniforms:{brightness:{value:1}},
  vertexShader:`
   varying vec2 vUv;varying vec3 eyePoint;varying vec3 eyeNormal;
   void main(){
    vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);
    eyePoint=p.xyz;eyeNormal=normalize(normalMatrix*normal);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   uniform float brightness;varying vec2 vUv;varying vec3 eyePoint;varying vec3 eyeNormal;
   void main(){
    float soft=smoothstep(0.,.62,abs(dot(normalize(eyeNormal),normalize(-eyePoint))));
    float falloff=smoothstep(0.,.038,vUv.y)*(1.-smoothstep(.29,1.,vUv.y));
    gl_FragColor=vec4(1.,.80,.34,.36*brightness*soft*falloff);
   }`
 }));
 shaft.name="lighthouse-golden-beam";
 shaft.rotation.x=Math.PI/2;shaft.position.z=length*.5;shaft.renderOrder=4;bulb.add(shaft);
 const spot=new T.SpotLight(0xffda74,168,37,.193,.74,1.5);spot.position.z=.19;spot.target.position.z=18;bulb.add(spot,spot.target);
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
 const samples=[],count=82,strips=3,total=count*strips*2;
 const g=new T.BufferGeometry();
 const pos=new T.BufferAttribute(new Float32Array(total*3),3),fade=new T.BufferAttribute(new Float32Array(total),1);
 const uv=new T.BufferAttribute(new Float32Array(total*2),2),ageAttr=new T.BufferAttribute(new Float32Array(total),1);
 const lane=new Float32Array(total);
 for(let i=0;i<lane.length;i++)lane[i]=Math.floor((i%(strips*2))/2)-1;
 for(const a of [pos,fade,uv,ageAttr])a.setUsage(T.DynamicDrawUsage);
 const idx=[];
 for(let j=0;j<count-1;j++)for(let k=0;k<strips;k++){const a=j*strips*2+k*2,b=a+strips*2;idx.push(a,a+1,b,b,a+1,b+1)}
 g.setIndex(idx);g.setAttribute("position",pos);g.setAttribute("aFade",fade);g.setAttribute("uv",uv);
 g.setAttribute("aAge",ageAttr);g.setAttribute("lane",new T.BufferAttribute(lane,1));g.setDrawRange(0,0);
 const clock={value:0},daylight={value:0};
 const m=new T.Mesh(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:clock,daylight},
  vertexShader:`uniform float time;attribute float aFade;attribute float aAge;attribute float lane;
   varying float op;varying float age;varying float band;varying vec2 v;
   ${waves}
   void main(){
    op=aFade;v=uv;age=aAge;band=lane;
    vec3 p=position;p.y+=seaHeight(p.xz,time);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`uniform float time;uniform float daylight;varying vec2 v;varying float op;varying float age;varying float band;
   float rnd(vec2 p){return fract(sin(dot(p,vec2(129.27,289.6)))*41376.55);}
   float turbulence(vec2 q){
    vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
    return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1)),f.x),f.y);
   }
   void main(){
    // Stretch along distance sailed rather than wall-clock. Outer swirls
    // break into separate wakes and turn with a bend in the boat's path.
    float t=age;
    float x=v.x*2.-1.,s=v.y;
    float n=turbulence(vec2(s*.88,band*4.17+t*2.7));
    float cross=x+.34*sin(s*1.84+band*2.17+t*6.)+.31*(n-.5);
    vec2 ink=vec2(cross*1.46,s*1.23 + .52*sin(2.7*cross+s*.54)+band*.39);
    float pulp=turbulence(ink*2.19+vec2(t*2.1,-t*3.8));
    float edge=1.-smoothstep(.60,1.07,abs(x+.16*(n-.5)));
    float skip=smoothstep(.31,.68,n+.25*sin(s*.91+band*1.74+t*2.6));
    float blend=abs(band)<.5?smoothstep(.29,.72,pulp):skip*.77;
    float spiralPhase=2.95*length(vec2(cross*.97,.69*sin(s*.72+band*2.7)))+s*.51+t*1.78;
    float mark=1.-smoothstep(.045,.19,abs(fract(spiralPhase+.5)-.5));
    float spray=smoothstep(.59,.78,turbulence(ink*5.8+vec2(14.,-t*7.)));
    float density=max(mark*(.28+.72*blend),spray*.57);
    float heart=(1.-smoothstep(.32,.89,abs(cross)))*(1.-smoothstep(.15,.46,t))*blend;
    vec3 blue=mix(vec3(.231,.402,.557),vec3(.420,.643,.680),daylight);
    vec3 foam=mix(vec3(.823,.835,.727),vec3(.985,.942,.812),daylight);
    gl_FragColor=vec4(mix(blue,foam,smoothstep(.16,.63,max(density,heart))),op*edge*max(density,heart));
   }`
 }));
 m.frustumCulled=false;m.renderOrder=1;scene.add(m);
 const life=3.4;
 function clear(){samples.length=0;g.setDrawRange(0,0)}
 function update(time,boat,h,speed,show,day=0){
  m.visible=show;if(!show){clear();return}
  clock.value=time;daylight.value=day;
  while(samples.length&&time-samples[0].time>life)samples.shift();
  const x=Math.sin(h),z=Math.cos(h),direction=Math.sign(speed)||1;
  const stern=direction>0?1.55:-1.57,ox=boat.x-x*stern,oz=boat.z-z*stern;
  let last=samples.at(-1),gap=last?Math.hypot(ox-last.x,oz-last.z):0;
  if(last&&(gap>6||(Math.abs(speed)>1.16&&direction!==last.direction))){clear();last=null;gap=0}
  if(Math.abs(speed)>1.16&&(!last||(time-last.time>=.039&&gap>.14))){
   samples.push({x:ox,z:oz,rx:z,rz:-x,time,distance:last?last.distance+gap:0,p:Math.min(1,Math.abs(speed)/14),direction});
   if(samples.length>count)samples.shift();
  }
  g.setDrawRange(0,Math.max(0,samples.length-1)*strips*6);
  for(let j=0;j<samples.length;j++){
   const a=samples[j],elapsed=Math.max(0,time-a.time),age=Math.min(1,elapsed/life);
   const fromTail=Math.min(1,(a.distance-samples[0].distance)/1.25);
   const tailInk=.05+.95*fromTail*fromTail*(3-2*fromTail);
   for(let k=0;k<strips;k++){
    const side=k-1,phase=a.distance*1.42+side*2.31;
    const bloom=1+Math.sin(phase+elapsed*1.94)*(.13+.26*age);
    const spread=side*(.21+elapsed*(.42+.35*a.p))*bloom;
    const half=(side===0?.41+.19*elapsed:.18+.14*elapsed)*bloom;
    const shear=(.03+.27*age)*Math.sin(phase*.93+elapsed*2.47);
    const curl=.14*age*Math.cos(phase*1.09+elapsed*1.73);
    for(let e=0;e<2;e++){
     const i=j*strips*2+k*2+e,lateral=spread+shear+(e*2-1)*half;
     pos.setXYZ(i,a.x+a.rx*lateral-a.rz*curl,.018+.006*k,a.z+a.rz*lateral+a.rx*curl);
     fade.setX(i,(1-age)**1.55*(.27+.65*a.p)*(side===0?.95:.91)*tailInk);
     uv.setXY(i,e,a.distance);ageAttr.setX(i,age);
    }
   }
  }
  for(const a of [pos,fade,uv,ageAttr])a.needsUpdate=true;
 }
 return {mesh:m,update,clear};
}
// Carved riverside buildings: the arches, stairs, balconies and spires are
// geometry, while the painted panels and leaves deliberately stay flat.
const sandstone=[0x90847e,0xb4a28c,0xc6b396,0xd5c096,0x968577];
const stoneDark=0x514c55, stoneLight=0xe8cf9e;
// A compact stone approach to a slim cedar jetty, not a full-width ghat.
function timberLanding(p,seed){
 const g=group(p,0,0,0);g.userData.facet="timber-landing";
 const stairs=group(g,0,0,0);stairs.userData.facet="stone-stair";
 const tints=[0xc0a88a,0xc9b092,0xd0b99a,0xbfa88e],stone=0x897b74,post=0x68524a,rope=0xc1a17a;
 for(let j=0;j<11;j++){
  const y=1.10-j*.080,z=3.06+j*.239;
  box(stairs,0,y-.087,z,1.74,.174,.253,stone);
  for(const x of [-.427,.427])box(stairs,x,y-.009,z,.835,.026,.231,tints[(j+seed+Number(x>0))%4]);
  box(stairs,0,y-.058,z+.131,1.72,.025,.027,0xe0c298);
 }
 for(const side of [-1,1]){
  const x=side*.947;
  for(let j=0;j<4;j++){
   const z=3.14+.72*j,y=1.10-.242*j;
   cyl(stairs,x,y+.239,z,.044,.052,.53,post,8);
   cyl(stairs,x,y+.486,z,.048,.048,.046,0x9a795e,8);
   if(j<3)bough(stairs,[x,y+.445,z],[x,y+.203,z+.72],.023,rope);
  }
 }
 const dock=group(g,0,0,0);dock.userData.facet="japanese-jetty";
 const width=1.03,start=5.43;
 for(let j=0;j<12;j++){
  const z=start+.169*j;
  box(dock,0,.255+j*.002,z,width,.082,.153,j%3===1?0xb18563:0xbd9970);
  if(j%3===0)box(dock,-.298,.301+j*.002,z,.017,.008,.116,0x735b50);
 }
 for(const side of [-1,1]){
  const x=side*.40;
  box(dock,x,.195,6.34,.084,.093,1.99,post);
  for(const z of [5.66,6.44,7.23]){
   cyl(dock,x,.201,z,.054,.075,.72,post,9);
   cyl(dock,x,.332,z,.061,.064,.065,rope,9);
  }
 }
 cyl(dock,-.64,.412,6.92,.051,.061,.82,post,8);
 box(dock,-.64,.804,6.92,.18,.07,.17,0x554451);
 paperLantern(dock,-.64,.65,6.92,.083);
 return g;
}
const decoLetter={
 P:["1110","1001","1110","1000","1000"],L:["100","100","100","100","111"],
 A:["0110","1001","1111","1001","1001"],Y:["1001","1001","0110","0010","0010"],
 R:["1110","1001","1110","1010","1001"],O:["0110","1001","1001","1001","0110"],
 M:["10001","11011","10101","10001","10001"]
};
function marqueeWord(p,name,y,z,unit=.052){
 const ink=0xffd6a0,width=name.split("").reduce((n,c)=>n+decoLetter[c][0].length+1,0)-1;
 let x=-width*unit/2;
 const face=group(p,0,y,z);face.userData.facet="playroom-marquee";
 for(const char of name){
  const rows=decoLetter[char];
  rows.forEach((row,j)=>[...row].forEach((on,k)=>{if(on==="1")luminous(box(face,x+k*unit,(2-j)*unit,0,unit*1.03,unit*1.03,.022,ink),ink)}));
  x+=(rows[0].length+1)*unit;
 }
}
// Playroom's app icon, embedded so the portable build needs no extra request.
export const playroomLogo = `<svg class="playroom-pin-mark" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="21" y="9" width="37" height="39" rx="10" fill="#71618f" transform="rotate(13 39.5 28.5)"/>
  <rect x="21" y="6" width="37" height="39" rx="10" fill="#c6b1ee" transform="rotate(13 39.5 25.5)"/>
  <g transform="rotate(-11 26 35)">
    <rect x="6" y="18" width="40" height="40" rx="10" fill="#236344"/>
    <rect x="6" y="15" width="40" height="39" rx="10" fill="#9be584"/>
    <path d="M22 25.5a1.8 1.8 0 0 1 2.8-1.5l13 8.9a1.8 1.8 0 0 1 0 3l-13 8.9a1.8 1.8 0 0 1-2.8-1.5z" fill="#143a2b"/>
    <path d="M15.5 31v7" stroke="#266044" stroke-width="2.7" stroke-linecap="round"/>
  </g>
</svg>`;
// Build the mark from solid, unlit shapes. Nothing needs to load or decode.
function playroomMark(p,y,z,size){
 const plate=group(p,0,y,z);
 plate.userData.facet="playroom-logo";
 const roundedRect=(x,y,w,h,r)=>{
  const q=new T.Shape();
  q.moveTo(x+r,y).lineTo(x+w-r,y).quadraticCurveTo(x+w,y,x+w,y+r)
   .lineTo(x+w,y+h-r).quadraticCurveTo(x+w,y+h,x+w-r,y+h)
   .lineTo(x+r,y+h).quadraticCurveTo(x,y+h,x,y+h-r)
   .lineTo(x,y+r).quadraticCurveTo(x,y,x+r,y);
  return q;
 };
 const face=(shape,z,c,turn=0,cx=32,cy=32)=>{
  const geo=new T.ShapeGeometry(shape,8);
  geo.translate(-cx,-cy,0);geo.rotateZ(turn);geo.translate(cx-32,cy-32,0);
  geo.scale(size/64,-size/64,1);
  // SVG y points down; flip triangle winding after mirroring.
  const indices=geo.index.array;
  for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
  geo.computeVertexNormals();
  return luminous(mesh(plate,geo,c,0,0,z-.10),c);
 };
 face(roundedRect(21,9,37,39,10),.112,0x71618f,.227,39.5,28.5);
 face(roundedRect(21,6,37,39,10),.116,0xc6b1ee,.227,39.5,25.5);
 face(roundedRect(6,18,40,40,10),.12,0x236344,-.192,26,35);
 face(roundedRect(6,15,40,39,10),.125,0x9be584,-.192,26,35);
 const play=new T.Shape().moveTo(22,25.5).quadraticCurveTo(22,23,24.8,24)
  .lineTo(37.8,32.9).quadraticCurveTo(40,34.4,37.8,35.9)
  .lineTo(24.8,44.8).quadraticCurveTo(22,46,22,43.3).closePath();
 face(play,.13,0x143a2b,-.192,26,35);
 face(roundedRect(14.15,29.65,2.7,9.7,1.35),.13,0x266044,-.192,26,35);
 return plate;
}
function casinoLighting(){
 const phases=Array.from({length:4},()=>new T.MeshBasicMaterial({toneMapped:false}));
 const cream=new T.Color(0xffe9b2),amber=new T.Color(0xffab43),day=new T.Color(0xd4a26e);
 function bulb(p,x,y,z,r,i){
  const o=sphere(p,x,y,z,r,0xffce80);
  o.material=phases[(i+16)%4];return o;
 }
 function update(time,dusk,reduced=false){
  for(const [i,mat] of phases.entries()){
   const shimmer=reduced?.61:.55+.34*Math.sin(time*1.85-i*Math.PI/2);
   mat.color.copy(day).lerp(amber,dusk*.78).lerp(cream,dusk*shimmer);
  }
 }
 update(0,0);return {bulb,update};
}

function playroomIslandDecor(island,hall){
 const root=group(island);
 root.name="playroom-casino-grounds";root.userData.batchBoundary=true;
 const {bulb}=hall.casinoLighting,brass=0xd1a06b,plum=0x5b334e,wine=0x992f4c,cream=0xf5d8a3;
 const carpet=group(root,0,1.102,2.57);
 carpet.name="playroom-red-carpet";
 inkBox(carpet,0,0,0,1.51,.016,1.28,wine);
 for(const side of [-1,1]){
  box(carpet,side*.652,.012,0,.033,.008,1.26,brass);
  for(const [k,z] of [1.97,2.49,3.015].entries()){
   const x=side*.96;
   cyl(root,x,1.135,z,.115,.125,.070,plum,10);
   cyl(root,x,1.279,z,.026,.041,.27,brass,10);
   bulb(root,x,1.429,z,.052,k);
   if(k!==2){
    const end=[2.49,3.015][k],mid=(z+end)*.5;
    bough(root,[x,1.371,z],[x,1.254,mid],.025,wine);
    bough(root,[x,1.254,mid],[x,1.371,end],.025,wine);
   }
  }
 }
 // Art Deco route markers light the garden all the way around the hall.
 const markers=group(root);markers.name="playroom-deco-garden-lights";
 for(const [i,[x,z]] of [[-4.56,1.63],[4.56,1.63],[-4.6,-1.2],[4.6,-1.2],[-3.65,-2.94],[3.65,-2.94]].entries()){
  cyl(markers,x,.803,z,.235,.278,.152,plum,8);
  cyl(markers,x,.997,z,.071,.138,.250,brass,8);
  cyl(markers,x,1.167,z,.071,.105,.090,cream,8);
  const diamond=inkBox(markers,x,1.409,z,.314,.314,.085,plum);diamond.rotation.z=Math.PI/4;
  const rim=box(markers,x,1.409,z+.051,.239,.239,.027,brass);rim.rotation.z=Math.PI/4;
  bulb(markers,x,1.405,z+.078,.079,i);
 }
 // Oversized dice and a poker-chip plinth give each side its own silhouette.
 const dice=group(root,-4.14,.73,.12);dice.name="playroom-dice-sculpture";
 cyl(dice,0,.10,0,.53,.59,.19,plum,16);
 cyl(dice,0,.205,0,.49,.49,.036,brass,16);
 for(const [k,[x,y,z,size,angle]] of [[-.205,.49,.1,.55,-.20],[.20,.65,-.14,.65,.26]].entries()){
  const die=group(dice,x,y,z);die.rotation.y=angle;
  rounded(die,0,0,0,size,size,size,k?cream:wine,.062);
  const pips=k?[[-1,1],[1,-1],[0,0],[-1,-1],[1,1]]:[[-1,1],[1,-1]];
  for(const [u,v] of pips)cyl(die,u*size*.22,v*size*.22,size*.504,.036,.036,.013,k?plum:cream,10).rotation.x=Math.PI/2;
 }
 const tokens=group(root,4.16,.73,.19);tokens.name="playroom-chip-sculpture";
 cyl(tokens,0,.10,0,.53,.59,.19,plum,16);
 for(const [k,[x,y,z,paint]] of [[-.16,.23,-.12,wine],[.09,.36,-.04,0x558e79],[.18,.49,.083,0xac5365]].entries()){
  const chip=group(tokens,x,y,z);chip.rotation.z=(k-1)*.09;
  cyl(chip,0,0,0,.38,.38,.127,paint,24);
  cyl(chip,0,.059,0,.315,.315,.028,cream,24);
  cyl(chip,0,.073,0,.282,.282,.026,paint,24);
  for(let n=0;n<8;n++){
   const a=n*Math.PI/4,mark=box(chip,Math.sin(a)*.362,.047,Math.cos(a)*.362,.067,.053,.061,cream);
   mark.rotation.y=a;
  }
 }
 batchStatic(root);
}

function casinoHall(p){
 const g=group(p,0,0,-.72);g.userData.facet="playroom-casino";g.userData.batchBoundary=true;
 const lights=casinoLighting(),{bulb}=lights;g.casinoLighting=lights;
 const shell=0xd9b890, gold=0xd7a768, cream=0xf5d6a4, plum=0x56405d, ink=0x30263f, red=0xa04f59;
 // Symmetrical stepped wings flank a tall, projecting entrance.
 inkBox(g,0,.18,-.10,6.22,.38,3.69,ink);
 inkBox(g,0,.39,.19,6.08,.13,3.40,gold);
 const deckY=.48,frontZ=1.49,backZ=-1.54,halfX=3.03;
 const front=panel("front",0,frontZ,"x",1,.13);
 const back=panel("back",0,backZ,"x",-1,.28);
 const left=panel("left",-halfX,0,"z",1,.21);
 const right=panel("right",halfX,0,"z",-1,.24);
 const roof=group(g,0,deckY,0),cap=group(roof,0,-deckY,0);
 roof.userData.batchBoundary=true;
 const face=group(front,0,-deckY,-frontZ),wings=group(face,0,0,.29);
 function panel(name,x,z,axis,dir,start){
  const hinge=group(g,x,deckY,z);
  hinge.name="playroom-wall-"+name;hinge.userData.batchBoundary=true;
  hinge.userData.fold={axis,dir,start};
  return hinge;
 }
 g.foldout={roof,walls:[front,left,right,back]};
 // The exterior faces become the undersides; only the lining faces up.
 wallLining(front,0,0,2.88,3.37,plum);
 inkBox(front,0,1.68,.18,2.87,3.36,.176,plum);
 const crest=group(front,0,2.10,-.095);
 for(const r of [.29,.40])mesh(crest,new T.TorusGeometry(r,.012,5,24),gold,0,0,0);
 const jewel=mesh(crest,new T.CircleGeometry(.20,4),red,0,0,-.005);
 jewel.rotation.y=Math.PI;
 for(const x of [-2.11,2.11])wallLining(front,x,0,1.96,2.26,shell);
 const backFace=group(back);backFace.rotation.y=Math.PI;
 wallLining(backFace,0,0,6.08,2.50,shell);
 wallLining(backFace,0,2.50,2.60,1.06,plum);
 // The service court repeats the front's gilded plum palette at a quieter scale.
 // Keep all relief on the outside of the rear hinge, below the wing and tower eaves.
 const court=group(backFace);
 court.name="playroom-rear-court";
 const bronze=0x89604f,amber=0xf5c489,pool=0x876067;
 function rearArch(x,y,w,h,z,color,lit=false){
  const r=w/2,q=new T.Shape().moveTo(-r,0).lineTo(r,0).lineTo(r,h-r);
  q.absarc(0,h-r,r,0,Math.PI,false);
  q.lineTo(-r,0).closePath();
  const o=mesh(court,new T.ShapeGeometry(q,12),color,x,y,z);
  if(lit)luminous(o,color);
 }
 // Wing cornices and plinth carry the same horizontal lines across the court.
 inkBox(court,0,.148,.119,5.92,.215,.070,plum);
 box(court,0,.282,.125,5.90,.026,.068,gold);
 for(const x of [-2.14,2.14]){
  inkBox(court,x,2.354,.125,1.68,.178,.087,plum);
  box(court,x,2.434,.169,1.68,.036,.044,cream);
  box(court,x,2.273,.151,1.68,.027,.055,gold);
  for(const dx of [-.40,.40]){
   const v=x+dx;
   rearArch(v,.47,.67,1.62,.108,bronze);
   rearArch(v,.515,.559,1.49,.116,ink);
   rearArch(v,.574,.453,1.36,.123,amber,true);
   for(const t of [-1,1])box(court,v+t*.082,1.194,.137,.022,1.24,.033,plum);
   box(court,v,1.666,.138,.449,.031,.032,plum);
   inkBox(court,v,.466,.158,.73,.094,.132,cream);
   box(court,v,.400,.144,.65,.043,.097,gold);
  }
 }
 // Stepped vertical bands frame the quiet rear entrance and tie into the setback tower.
 inkBox(court,0,1.37,.115,2.44,2.24,.041,pool);
 for(const x of [-2.891,-1.205,1.205,2.891]){
  inkBox(court,x,1.338,.142,.153,1.99,.085,cream);
  for(const dx of [-.043,0,.043])box(court,x+dx,1.345,.194,.012,1.79,.025,bronze);
  for(const y of [.344,2.331])inkBox(court,x,y,.156,.222,.108,.118,gold);
 }
 rearArch(0,.28,1.55,1.97,.144,cream);
 rearArch(0,.33,1.36,1.84,.150,gold);
 rearArch(0,.39,1.18,1.68,.158,plum);
 rearArch(0,1.494,.92,.482,.166,amber,true);
 box(court,0,1.477,.185,1.016,.059,.063,ink);
 for(const sign of [-1,1]){
  const x=sign*.282;
  inkBox(court,x,.924,.177,.525,1.047,.035,ink);
  inkBox(court,x,.974,.205,.405,.799,.026,red);
  for(const dx of [-.105,0,.105])box(court,x+dx,.974,.222,.014,.682,.019,bronze);
  box(court,sign*.084,.932,.237,.026,.186,.042,gold);
  inkBox(court,sign*.918,1.365,.179,.152,.45,.093,ink);
  luminous(box(court,sign*.918,1.385,.233,.080,.267,.057,amber),amber);
  for(const y of [1.223,1.548])box(court,sign*.918,y,.239,.139,.040,.082,gold);
 }
 inkBox(court,0,.245,.183,1.63,.102,.154,gold);
 inkBox(court,0,2.505,.146,2.58,.184,.125,plum);
 box(court,0,2.602,.206,2.59,.043,.074,gold);
 box(court,0,2.411,.191,2.38,.034,.088,cream);
 // A small brass-lettered plaque, recess, and diamond-shaped fan vent.
 inkBox(court,0,2.939,.135,2.20,.42,.091,bronze);
 inkBox(court,0,2.939,.186,2.10,.324,.056,ink);
 marqueeWord(court,"PLAYROOM",2.939,.225,.047);
 const medallion=inkBox(court,0,3.302,.140,.265,.265,.077,gold);
 medallion.rotation.z=Math.PI/4;
 const detail=inkBox(court,0,3.302,.190,.165,.165,.034,plum);
 detail.rotation.z=Math.PI/4;
 for(const x of [-.039,0,.039])box(court,x,3.302,.211,.012,x===0?.131:.080,.021,cream);
 box(court,0,3.506,.142,2.49,.052,.076,gold);
 // The Art Deco setbacks are one extruded roof, not separate buildings.
 const profile=new T.Shape().moveTo(-3.16,2.758);
 for(const [x,y] of [[3.16,2.758],[3.16,3.181],[1.60,3.181],[1.60,3.555],
  [1.24,3.555],[1.24,4.162],[-1.24,4.162],[-1.24,3.555],[-1.60,3.555],
  [-1.60,3.181],[-3.16,3.181]])profile.lineTo(x,y);
 profile.closePath();
 const roofCore=mesh(cap,new T.ExtrudeGeometry(profile,{depth:3.274,bevelEnabled:false}),0xc6a486,0,0,-1.584);
 roofCore.name="playroom-continuous-roof";
 roofCore.userData.draftedEdge=true;
 const slate=0x44364d,limestone=0xe5c5a8,wine=0x673d55;
 // Wrap each flat terrace in continuous coping and a gilt shadow line.
 for(const [y,w,d] of [[2.815,6.42,3.51],[3.173,6.37,3.48],[3.548,3.25,3.47],[4.158,2.56,3.48]]){
  inkBox(cap,0,y,.060,w,.083,d-.150,slate);
  box(cap,0,y+.047,.060,w-.013,.013,d-.156,gold);
 }
 for(const z of [-1.550,1.714]){
  box(cap,0,2.982,z,6.30,.086,.045,wine);
  for(const x of [-2.38,2.38]){
   for(const dx of [-.51,0,.51])box(cap,x+dx,3.076,z,.11,.101,.047,limestone);
  }
  inkBox(cap,0,3.863,z,1.86,.47,.091,plum);
  for(const s of [-1,1]){
   for(const x of [.89,1.065,1.158])box(cap,s*x,3.856,z,.043,.515,.106,limestone);
  }
  for(const x of [-.33,-.22,-.11,0,.11,.22,.33]){
   const flare=box(cap,x*.76,3.884,z+Math.sign(z)*.056,.023,.25-Math.abs(x)*.28,.016,gold);
   flare.rotation.z=-x*1.12;
  }
  const badge=inkBox(cap,0,3.715,z+Math.sign(z)*.07,.117,.117,.020,cream);
  badge.rotation.z=Math.PI/4;
 }
 inkBox(cap,0,4.263,-.015,2.18,.20,2.88,slate);
 inkBox(cap,0,4.425,-.015,1.74,.14,2.42,limestone);
 box(cap,0,4.503,-.015,1.68,.025,2.36,gold);
 // Frosted leaded glass and layered pilasters, rather than timber screens.
 function decoBay(parent,x,base,z,w,h){
  inkBox(parent,x,base+h*.5,z,w,h,.073,bronze);
  const face=z+.041;
  box(parent,x,base+h*.5,face,w-.084,h-.094,.016,ink);
  for(const s of [-1,1]){
   const u=x+s*(w-.106)*.247;
   luminous(box(parent,u,base+h*.413,face+.011,(w-.126)*.5,h*.675,.014,amber),0xe5aa83);
   luminous(box(parent,u,base+h*.824,face+.011,(w-.126)*.5,h*.109,.014,amber),0xf4c493);
  }
  box(parent,x,base+h*.737,face+.028,w-.082,.043,.021,gold);
  box(parent,x,base+h*.48,face+.024,.024,h-.126,.019,plum);
  box(parent,x,base-.010,z+.028,w+.066,.082,.117,limestone);
  box(parent,x,base+h+.022,z+.030,w+.049,.055,.116,gold);
 }
 function pilaster(parent,x,y,z,h,w){
  inkBox(parent,x,y,z,w,h,.10,cream);
  for(const dx of [-.26,0,.26])box(parent,x+w*dx,y,z+.057,.013,h-.14,.015,bronze);
  for(const s of [-1,1]){
   inkBox(parent,x,y+h*.5*s,z+.009,w+.068,.109,.133,gold);
   box(parent,x,y+(h*.5+.078)*s,z+.013,w+.037,.040,.121,plum);
  }
 }
 for(const [wall,turn] of [[left,-1],[right,1]]){
  const wallFace=group(wall);wallFace.rotation.y=turn*Math.PI/2;
  wallLining(wallFace,0,0,2.98,2.49,shell);
  for(const u of [-.85,0,.85])decoBay(wallFace,u,.505,.12,.63,1.45);
  for(const u of [-1.334,-.424,.424,1.334])pilaster(wallFace,u,1.25,.119,1.99,.128);
  inkBox(wallFace,0,2.342,.129,2.91,.125,.110,plum);
  box(wallFace,0,2.265,.166,2.91,.027,.063,gold);
 }
 for(const s of [-1,1]){
  const x=s*2.125;
  inkBox(wings,x,1.608,1.295,1.77,2.15,.145,0xb5927f);
  for(const dx of [-.34,.34])decoBay(wings,x+dx,.828,1.378,.556,1.46);
  for(const dx of [-.726,0,.726])pilaster(wings,x+dx,1.581,1.393,1.93,.135);
  inkBox(wings,x,.594,1.386,1.806,.157,.220,plum);
  inkBox(wings,x,2.656,1.379,1.817,.137,.224,gold);
  box(wings,x,2.745,1.395,1.868,.042,.228,cream);
  pilaster(face,s*1.284,2.11,1.813,2.76,.15);
 }
 // Recessed brass double doors below the existing marquee and app mark.
 inkBox(face,0,.957,1.822,1.96,1.081,.101,bronze);
 inkBox(face,0,.946,1.885,1.75,.960,.072,ink);
 for(const s of [-1,1]){
  inkBox(face,s*.434,.929,1.928,.814,.891,.041,wine);
  luminous(box(face,s*.434,1.083,1.952,.580,.420,.014,amber),0xe8b187);
  box(face,s*.434,1.083,1.965,.037,.43,.022,plum);
  box(face,s*.115,.877,1.968,.034,.192,.038,gold);
 }
 box(face,0,.501,1.963,1.80,.048,.139,gold);
 for(let n=0;n<3;n++)inkBox(g,0,.128+n*.13,2.61-n*.19,2.40-n*.095,.15,.83,gold);
 inkBox(g,0,.427,2.57,1.04,.016,.43,red);
 // Set the small, unframed mark into the center of the facade panel.
 playroomMark(face,2.96,1.766,1.29);
 inkBox(face,0,1.74,1.945,3.66,.75,.38,gold);
 inkBox(face,0,1.75,2.151,3.42,.54,.07,ink);
 marqueeWord(face,"PLAYROOM",1.75,2.194,.081);
 for(let j=0;j<17;j++)for(const y of [1.426,2.054]){
  bulb(face,(j-8)*.207,y,2.171,.043,j);
 }
 // Three stepped strands follow the Art Deco silhouette, on both faces.
 for(const sign of [-1,1]){
  const z=sign===1?1.794:-1.687;
  for(const [row,[h,w]] of [[0,[3.135,6.18]],[1,[3.518,3.08]],[2,[4.121,2.42]]]){
   const n=Math.floor(w/.212);
   const strand=group(cap);strand.name="playroom-deco-bulb-strand";
   for(let j=0;j<=n;j++)bulb(strand,(j/n-.5)*w,h,z,.036+(row===2?.007:0),j+row);
  }
 }
 // Warm pools make the marquee look lit without casting extra shadows.
 for(const side of [-1,1])glow(face,side*1.14,1.286,2.25,.52).material.depthTest=true;
 return g;
}
function wallLining(p,x,y,w,h,paint){
 inkBox(p,x,y+h/2,.044,w,h,.114,paint);
 // Thin parquet and an inset brass border become an extension of the room floor.
 box(p,x,y+h/2,-.046,w-.018,h-.02,.066,0xa57858);
 for(let r=1;r<Math.ceil(h/.28);r++){
  const v=r*.28;if(v>h-.06)break;
  box(p,x,y+v,-.080,w-.065,.011,.006,0x68463d);
  const offset=(r%3-1)*w*.19;
  box(p,x+offset,y+v-.14,-.080,.011,.27,.006,0x68463d);
 }
 for(const dx of [-1,1]){
  box(p,x+dx*(w/2-.055),y+h/2,-.084,.018,h-.08,.010,0xe9bd81);
  box(p,x,y+h/2+dx*(h/2-.044),-.084,w-.11,.018,.010,0xe9bd81);
 }
}
function classicLighthouse(p){
 const g=group(p);g.userData.facet="lighthouse";
 const white=0xf7ead1,red=0xa24942,dark=0x41515a;
 cyl(g,0,.18,0,1.22,1.34,.36,0xbe9984,16);
 const bands=[[.36,1.12,1.015,1.36,white],[1.72,1.015,.935,.94,red],[2.66,.935,.833,1.04,white],[3.70,.833,.749,.81,red],[4.51,.749,.725,.30,white]];
 for(const [y,bottom,top,h,color] of bands)cyl(g,0,y+h*.5,0,top,bottom,h,color,28);
 // Narrow dark window reveals and a traditional lantern gallery railing.
 for(const [y,r] of [[1.02,1.07],[2.24,.97],[3.24,.89],[4.10,.79]]){
  const z=r+.006;
  box(g,0,y,z,.23,.39,.035,dark);
  box(g,0,y-.21,z+.023,.30,.047,.071,white);
 }
 cyl(g,0,4.83,0,1.075,.815,.19,dark,26);
 cyl(g,0,4.955,0,1.074,1.081,.08,white,28);
 const lantern=new T.Mesh(new T.CylinderGeometry(.574,.574,.74,24,1,true),new T.MeshBasicMaterial({color:0xb1d4d0,transparent:true,side:T.DoubleSide,opacity:.27,depthWrite:false}));lantern.position.y=5.32;g.add(lantern);
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6,x=Math.cos(a),z=Math.sin(a);
  cyl(g,x*.578,5.31,z*.578,.023,.023,.74,dark,7);
  cyl(g,x*.976,5.13,z*.976,.024,.027,.40,dark,7);
 }
 for(const y of [5.05,5.34]){
  const rail=mesh(g,new T.TorusGeometry(.976,.027,8,48),dark,0,y,0);rail.rotation.x=Math.PI/2;
 }
 cyl(g,0,5.70,0,.66,.68,.14,dark,26);
 cyl(g,0,6.00,0,.054,.708,.47,red,26);
 cyl(g,0,6.283,0,.034,.048,.18,dark,8);
 return g;
}
// Timber frames, thin paper screens and printed cloth over modeled rooflines.
const sumi=0x383545, plaster=0xe4cd9a, tiles=0x364c62, beni=0x9e4943, brass=0xd6a06a;
function shoji(g,x,y,z,w,h,lamp=false){
 const backing=inkBox(g,x,y+h*.50,z,w,h,.060,sumi);
 const paper=box(g,x,y+h*.50,z+.038,w-.056,h-.065,.022,lamp?0xe8b47a:0xd9c49d);
 if(lamp)luminous(paper,0xeac18b);
 for(let i=1;i<4;i++)box(g,x+(i/4-.5)*w,y+h*.50,z+.056,.019,h,.018,sumi);
 for(let i=1;i<5;i++)box(g,x,y+i*h/5,z+.057,w,.017,.020,sumi);
 return backing;
}
function waveEmblem(g,x,y,z,r,color=0xf3ddad){
 const l=group(g,x,y,z),pos=[];
 for(const b of [.44,.70,.94])for(let j=0;j<12;j++){
  const a=j*Math.PI/12,c=(j+1)*Math.PI/12;
  pos.push(Math.cos(a)*r*b,Math.sin(a)*r*b,0,Math.cos(c)*r*b,Math.sin(c)*r*b,0);
 }
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 const stamp=new T.LineSegments(geo,new T.LineBasicMaterial({color,toneMapped:false}));stamp.userData.inkStamp=true;l.add(stamp);
 return l;
}
function noren(g,x,y,z,w,h,color=0x566677){
 const split=group(g,x,y,z);split.userData.facet="printed-noren";
 bough(split,[-w*.54,0,.016],[w*.54,0,.016],.021,0xa27758);
 for(let i=0;i<3;i++){
  const d=w/3*.95,xx=(i-1)*w/3;
  const shape=new T.Shape().moveTo(xx-d*.5,0).lineTo(xx+d*.5,0)
   .lineTo(xx+d*.5,-h*(.91+i*.013)).quadraticCurveTo(xx,-h,xx-d*.5,-h*.93).closePath();
  const mesh=new T.Mesh(new T.ShapeGeometry(shape,9),printCard(color));
  split.add(mesh);waveEmblem(split,xx,-h*.695,.013,d*.37);
 }
 return split;
}
function paperLantern(g,x,y,z,size=.20){
 const light=sphere(g,x,y,z,size,0xf6c38a);light.scale.set(.80,1.24,.80);
 luminous(light,0xeeb171);
 for(let i=-2;i<=2;i++){
  const r=size*.79*Math.sqrt(1-(i*.31)**2);
  const line=mesh(g,new T.TorusGeometry(r,.008,5,20),0xaf7154,x,y+i*size*.31,z);line.rotation.x=Math.PI*.5;
 }
 for(const side of [-1,1])cyl(g,x,y+side*size*1.10,z,size*.44,size*.47,.05,sumi,12);
 glow(g,x,y,z,size*3.15);
}
function machiya(p,x,z,w,d,h,color=plaster,variant=0){
 const g=group(p,x,0,z);g.userData.facet="machiya";
 inkBox(g,0,.125,0,w+.25,.25,d+.20,0x71685d).material=printCard(0x77695d);
 const wall=inkBox(g,0,.225+h*.5,0,w,h+.07,d,color);
 wall.name="painted-wall";wall.material=printCard(color);
 const front=d*.503;
 for(const side of [-1,1]){
  inkBox(g,side*w*.485,h*.5+.26,front,.093,h,.11,sumi);
  for(let j=0;j<6;j++)box(g,side*w*.505,.40+j*h*.126,0,.035,.033,d+.05,0x70514b);
 }
 inkBox(g,0,.26+h*.56,front,w+.064,.10,.115,sumi);
 for(let j=0;j<4;j++)shoji(g,(j-1.5)*w*.223,.39,front+.035,w*.207,h*.398,variant%2===0);
 if(h>1.40){
  for(let j=0;j<5;j++)shoji(g,(j-2)*w*.169,.37+h*.57,front+.011,w*.15,h*.282,false);
  for(let j=0;j<13;j++)box(g,(j-6)*w*.065,h*.71+.31,front+.098,.033,h*.30,.046,sumi);
 }
 connectedRoof(g,w,d,h+.254,variant%3===1?0x46545e:tiles);
 const awning=rounded(g,0,h*.57+.36,front+.32,w+.28,.104,.71,0x495064,.026);awning.rotation.x=.15;
 awning.material=printCard(0x495064);
 for(const side of [-1,1])bough(g,[side*w*.405,h*.57+.30,front-.025],[side*w*.405,h*.57+.308,front+.47],.036,sumi);
 if(w>2.4)noren(g,0,h*.56+.33,front+.71,w*.49,h*.24,variant%2===0?0x9f514c:0x536878);
 if(variant!==3)for(const side of [-1,1])paperLantern(g,side*w*.41,h*.56+.09,front+.53,.15);
 return g;
}
function pagoda(p,x,y,z,w,h,tint=beni,tierCount=3){
 const g=group(p,x,y,z);g.userData.facet="pagoda";
 for(let j=0;j<tierCount;j++){
  const wd=w*(1-.193*j),lvl=h*j/tierCount,gh=h/tierCount;
  const wall=box(g,0,lvl+gh*.425,0,wd,gh*.89,wd*.84,j%2?tint:plaster);
  wall.material=printCard(j%2?tint:plaster);
  wall.name="pagoda-wall-course";
  for(const side of [-1,1]){
   inkBox(g,side*wd*.47,lvl+gh*.39,wd*.434,.074,gh*.76,.097,tint);
   box(g,side*wd*.5,lvl+gh*.71,0,.098,.060,wd*.90,sumi);
  }
  shoji(g,0,lvl+gh*.14,wd*.433,wd*.40,gh*.50,j===0);
  connectedRoof(g,wd,wd*.84,lvl+gh*.847,tiles,Math.min(.40,gh*.34));
  box(g,0,lvl+gh*.80,wd*.49,wd*1.07,.087,.10,tint);
 }
 const spireY=h+.10;
 cyl(g,0,spireY,0,.079,.113,.56,brass,10);
 for(let j=0;j<5;j++)cyl(g,0,spireY-.035+j*.069,0,.114-j*.014,.117-j*.015,.030,brass,12);
 sphere(g,0,spireY+.29,0,.062,brass);
 return g;
}
function torii(p,x,y,z,scale=1){
 const g=group(p,x,y,z);g.userData.facet="torii";g.scale.setScalar(scale);
 for(const side of [-1,1]){
  const post=cyl(g,side*.70,.95,0,.085,.11,1.90,beni,10);post.rotation.z=.065*side;
  cyl(g,side*.759,.136,0,.116,.139,.274,sumi,12);
 }
 inkBox(g,0,1.56,0,1.84,.111,.167,beni);
 inkBox(g,0,1.90,0,2.02,.13,.224,beni);
 const k=new T.Shape().moveTo(-1.16,1.978).quadraticCurveTo(0,1.87,1.16,1.978)
  .lineTo(1.13,2.106).quadraticCurveTo(0,1.99,-1.13,2.106).closePath();
 mesh(g,new T.ExtrudeGeometry(k,{depth:.226,bevelEnabled:false,curveSegments:16}),sumi,0,0,-.113);
 inkBox(g,0,1.714,.077,.198,.244,.067,plaster);
 return g;
}
// A contemporary coastal villa, drawn with the same ink faces as the
// other islands. The glazing, cedar and cantilever stay stage pieces.
function designHouse(p){
 const house=group(p,0,0,-.59);house.name="design-studio-villa";
 house.userData.facet="design-studio-villa";house.userData.batchBoundary=true;
 const stone=0xe0d6be,plinth=0x678080,charcoal=0x334f59,cedar=0x9e6d50,brass=0xe4b78b;
 const frontZ=1.46,backZ=-1.55,halfX=2.88,panelY=.44,h=2.38;
 inkBox(house,0,.19,-.05,6.25,.37,3.55,charcoal);
 inkBox(house,0,.379,-.05,6.10,.14,3.45,stone);
 for(let j=0;j<3;j++)inkBox(house,.56,.12+j*.10,2.22-j*.235,2.35+j*.12,.13,.61,plinth);
 function wall(name,x,z,axis,dir,start){
  const part=group(house,x,panelY,z);part.name="studio-wall-"+name;
  part.userData.batchBoundary=true;part.userData.fold={axis,dir,start};return part;
 }
 const north=wall("front",0,frontZ,"x",1,.15),south=wall("back",0,backZ,"x",-1,.29);
 const west=wall("left",-halfX,0,"z",1,.22),east=wall("right",halfX,0,"z",-1,.25);
 const roof=group(house,0,panelY,0);roof.name="studio-cantilever-roof";roof.userData.batchBoundary=true;
 house.foldout={roof,walls:[north,west,east,south]};
 function face(parent,angle,w){
  const f=group(parent);f.rotation.y=angle;
  // Inside of each panel turns into a patio. Its engraved joints remain
  // beneath the models and do not rotate with the props or camera.
  box(f,0,h/2,-.067,w-.07,h-.05,.073,plinth);
  for(let j=1;j<7;j++)box(f,0,h*j/7,-.108,w-.16,.016,.007,0x495e64);
  for(const x of [-w*.46,w*.46])box(f,x,h*.50,-.112,.017,h-.11,.007,0xbca98f);
  inkBox(f,0,h/2,.03,w,h,.128,stone);
  return f;
 }
 function glazing(parent,x,y,w,ht){
  inkBox(parent,x,y,.126,w,ht,.079,charcoal);
  for(let j=0;j<3;j++){
   const mid=x+(j-1)*w*.321,ww=w*.304;
   box(parent,mid,y,.171,ww,ht*.91,.017,[0x749fa6,0x89a8a5,0x527988][j]).material=printCard([0x749fa6,0x89a8a5,0x527988][j]);
   // A single diagonal painted reflection inside each bronze-mullioned pane.
   const shape=new T.Shape().moveTo(-ww*.46,-ht*.11).lineTo(ww*.46,ht*.36)
    .lineTo(ww*.46,ht*.50).lineTo(-ww*.46,ht*.015).closePath();
   const glint=new T.Mesh(new T.ShapeGeometry(shape),printCard(j===1?0xb7c5b2:0x9bbabc));
   glint.position.set(mid,y-.095,.182);parent.add(glint);
   box(parent,mid,y-ht*.19,.190,.19*ww,.016,.018,brass);
  }
  box(parent,x,y-ht*.48,.185,w,.050,.048,cedar);
 }
 const front=face(north,0,2*halfX);
 glazing(front,.67,1.12,3.54,1.86);
 for(let j=0;j<10;j++)inkBox(front,-2.56+j*.126,1.14,.167,.069,1.88,.129,j%2?cedar:0xb68059);
 inkBox(front,0,2.33,.161,5.78,.18,.28,charcoal);
 inkBox(front,.53,.198,.220,2.86,.088,.25,stone);
 const westFace=face(west,-Math.PI/2,3.03),eastFace=face(east,Math.PI/2,3.03);
 glazing(westFace,-.03,1.23,2.33,1.23);glazing(eastFace,.02,1.23,2.14,1.55);
 const back=face(south,Math.PI,2*halfX);
 glazing(back,-.87,1.22,2.56,1.14);
 for(let j=0;j<7;j++)box(back,1.60+j*.16,1.19,.156,.076,1.45,.12,cedar);
 // Offset upper living room, deep blade canopy and an occupied roof terrace.
 inkBox(roof,.11,2.42,-.02,6.28,.15,3.43,charcoal);
 inkBox(roof,.23,2.58,-.04,6.20,.20,3.46,stone);
 inkBox(roof,-.57,2.93,-.36,3.72,.65,2.46,cedar);
 const clerestory=group(roof,-.58,2.95,.90);
 glazing(clerestory,0,0,3.46,.57);
 inkBox(roof,-.51,3.29,-.30,4.37,.166,2.89,stone);
 inkBox(roof,-.48,3.40,-.33,4.22,.066,2.87,0xb5a899);
 for(const x of [.99,2.48])box(roof,x,2.73,.92,.08,.19,.078,charcoal);
 box(roof,1.74,2.82,.94,1.57,.045,.073,charcoal);
 inkBox(roof,1.79,2.72,-.47,1.28,.15,.49,plinth);
 for(let j=0;j<7;j++){
  const grass=sphere(roof,1.24+j*.18,2.85,-.47+.07*(j%2),.14,j%2?0x8a9776:0x65836d);
  grass.scale.set(.88,1.3,.74);
 }
 // The exterior terrace stays attached when the house opens.
 for(const side of [-1,1]){
  const x=side*2.62;inkBox(house,x,.46,1.86,.57,.15,.47,cedar);
  for(let j=0;j<3;j++)sphere(house,x+(j-1)*.12,.59,1.86,.14,j%2?0x899775:0x516f6b).scale.set(.9,1.20,.85);
 }
 return house;
}
// Compact etched lettering, built as one architectural inlay instead of a font download.
const labGlyphs={
 L:["100","100","100","100","111"],A:["010","101","111","101","101"],
 B:["110","101","110","101","110"],U:["101","101","101","101","111"],
 P:["110","101","110","100","100"],I:["111","010","010","010","111"]
};
function labStamp(p,label,x,y,z,unit,color){
 const geo=new T.BufferGeometry(),verts=[],left=x-(label.length*4-2)*unit/2,r=unit*.43;
 for(const [i,ch] of [...label].entries())labGlyphs[ch].forEach((row,j)=>[...row].forEach((n,k)=>{
  if(n==="0")return;
  const a=left+(4*i+k)*unit,b=y+(2-j)*unit;
  verts.push(a-r,b-r,0,a+r,b-r,0,a+r,b+r,0,a-r,b-r,0,a+r,b+r,0,a-r,b+r,0);
 }));
 geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();
 return luminous(mesh(p,geo,color,0,0,z),color);
}
const labColors={ink:0x293747,shell:0xfffbf4,metal:0x7f919e,edge:0xb3bfc6,panel:0xf2f5f3,steel:0xd1dbe0,
 glass:0x3b6271,cyan:0x97ded9,warm:0xe3bc91,paper:0xf7e4bd};
function fieldLab(town){
 const c=labColors,lab=group(town,0,0,-.72);
 lab.userData.facet="case-studies-lab";lab.userData.batchBoundary=true;
 inkBox(lab,0,.127,0,5.86,.25,3.61,c.ink);
 inkBox(lab,0,.269,.04,5.76,.10,3.55,c.edge);
 for(const side of [-1,1]){
  const x=side*2.46;
  inkBox(lab,x,.347,1.89,1.04,.086,.45,c.metal);
  for(const z of [1.732,1.868,2.004])box(lab,x,.402,z,.88,.022,.025,c.edge);
 }
 const hatch=group(lab,0,.327,-1.67);hatch.name="case-lab-hatch";hatch.userData.batchBoundary=true;
 const shroud=group(hatch,0,-.327,1.67);
 lab.labHatch=hatch;
 const profile=new T.Shape().moveTo(-1.729,.323).lineTo(1.729,.323).lineTo(1.729,1.64)
  .bezierCurveTo(1.65,2.31,.98,2.90,0,2.90).bezierCurveTo(-.98,2.90,-1.65,2.31,-1.729,1.64).closePath();
 const vault=mesh(shroud,new T.ExtrudeGeometry(profile,{depth:3.09,bevelEnabled:false,curveSegments:10}),c.shell,0,0,-1.52);
 vault.name="case-lab-barrel-vault";vault.userData.draftedEdge=true;
 const front=1.581;
 const pane=new T.Shape().moveTo(-1.48,.578).lineTo(1.48,.578).lineTo(1.48,1.60)
  .bezierCurveTo(1.38,2.22,.78,2.623,0,2.623).bezierCurveTo(-.78,2.623,-1.38,2.22,-1.48,1.60).closePath();
 mesh(shroud,new T.ShapeGeometry(pane,14),c.glass,0,0,front);
 const insidePane=new T.Shape().moveTo(-1.35,.64).lineTo(1.35,.64).lineTo(1.35,1.57)
  .bezierCurveTo(1.28,2.14,.72,2.488,0,2.488).bezierCurveTo(-.72,2.488,-1.28,2.14,-1.35,1.57).closePath();
 mesh(shroud,new T.ShapeGeometry(insidePane,14),0x547f89,0,0,front+.008);
 for(const [x,h] of [[-1.266,1.21],[-.856,1.51],[-.423,1.76],[0,1.84],[.423,1.76],[.856,1.51],[1.266,1.21]]){
  box(shroud,x,.626+h*.5,front+.021,.039,h,.027,c.ink);
 }
 for(const y of [.63,1.16,1.73])box(shroud,0,y,front+.024,y>1.7?2.71:2.93,.052,.043,c.ink);
 inkBox(shroud,0,2.186,front+.044,1.23,.39,.105,c.ink);
 labStamp(shroud,"LAB",0,2.194,front+.100,.052,c.cyan);
 for(const z of [-1.22,-.49,.24,.98]){
  // Contiguous ribs mark the curved barrel in the same ink as the island art.
  const edge=profile.getPoints(12).filter(v=>v.y>1.63);
  for(let i=1;i<edge.length;i++){
   const a=edge[i-1],b=edge[i];if(Math.abs(a.x-b.x)>.62)continue;
   bough(shroud,[a.x*1.007,a.y+.012,z],[b.x*1.007,b.y+.012,z],.028,c.edge);
  }
 }
 for(const sign of [-1,1]){
  const x=sign*2.249;
  inkBox(shroud,x,1.026,-.072,1.25,1.40,3.19,c.panel);
  inkBox(shroud,x,1.766,-.095,1.38,.137,3.23,c.shell);
  inkBox(shroud,x,1.863,-.124,1.28,.068,3.17,c.edge);
  inkBox(shroud,x,1.112,1.571,1.04,.780,.081,c.ink);
  for(let j=0;j<4;j++){
   box(shroud,x,1.365-j*.142,1.627,.91,.043,.049,c.edge);
   if(j<2)luminous(box(shroud,x,1.408-j*.142,1.624,.775,.019,.021,c.cyan),c.cyan);
  }
  for(let j=0;j<3;j++)inkBox(shroud,sign*2.91,.961,-.94+j*.91,.18,.54,.64,c.ink);
  for(const z of [-1.44,1.40])box(shroud,x,1.849,z,1.27,.04,.071,c.warm);
 }
 inkBox(shroud,0,1.141,-1.554,2.96,.626,.090,c.ink);
 for(let j=0;j<8;j++)box(shroud,(j-3.5)*.338,1.124,-1.615,.207,.49,.092,c.edge);
 // Radio mast sits at the rear end of the shroud, away from the door and viewing angle.
 const mast=group(shroud,1.012,2.31,-1.012);
 cyl(mast,0,.29,0,.035,.051,.72,c.ink,8);
 for(const y of [.36,.49,.61])box(mast,0,y,0,.38,.026,.027,c.edge);
 luminous(sphere(mast,0,.674,0,.052,c.warm),c.warm);
 return lab;
}

function caseLabEquipment(island){
 const c=labColors;
 const pad=(x,z,name)=>{
  const g=group(island,x,.72,z);g.userData.facet=name;g.userData.batchBoundary=true;
  cyl(g,0,.052,0,.89,.94,.13,c.ink,16);
  cyl(g,0,.132,0,.83,.87,.055,c.shell,16);
  return g;
 };
 const scope=pad(-3.94,.44,"case-lab-telescope");
 for(const a of [.31,2.4,4.5]){
  const x=Math.sin(a)*.61,z=Math.cos(a)*.61;
  bough(scope,[x,.18,z],[x*.19,.91,z*.19],.057,c.ink);
  box(scope,x,.172,z,.16,.035,.16,c.edge);
 }
 cyl(scope,0,.675,0,.113,.15,.80,c.edge,12);
 const tube=group(scope,0,1.13,0);
 tube.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-.37,.54,.68).normalize());
 cyl(tube,0,.19,0,.235,.217,1.36,c.shell,20);
 cyl(tube,0,.79,0,.258,.258,.24,c.edge,20);
 cyl(tube,0,.908,0,.213,.234,.038,c.ink,20);
 cyl(tube,0,.929,0,.165,.165,.014,c.cyan,20);
 cyl(tube,0,-.495,0,.137,.149,.19,c.ink,14);
 cyl(tube,0,-.619,0,.076,.088,.151,c.metal,12);
 box(tube,.13,.34,-.19,.095,.46,.098,c.ink);
 cyl(tube,.13,.567,-.19,.049,.049,.055,c.cyan,10);

 const radar=pad(3.91,.48,"case-lab-radar");
 inkBox(radar,0,.31,0,.90,.27,.69,c.panel);
 cyl(radar,0,.69,0,.145,.224,.69,c.metal,14);
 cyl(radar,0,.942,0,.25,.25,.177,c.ink,14);
 const dish=group(radar,0,1.53,0);
 dish.rotation.set(.88,.354,-.10);
 for(const x of [-.26,.26])bough(radar,[x,.965,0],[x,1.53,0],.063,c.edge);
 const r=.81,rise=.325;
 const point=(a,s)=>[Math.cos(a)*r*s,rise*s*s,Math.sin(a)*r*s];
 const curve=Array.from({length:10},(_,i)=>{
  const t=i/9;return new T.Vector2(.006+r*t,rise*t*t);
 });
 const bowl=mesh(dish,new T.LatheGeometry(curve,28),c.panel,0,0,0);
 bowl.material=celPaint(bowl.material.clone());bowl.material.side=T.DoubleSide;
 const rim=mesh(dish,new T.TorusGeometry(r,.028,8,32),c.ink,0,rise,0);
 rim.rotation.x=Math.PI/2;
 for(let k=0;k<8;k++)for(let j=0;j<4;j++){
  const a=k*Math.PI/4,u=point(a,j/4),v=point(a,(j+1)/4);
  u[1]+=.013;v[1]+=.013;bough(dish,u,v,.014,c.edge);
 }
 for(const a of [.22,2.31,4.40])bough(dish,point(a,.89),[0,.64,0],.018,c.ink);
 cyl(dish,0,.638,0,.079,.095,.15,c.ink,14);
 luminous(sphere(dish,0,.725,0,.049,c.cyan),c.cyan);
}

const keeperPaint={
 cloud:0xf0d6b3, trim:0xffe4bc, sage:0x7d9580, moss:0x5d786d, slate:0x4c6071, ridge:0x344b5c,
 oak:0xb88a67, walnut:0x725146, plaster:0xe0bd98, ink:0x41373f, apricot:0xf0ac76,
 stone:0x93877f, berry:0xa55e5a, linen:0xf4daaa
};
const keeperSite={x:-4.25,z:2.10,yaw:-.30,depth:1.55};
function keeperCottage(town){
 const c=keeperPaint, deck=.396, half=1.820, end=1.180, h=1.57;
 const {x:siteX,z:siteZ,yaw,depth:stretch}=keeperSite;
 // Keep the single-storey elevation and front width; extend behind the entrance.
 // The angle lets the deeper rear and the four folding panels clear the tower.
 const g=group(town,siteX,0,siteZ);g.rotation.y=yaw;g.scale.z=stretch;
 g.userData.facet="keeper-cottage";g.userData.batchBoundary=true;
 // Sink the masonry course into the slope at the extended rear.
 inkBox(g,0,-.205,.020,3.652,.365,2.427,0x82756e);
 const footing=inkBox(g,0,.155,.02,3.68,.37,2.46,c.stone);footing.name="keeper-stone-footing";
 inkBox(g,0,.335,.02,3.75,.12,2.49,c.walnut);
 for(let j=0;j<2;j++)for(let k=0;k<9;k++){
  const x=(k-4)*.401+(j?.07:0);
  box(g,x,.121+j*.092,1.254,.345,.058,.028,k%3===0?0xb8a294:0x8c8077);
 }
 for(const [i,[w,y,z]] of [[1.08,.062,1.558],[.99,.168,1.447],[.91,.267,1.340]].entries()){
  inkBox(g,.56,y,z,w,.111,.39,i===2?c.oak:c.stone);
 }
 const spec=[["front",0,end,"x",1,.12,0],["left",-half,0,"z",1,.21,-Math.PI/2],
  ["right",half,0,"z",-1,.23,Math.PI/2],["back",0,-end,"x",-1,.27,Math.PI]];
 const walls=spec.map(([name,x,z,axis,dir,start,angle])=>{
  const w=group(g,x,deck,z);w.name="keeper-wall-"+name;w.userData.batchBoundary=true;
  w.userData.fold={axis,dir,start};
  const p=group(w);p.rotation.y=angle;
  const width=axis==="z"?end*2:half*2;
  // Each panel is clapboard to the shore and painted wainscot to the room.
  inkBox(p,0,h*.5,.011,width,h,.119,c.cloud);
  box(p,0,h*.27,-.058,width-.027,h*.51,.035,c.sage);
  box(p,0,h*.53,-.076,width-.046,.045,.025,c.walnut);
  for(let i=0;i<10;i++){
   const y=.08+i*.153;
   box(p,0,y,.075,width-.032,.023,.020,i===9?0xcbb095:0xd0b69a);
  }
  for(const u of [-1,1]){
   box(p,u*(width*.5-.048),h*.5,.084,.078,h,.061,c.trim);
   box(p,0,u>0?h-.045:.057,.083,width,.078,.056,c.trim);
  }
  const window=(x,y,ww,hh,shutters=true)=>{
   inkBox(p,x,y,.096,ww+.126,hh+.132,.058,c.trim);
   box(p,x,y,.133,ww,hh,.036,c.ink);
   luminous(box(p,x,y,.160,ww-.061,hh-.065,.023,c.linen),0xf1c282);
   for(const u of [-1,1]){
    if(shutters){
     inkBox(p,x+u*(ww*.5+.146),y,.137,.177,hh+.056,.063,c.moss);
     for(let j=0;j<5;j++)box(p,x+u*(ww*.5+.146),y+(j-2)*hh*.165,.177,.138,.016,.016,c.sage);
    }
   }
   box(p,x,y,.179,.030,hh-.034,.026,c.trim);
   box(p,x,y+.104,.181,ww-.035,.028,.024,c.trim);
   inkBox(p,x,y-hh*.5-.060,.171,ww+.183,.066,.165,c.trim);
  };
  if(name==="front"){
   window(-1.158,.923,.450,.703,false);
   window(-.567,.923,.450,.703,false);
   for(const u of [-1.489,-.234]){
    inkBox(p,u,.923,.135,.120,.757,.073,c.moss);
    for(let j=0;j<5;j++)box(p,u,.923+(j-2)*.119,.176,.085,.016,.018,c.sage);
   }
   // A cedar joint, a door light and a small brass nameplate.
   box(p,-.159,.783,.094,.037,1.44,.047,c.trim);
   inkBox(p,1.258,.976,.135,.136,.291,.096,c.walnut);
   luminous(box(p,1.258,.988,.193,.070,.183,.047,c.linen),0xf2c184);
   box(p,1.258,1.125,.181,.177,.068,.122,c.slate);
   inkBox(p,.573,1.436,.136,.304,.071,.038,c.walnut);
   box(p,.573,1.436,.161,.247,.027,.015,c.oak);
   inkBox(p,.57,.668,.102,.778,1.275,.092,c.walnut);
   inkBox(p,.57,.674,.157,.665,1.204,.039,c.moss);
   inkBox(p,.57,1.02,.185,.421,.305,.035,c.trim);
   luminous(box(p,.57,1.02,.207,.354,.241,.019,c.linen),0xeaba80);
   box(p,.57,1.02,.222,.026,.228,.015,c.moss);
   for(const u of [-1,1])box(p,.57+u*.117,.486,.182,.164,.484,.023,c.sage);
   luminous(sphere(p,.807,.612,.217,.032,c.linen),0xe5bd80);
   inkBox(p,-.788,.412,.185,.90,.182,.215,0x956f56);
   for(let j=0;j<5;j++){
    const b=sphere(p,-1.125+j*.166,.545+.038*(j%2),.225,.132,j%2?c.sage:0x6e8a63);b.scale.set(.80,.60,.73);
    const blo=sphere(p,-1.115+j*.157,.602+.035*(j%2),.271,.046,j%2?0xffc09f:c.berry);blo.scale.z=.7;
   }
  }else if(name==="back"){
   window(-.76,.89,.655,.673);window(.76,.89,.655,.673);
  }else{
   window(-.533,.919,.344,.717);window(.533,.919,.344,.717);
   if(name==="right"){
    const brace=box(p,.76,.498,.134,.046,.669,.048,c.moss);brace.rotation.z=-.23;
   }
  }
  return w;
 });
 const roof=group(g,0,deck,0);roof.name="keeper-gable-roof";roof.userData.batchBoundary=true;
 const x=1.948,rise=.89,eave=h-.016,depth=2.70;
 const profile=new T.Shape().moveTo(-half,eave-.039).lineTo(half,eave-.039).lineTo(0,eave+rise-.036).closePath();
 const gables=mesh(roof,new T.ExtrudeGeometry(profile,{depth:2.377,bevelEnabled:false}),c.cloud,0,0,-1.188);
 gables.name="keeper-closed-gable-ends";gables.userData.draftedEdge=true;
 for(const side of [-1,1]){
  const board=group(roof,side*x*.5,eave+rise*.5,0);board.rotation.z=-side*Math.atan2(rise,x);
  const slope=Math.hypot(x,rise);
  inkBox(board,0,0,0,slope,.097,depth,c.slate);
  for(let j=1;j<20;j++)box(board,0,.056,(j-10)*.131,slope,.016,.018,j%4===0?c.stone:c.ridge);
  for(const z of [-1.356,1.356])box(board,0,-.008,z,slope+.026,.154,.083,c.trim);
  inkBox(board,side*slope*.5,-.032,0,.098,.138,depth,c.ridge);
 }
 box(roof,0,eave+rise+.053,0,.148,.077,2.75,c.ridge);
 for(const z of [-1.202,1.202]){
  const u=Math.sign(z);
  inkBox(roof,0,eave+.324,z,.492,.388,.061,c.walnut);
  luminous(box(roof,0,eave+.324,z+u*.038,.405,.297,.031,c.linen),0xefc68e);
  box(roof,0,eave+.324,z+u*.061,.038,.291,.021,c.trim);
  box(roof,0,eave+.324,z+u*.061,.409,.035,.021,c.trim);
 }
 const chimney=group(roof,.91,eave+.42,-.62);
 inkBox(chimney,0,.342,0,.444,.90,.465,0x95675d);
 for(let j=0;j<5;j++){
  box(chimney,0,.25+j*.094,.237,.446,.019,.015,0xc49e86);
  box(chimney,(j%2?-.091:.092),.296+j*.091,.237,.017,.083,.015,0xc49e86);
 }
 inkBox(chimney,0,.797,0,.568,.098,.56,c.stone);
 inkBox(chimney,.011,.858,0,.284,.048,.282,c.ink);
 g.foldout={roof,walls};
 return g;
}
// SkyClub India: a small civilian flying club on the former Chess Cove.
const airPaint={bitumen:0x474d57,concrete:0xa5a19b,white:0xf4e8cb,yellow:0xd7ae63,metal:0x7b9095,
 slate:0x526470,ink:0x34434e,teal:0x49777e,amber:0xe5a370,glass:0x5c89a2};
function civilAircraft(parent){
 const c=airPaint,plane=group(parent,0,.123,.024);
 plane.name="skyclub-parked-plane";plane.userData.exhibitIndex=0;plane.userData.batchBoundary=true;
 const ivory=c.white,navy=0x426376,blue=0x588493,vermilion=0xcf8256,dark=0x41434b;
 // Oblong lofted fuselage, with a tapered tail and a round piston-engine cowling.
 const rings=[[-1.34,.054,.094,.505],[-1.15,.115,.120,.493],[-.85,.176,.168,.477],
  [-.46,.264,.205,.490],[-.107,.286,.233,.497],[.384,.279,.224,.501],
  [.795,.229,.197,.509],[1.029,.194,.176,.522],[1.115,.154,.147,.525]];
 function fuselage(loft,color){
  const verts=[],idx=[],N=24;
  for(const [z,w,h,y] of loft)for(let j=0;j<N;j++){
   const a=j/N*Math.PI*2;
   verts.push(Math.cos(a)*w,y+Math.sin(a)*h,z);
  }
  for(let i=0;i<loft.length-1;i++)for(let j=0;j<N;j++){
   const a=i*N+j,b=i*N+(j+1)%N;
   idx.push(a,b,a+N,b,b+N,a+N);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(verts,3));geometry.setIndex(idx);geometry.computeVertexNormals();
  return useSoft(mesh(plane,geometry,color,0,0,0),color);
 }
 fuselage(rings,ivory);
 fuselage([[.769,.232,.199,.510],[.803,.233,.198,.510],[1.031,.197,.178,.523],[1.116,.154,.148,.525]],navy);
 // Dark side belts follow the taper, not an independent cylinder.
 for(const side of [-1,1]){
  const pts=[[-1.09,.101,.524],[-.73,.181,.545],[-.37,.263,.548],[.068,.287,.557],[.56,.266,.549],[.819,.229,.548]];
  for(let j=1;j<pts.length;j++){
   const [a,ax,ay]=pts[j-1],[b,bx,by]=pts[j];
   bough(plane,[side*(ax+.008),ay,a],[side*(bx+.008),by,b],.019,blue);
  }
  const door=rounded(plane,side*.225,.637,-.018,.069,.244,.440,c.glass,.022);
  door.rotation.z=side*.409;
  box(plane,side*.257,.650,.199,.031,.214,.034,ivory).rotation.z=side*.409;
 }
 const canopy=sphere(plane,0,.688,.157,.278,0x779daf);canopy.scale.set(.889,.623,1.53);
 const screen=sphere(plane,0,.676,.397,.212,0x93b0b6);screen.scale.set(1.038,.658,.953);
 const dash=box(plane,0,.725,.425,.382,.036,.025,navy);dash.rotation.x=.19;
 function foil(points,y,thickness,color){
  const p=new T.Shape();points.forEach(([x,z],i)=>i?p.lineTo(x,-z):p.moveTo(x,-z));p.closePath();
  const g=new T.ExtrudeGeometry(p,{depth:thickness,bevelEnabled:false});
  g.rotateX(-Math.PI/2);const o=mesh(plane,g,color,0,y,0);o.userData.draftedEdge=true;return o;
 }
 // Low main wing so the canopy and silver spinner still read through the open door.
 foil([[-1.68,.184],[-1.60,-.311],[-.30,-.510],[.30,-.510],[1.60,-.311],
  [1.68,.184],[.44,.393],[-.44,.393]],.464,.075,ivory);
 for(const side of [-1,1]){
  foil([[side*1.453,.224],[side*1.677,.185],[side*1.600,-.309],[side*1.366,-.344]],.544,.013,vermilion);
  const a=box(plane,side*.876,.550,-.312,.899,.014,.059,blue);a.rotation.y=-side*.151;
 }
 foil([[-.66,-1.12],[-.59,-1.365],[0,-1.414],[.59,-1.365],[.66,-1.12],[.21,-.91],[-.21,-.91]],.539,.058,ivory);
 const fin=new T.Shape().moveTo(.833,.480).lineTo(1.416,.484).lineTo(1.367,.966)
  .quadraticCurveTo(1.330,1.021,1.252,1.009).lineTo(1.123,.887).lineTo(.990,.693).closePath();
 const rudder=mesh(plane,new T.ExtrudeGeometry(fin,{depth:.068,bevelEnabled:false}),blue,-.034,0,0);
 rudder.rotation.y=Math.PI/2;
 box(plane,0,.923,-1.315,.079,.109,.099,vermilion).rotation.x=-.099;
 for(const [x,z,r] of [[-.50,-.087,.140],[.50,-.087,.140],[0,.766,.111]]){
  bough(plane,[x*.55,.426,z-.071],[x,r-.067,z],.031,navy);
  const tire=cyl(plane,x,r-.070,z,r,r,.105,dark,12);tire.rotation.z=Math.PI/2;
  const hub=cyl(plane,x+Math.sign(x||1)*.058,r-.070,z,r*.49,r*.49,.016,c.concrete,10);hub.rotation.z=Math.PI/2;
  box(plane,x,-.049,z-.124,.152,.041,.072,c.yellow);
 }
 const prop=group(plane,0,.527,1.157);prop.rotation.z=.46;
 for(const side of [-1,1]){
  const blade=rounded(prop,side*.021,side*.185,0,.083,.323,.049,dark,.018);blade.rotation.z=side*.107;
  rounded(prop,side*.030,side*.321,.002,.083,.064,.052,ivory,.019);
 }
 const spinner=mesh(prop,new T.ConeGeometry(.094,.167,18),0xc5bfb2,0,0,.069);
 spinner.rotation.x=Math.PI/2;useSoft(spinner,0xc5bfb2);
 return plane;
}
function aviationHangar(town){
 const c=airPaint, g=group(town,-2.05,0,-1.91);
 g.name="skyclub-hangar";g.userData.facet="aviation-hangar";g.userData.batchBoundary=true;
 inkBox(g,0,-.058,0,4.28,.168,3.20,c.concrete);
 inkBox(g,0,.028,.013,4.06,.057,3.045,c.slate);
 for(let j=0;j<7;j++)box(g,0,.062,(j-3)*.424,3.97,.009,.015,c.ink);
 for(const x of [-1.38,1.38]){
  box(g,x,.067,.44,.031,.010,1.91,c.yellow);
  for(const z of [.97,-.61])box(g,x,.069,z,.223,.010,.030,c.yellow);
 }
 const hinge=group(g,0,.327,-1.43);hinge.name="skyclub-roof-hinge";hinge.userData.batchBoundary=true;
 const shell=group(hinge,0,-.327,1.43);
 // The lightweight trussed shell is open at the runway-facing end.
 const profile=(x)=>1.732+.704*Math.sqrt(Math.max(0,1-(x/2.04)**2));
 for(let j=0;j<18;j++){
  const a=-2.04+j*4.08/18,b=-2.04+(j+1)*4.08/18;
  const o=inkBox(shell,(a+b)/2,(profile(a)+profile(b))/2,0,Math.hypot(b-a,profile(b)-profile(a))+.018,.086,3.135,j%4===0?c.slate:c.metal);
  o.rotation.z=Math.atan2(profile(b)-profile(a),b-a);
 }
 for(const z of [-1.583,-.789,.031,.842,1.576]){
  for(let j=0;j<12;j++){
   const x=-2.044+j*4.088/12,v=-2.044+(j+1)*4.088/12;
   bough(shell,[x,profile(x)+.044,z],[v,profile(v)+.044,z],.032,c.ink);
  }
 }
 for(const x of [-2.013,2.013]){
  inkBox(shell,x,.872,-.020,.173,1.752,3.122,c.teal);
  box(shell,x,.437,-.013,.181,.073,3.135,c.ink);
  for(let j=1;j<9;j++)box(shell,x,.425+j*.137,.025,.187,.020,3.074,j%2?c.slate:c.metal);
  inkBox(shell,x,.872,1.568,.230,1.75,.211,c.slate);
 }
 inkBox(shell,0,.930,-1.518,3.98,1.855,.137,c.teal);
 for(const x of [-1.20,-.40,.40,1.20]){
  inkBox(shell,x,1.351,-1.429,.531,.468,.078,c.ink);
  luminous(box(shell,x,1.360,-1.378,.440,.326,.025,c.amber),c.amber);
  box(shell,x,1.359,-1.360,.023,.329,.031,c.ink);
 }
 inkBox(shell,0,1.966,1.557,4.145,.504,.240,c.teal);
 box(shell,0,1.748,1.715,4.147,.067,.075,c.ink);
 for(const x of [-1.59,-.85,.85,1.59])luminous(box(shell,x,1.715,1.680,.273,.074,.138,c.white),0xf4c590);
 const letters={
  S:["111","100","111","001","111"],K:["101","110","100","110","101"],
  Y:["101","101","010","010","010"],C:["111","100","100","100","111"],
  L:["100","100","100","100","111"],U:["101","101","101","101","111"],B:["110","101","110","101","110"]
 };
 const label=group(shell,0,2.008,1.693);
 for(const [i,ch] of [..."SKYCLUB"].entries())letters[ch].forEach((row,j)=>[...row].forEach((n,k)=>{
  if(n==="1")luminous(box(label,(i*4+k-13)*.065,(2-j)*.055,0,.055,.048,.023,c.white),0xbde5eb);
 }));
 const plane=civilAircraft(g);
 const anchor=group(plane,1.77,.270,.843);
 g.airRoom={hinge,plane,anchor};
 return g;
}
function skyClubRunway(island){
 const c=airPaint,g=group(island,0,0,0);g.name="skyclub-paved-platform";
 const runway=group(g,2.38,.715,0);runway.name="skyclub-runway";runway.userData.facet="aviation-runway";
 inkBox(runway,0,-.055,-.045,2.558,.204,7.465,c.concrete);
 inkBox(runway,0,.056,-.045,2.253,.066,7.379,c.bitumen);
 for(const x of [-1.055,1.055])box(runway,x,.093,-.045,.029,.009,7.13,c.white);
 for(let j=0;j<9;j++){
  const dash=box(runway,0,.094,(j-4)*.625,.076,.012,.341,c.white);dash.name="runway-center-dash";
 }
 for(const s of [-1,1]){
  box(runway,0,.095,s*3.435,2.082,.012,.032,c.white);
  for(let i=0;i<6;i++){
   const stripe=box(runway,(i-2.5)*.280,.095,s*3.115,.146,.012,.443,c.white);stripe.name="runway-threshold-stripe";
  }
  for(const x of [-1.195,1.195]){
   for(let j=0;j<4;j++){
    box(runway,x,.074,s*(.584+j*.911),.094,.117,.095,c.slate);
    luminous(box(runway,x,.137,s*(.584+j*.911),.062,.037,.061,c.white),s>0?0xf6d2a1:0xdbedce);
   }
  }
 }
 const apron=group(g,-1.975,.722,.415);apron.name="skyclub-apron";
 inkBox(apron,0,.002,0,4.13,.132,2.485,c.concrete);
 inkBox(apron,1.550,.028,.111,3.754,.089,1.190,c.concrete);
 for(const z of [-.525,.573])box(apron,1.83,.077,z,2.96,.011,.038,c.slate);
 for(let j=0;j<8;j++)box(apron,-.063+j*.450,.081,.106,.279,.011,.046,c.yellow);
 for(const x of [-1.401,1.315]){
  box(apron,x,.079,-.363,.054,.013,1.207,c.yellow);
  box(apron,x,.080,.227,.264,.014,.054,c.yellow);
 }
 // A clear narrow route for visitors between the dock and the apron.
 for(let j=0;j<8;j++){
  const z=1.666+j*.215,x=-.345+.094*j;
  inkBox(g,x,.791+j*.015,z,.625,.083,.209,j%2?0xa9a198:0xb3aaa0);
 }
 const mast=group(g,4.02,.780,-1.844);
 cyl(mast,0,.075,0,.170,.202,.178,c.concrete,9);
 cyl(mast,0,.653,0,.031,.034,1.240,c.ink,8);
 const sock=group(mast,0,1.199,0);sock.rotation.y=.72;sock.rotation.z=-.17;
 for(let j=0;j<6;j++){
  const o=cyl(sock,.077+j*.136,-.049*j,0,.150-.016*j,.134-.016*j,.139,j%2?c.white:0xdc895b,10);
  o.rotation.z=Math.PI/2;
 }
}
function skyClubFoldout(hangar){
 const {hinge,plane,anchor}=hangar.airRoom;
 const focus=group(hangar,0,.703,.219);
 const props=[{object:plane,anchor}];
 function prepare(){batchStatic(hinge);batchStatic(plane);batchStatic(hangar);}
 function furnish(){return props;}
 function setOpen(amount){
  const u=T.MathUtils.clamp(amount,0,1);
  hinge.rotation.x=-1.41*T.MathUtils.smoothstep(u,.07,.92);
 }
 return {prepare,furnish,setOpen,focus,hinge};
}

// MIT Food Court 1: the peach concrete bands fold out from the glass and roll
// over the low roof. The plaza and institute plaque stay down during cutaway.
const foodCourtPaint={cream:0xe1ac91,stone:0x979388,sand:0xb8ad9c,rail:0x575c5c,glass:0x263948,
 glassLight:0x456174,glassDark:0x172630,shadow:0x394145,planter:0xb3816a};
function foodCourtRib(width){
 // In side profile the front swells out like a C, then curls back into
 // the plinth. Separate pale reveals make the thick edges visible head-on.
 const p=new T.Shape();
 p.moveTo(-1.160,.315)
  .bezierCurveTo(-1.826,.346,-2.081,1.058,-2.062,1.666)
  .bezierCurveTo(-2.051,2.109,-1.858,2.577,-1.460,2.696)
  .quadraticCurveTo(-1.346,2.731,-1.174,2.739)
  .lineTo(1.215,2.705).lineTo(1.215,2.575).lineTo(-1.158,2.603)
  .quadraticCurveTo(-1.352,2.598,-1.444,2.558)
  .bezierCurveTo(-1.758,2.468,-1.904,2.066,-1.907,1.658)
  .bezierCurveTo(-1.928,1.106,-1.710,.490,-1.160,.441)
  .closePath();
 const g=new T.ExtrudeGeometry(p,{depth:width,bevelEnabled:true,bevelSize:.016,bevelThickness:.012,bevelSegments:2,curveSegments:12});
 g.rotateY(Math.PI/2);g.translate(-width*.5,0,0);return g;
}
function mitFoodCourt(town){
 const c=foodCourtPaint,site=group(town,0,0,-.59);site.name="bitepay-food-court-site";site.rotation.y=.12;
 const g=group(site);g.name="bitepay-food-court-1";g.userData.facet="mit-food-court-1";
 // Keep the closed model in the same positions. Independent backing, canopy
 // and two glazed wings form a service court once the building opens.
 const canopy=group(g,0,2.51,-1.28);canopy.name="bitepay-lifting-canopy";
 const overhead=group(canopy,0,-2.51,1.28);
 const paired=[-1,1].map(side=>{
  const hinge=group(g,side*2.856,0,1.188);
  hinge.name=side<0?"bitepay-glass-wing-left":"bitepay-glass-wing-right";
  return {side,hinge,skin:group(hinge,-side*2.856,0,-1.188)};
 });
 function wingAt(x){return paired[x<0?0:1].skin;}
 const backing=group(g);backing.name="bitepay-closed-backing";
 for(const part of [canopy,backing,...paired.map(p=>p.hinge)])part.userData.batchBoundary=true;
 const base=group(site);base.name="bitepay-entry-terrace";
 inkBox(base,0,.012,-.075,6.29,.196,2.949,c.stone);
 // Blue tiled base and low side terraces frame the broad central steps.
 const stairs=group(base);stairs.name="food-court-center-stairs";
 for(const dir of [-1,1]){
  inkBox(base,dir*2.04,.109,1.634,2.30,.181,1.421,0x727776);
  box(base,dir*2.04,.205,1.630,2.28,.026,1.40,0x7f8c98);
  inkBox(base,dir*2.025,.213,1.278,2.17,.275,.194,0x546d84);
  for(let j=0;j<12;j++)box(base,dir*(.990+j*.183),.223,1.379,.012,.255,.009,0x708599);
 }
 box(stairs,0,.234,1.506,1.57,.098,.939,c.sand);
 for(let j=0;j<7;j++){
  const y=.276-j*.049,z=1.964+j*.123;
  box(stairs,0,y-.060,z,1.57+j*.036,.110,.171,j%2?c.sand:c.stone);
  box(stairs,0,y-.004,z+.045,1.574+j*.036,.014,.095,c.sand);
 }
 box(stairs,0,-.042,2.912,1.985,.105,.446,c.sand);
 for(const dir of [-1,1]){
  for(const x of [1.03,2.94]){
   for(let j=0;j<4;j++)box(base,dir*(x+(2-x)*j/4),.357,1.426,.021,.318,.022,c.rail);
  }
  for(let j=0;j<3;j++)box(base,dir*2.02,.327+j*.075,1.426,2.02,.018,.018,c.rail);
  for(let j=0;j<3;j++)box(base,dir*(.80+j*.045),.374-j*.10,1.917+j*.249,.022,.247,.024,c.rail);
  const rail=box(base,dir*.844,.405,2.168,.022,.027,.584,c.rail);rail.rotation.x=.379;
  const lamp=group(base,dir*2.43,.20,2.194);lamp.name="food-court-forecourt-lamp";
  cyl(lamp,0,.54,0,.025,.039,1.08,c.rail,8);
  cyl(lamp,0,1.101,0,.198,.038,.123,c.shadow,12);
  luminous(cyl(lamp,0,1.170,0,.210,.199,.019,0xccc7b1,12),0xb5a67c);
  for(const [x,z] of [[1.56,2.37],[2.96,2.18]]){
   const pot=group(base,dir*x,.191,z);
   cyl(pot,0,.087,0,.101,.074,.174,c.planter,9);
   cyl(pot,0,.171,0,.106,.103,.022,0xaa7761,9);
   for(let j=0;j<5;j++){
    const f=j*Math.PI*.4,leaf=sphere(pot,Math.cos(f)*.061,.223+(j%2)*.031,Math.sin(f)*.062,.074,j%2?0x788455:0x697346);
    leaf.scale.set(.60,1.29,.67);
   }
  }
 }
 // Short stone screen wall with a clean, upright mount for the actual institute artwork.
 const sign=group(base,1.375,.430,2.210);
 sign.name="bitepay-mit-logo-sign";sign.userData.batchBoundary=true;
 sign.userData.logoSurface={width:.76,height:.52,z:.056};
 inkBox(sign,0,-.023,-.020,.869,.654,.123,c.stone);
 box(sign,0,0,.021,.812,.572,.055,c.cream);
 box(sign,0,-.314,.005,.925,.072,.142,0x918782);
 
 // Simple curtain walls, never a Japanese roof. Two sets of blue reflection
 // panels vary by course, like broad flat washes in the rest of the island.
 inkBox(backing,0,1.361,-.012,5.835,2.16,2.302,c.glassDark);
 inkBox(overhead,0,2.477,-.024,6.069,.179,2.722,c.shadow);
 inkBox(overhead,0,2.576,.017,6.252,.166,2.949,c.cream);
 const fascia=box(overhead,0,2.568,1.505,6.285,.199,.116,c.cream);
 fascia.name="food-court-continuous-fascia";
 box(overhead,0,2.459,1.498,6.259,.034,.10,0xb08068);
 const glassTones=[c.glass,0x374f64,0x2e4357,0x415c71,c.glassLight,0x3a5267];
 for(let j=0;j<12;j++){
  const x=(j-5.5)*.474;
  for(let k=0;k<5;k++){
   const y=.50+k*.381;
   box(wingAt(x),x,y,1.158,.447,.360,.035,glassTones[(j*5+k)%glassTones.length]);
  }
 }
 for(let j=0;j<13;j++){
  const x=(j-6)*.474;box(wingAt(x),x,1.346,1.185,.021,2.094,.027,c.glassDark);
 }
 for(const {side,skin} of paired)for(let j=0;j<6;j++){
  box(skin,side*1.43875,.296+j*.383,1.188,2.8775,.023,.035,c.glassDark);
 }
 for(const dir of [-1,1]){
  for(let j=0;j<6;j++){
   const z=(j-2.5)*.379;
   for(let k=0;k<5;k++){
    const y=.493+k*.387;
    box(g,dir*2.933,y,z,.044,.362,.350,glassTones[(j+k*2+Number(dir<0))%glassTones.length]);
   }
  }
  for(let j=0;j<7;j++)box(g,dir*2.963,1.335,(j-3)*.379,.039,2.088,.018,c.glassDark);
  for(let j=0;j<6;j++)box(g,dir*2.961,.299+j*.382,0,.041,.022,2.303,c.glassDark);
  box(g,dir*2.969,.318,-.017,.061,.100,2.336,c.stone);
 }
 for(const dir of [-1,1])for(let j=0;j<4;j++){
  const x=dir*[.855,1.632,2.415,3.061][j],w=[.415,.470,.455,.254][j];
  const rib=mesh(overhead,foodCourtRib(w),[0xe1ac91,0xdfa98d,0xe3af94,0xe1ac91][j],x,0,0);
  rib.name="food-court-concrete-rib";rib.userData.draftedEdge=true;
  const reveal=mesh(overhead,foodCourtRib(.036),0xbcc0bc,x-dir*(w*.5+.022),0,-.015);
  reveal.name="food-court-pale-reveal";
  box(g,x,.297,1.175,.056,.231,.057,0xa47d68);
 }
 // A double entry sits in a wider recessed bay, not behind a center rib.
 const entry=group(g,0,0,1.212);entry.name="food-court-entry-bay";entry.userData.batchBoundary=true;
 box(entry,0,1.377,.004,1.295,2.088,.092,0x172229);
 box(entry,0,1.704,.064,1.200,.068,.057,0x243238);
 for(const x of [-.333,.333]){
  box(entry,x,.744,.063,.527,.877,.050,0x899496);
  box(entry,x,.746,.094,.491,.836,.033,0x293d48);
  box(entry,x-Math.sign(x)*.123,.732,.121,.022,.128,.034,c.rail);
 }
 // Small dimensional wayfinding lettering, painted white like the photo.
 const letters={F:[7,4,6,4,4],O:[7,5,5,5,7],D:[6,5,5,5,6],
  C:[7,4,4,4,7],U:[5,5,5,5,7],R:[6,5,6,5,5],T:[7,2,2,2,2]};
 for(const [i,ch] of [..."FOOD COURT"].entries())(letters[ch]||[]).forEach((row,y)=>{
  for(let x=0;x<3;x++)if(row&(4>>x))box(entry,(i*4+x-19)*.019,1.473-y*.022,.069,.018,.020,.009,0xe0ded2);
 });
 const numeral=group(entry,0,1.255,.069);
 const badge=cyl(numeral,0,0,0,.060,.060,.010,0xb77852,12);badge.rotation.x=Math.PI/2;
 box(numeral,.004,0,.010,.014,.068,.008,0xe8e0cd);
 box(numeral,-.010,.021,.010,.020,.012,.008,0xe8e0cd);
 g.foodCourtPieces={canopy,paired,backing,entry};
 return g;
}
// A tray of props, service rails, and a tilting payment screen replace the generic case.
function bitePayServiceCourt(shell){
 const site=shell.parent,{canopy,paired,backing,entry}=shell.foodCourtPieces,c=foodCourtPaint;
 const focus=group(site,0,.88,.50);
 const navy=0x273d4c,slate=0x4e6372,wood=0xc5936d,white=0xf6e8d8,green=0x5ca69b,brass=0xe6b474;
 const slateTile=0x8eabae;
 let interior,props=[];
 const ease=(u,a,b)=>T.MathUtils.smoothstep(u,a,b);
 function prepare(){
  for(const part of [backing,entry,canopy,...paired.map(p=>p.hinge)])batchStatic(part);
  batchStatic(shell);
 }
 function furnish(){
  if(interior)return props;
  interior=group(site,0,0,0);interior.name="bitepay-service-court";interior.visible=false;
  interior.userData.batchBoundary=true;
  inkBox(interior,0,.201,-.049,5.72,.127,2.55,c.sand);
  box(interior,0,.271,-.05,5.65,.022,2.47,slateTile);
  for(let j=-5;j<=5;j++)box(interior,j*.492,.287,-.05,.017,.008,2.47,0x709096);
  for(let j=-2;j<=2;j++)box(interior,0,.286,j*.482-.05,5.62,.008,.012,0x72969a);
  inkBox(interior,0,.624,-1.218,5.55,.715,.121,c.stone);
  box(interior,0,.993,-1.21,5.60,.051,.176,c.cream);
  // Two color-coded dining counters with warm service lights and menu slats.
  for(const side of [-1,1]){
   const stall=group(interior,side*1.72,0,-.66);stall.name=side<0?"bitepay-service-order":"bitepay-service-pickup";
   const accent=side<0?0xad6d57:0x4b8179;
   inkBox(stall,0,.505,0,1.75,.42,.495,accent);
   rounded(stall,0,.754,.017,1.83,.104,.57,wood,.024);
   for(let j=-8;j<=8;j++)box(stall,j*.096,.506,.251,.017,.365,.015,side<0?0xbe8062:0x639c91);
   const menu=group(stall,0,1.117,-.195);
   inkBox(menu,0,0,0,1.58,.361,.095,navy);
   for(const x of [-.49,0,.49]){
    box(menu,x,.061,.052,.355,.056,.014,white);
    box(menu,x,-.032,.052,.264,.023,.014,accent);
    box(menu,x,-.082,.052,.202,.016,.014,brass);
   }
   for(const x of [-.66,.66]){
    cyl(stall,x,.915,-.186,.026,.026,.328,navy,8);
    luminous(box(stall,x,1.000,-.129,.174,.028,.108,brass),brass);
   }
   // Cups and warm trays signal actual food service, not a generic showroom.
   for(const [x,z,tone] of [[-.58,.011,white],[-.40,-.021,slate],[.40,.131,green]]){
    cyl(stall,x,.857,z,.065,.055,.101,tone,12);
    cyl(stall,x,.912,z,.068,.068,.014,white,12);
   }
   rounded(stall,.60,.821,.064,.31,.026,.26,navy,.012);
   cyl(stall,.62,.861,.043,.103,.072,.050,white,16);
   // Compact dining benches and a tray next to the central approach.
   const table=group(interior,side*1.85,.285,.69);table.name="bitepay-terrace-table";
   for(const x of [-.41,.41]){
    inkBox(table,x,.118,0,.078,.22,.462,navy);
    for(const z of [-.38,.38])inkBox(table,x,.078,z,.070,.16,.233,navy);
   }
   rounded(table,0,.278,0,1.07,.085,.51,wood,.027);
   for(const z of [-.38,.38])rounded(table,0,.173,z,1.07,.069,.21,wood,.026);
   const tray=rounded(table,-.14,.333,0,.365,.026,.258,side<0?0x547668:0x8e533f,.012);tray.rotation.y=side*.14;
   cyl(table,-.12,.369,0,.100,.076,.041,white,16);
   cyl(table,.24,.366,.069,.050,.043,.071,brass,12);
  }
  // Keep the QR exhibit centered and unobstructed in the walk-in camera.
  const obj=group(interior,0,.285,.425);obj.name="bitepay-payment-counter";
  obj.userData.exhibitIndex=0;obj.userData.batchBoundary=true;
  inkBox(obj,0,.149,0,1.11,.295,.64,navy);
  rounded(obj,0,.334,.016,1.24,.095,.75,wood,.025);
  box(obj,0,.177,.327,.84,.097,.020,0x335b69);
  for(const x of [-.37,.37])box(obj,x,.177,.342,.029,.100,.021,brass);
  rounded(obj,-.139,.433,.002,.34,.122,.32,slate,.032);
  const terminal=group(obj,-.139,.709,.025);terminal.rotation.x=-.28;terminal.rotation.y=.12;
  inkBox(terminal,0,0,0,.505,.567,.131,navy);
  rounded(terminal,0,.016,.071,.433,.458,.041,0x6ec3b3,.017);
  const display=box(terminal,0,.022,.095,.382,.395,.015,green);
  display.userData.batchBoundary=true;
  display.material=new T.MeshBasicMaterial({color:0x65bfae,toneMapped:false});
  // Readable graphic, not an encoded/live payment request.
  rounded(terminal,0,.056,.107,.248,.237,.016,white,.015);
  const dots=[[0,0],[0,1],[1,0],[1,1],[5,0],[6,0],[5,1],[6,1],[0,5],[1,5],[0,6],[1,6],[3,2],[5,3],[3,4],[6,4],[3,6],[5,6],[6,6]];
  for(const [x,y] of dots)box(terminal,(x-3)*.027,.055+(3-y)*.026,.120,.024,.024,.010,navy);
  box(terminal,0,-.119,.107,.150,.029,.016,white);
  const handset=group(obj,.431,.515,.155);handset.rotation.x=-.94;handset.rotation.z=.19;
  rounded(handset,0,0,0,.263,.389,.063,navy,.020);
  rounded(handset,0,0,.037,.220,.337,.023,0x436c88,.013);
  for(let j=0;j<3;j++)box(handset,0,.097-j*.061,.051,.132-j*.029,.022,.010,white);
  const anchor=group(obj,0,.875,.193),corners=[];
  for(const x of [-.64,.64])for(const y of [.405,1.013])for(const z of [-.17,.434])corners.push(new T.Vector3(x,y,z));
  batchStatic(obj);batchStatic(interior);
  props=[{object:obj,anchor,corners,setHighlighted(on){display.material.color.setHex(on?0xa6eadb:0x65bfae);}}];
  return props;
 }
 function setOpen(amount){
  const u=T.MathUtils.clamp(amount,0,1),lift=ease(u,.015,.81),swing=ease(u,.22,.93),door=ease(u,.08,.63);
  // The architectural ribs remain whole; the canopy glides up and onto the rear rail.
  canopy.position.y=2.51+.39*lift;
  canopy.position.z=-1.28-2.49*lift;
  canopy.rotation.x=-.30*lift;
  for(const {side,hinge} of paired){
   hinge.position.x=side*(2.856+.06*swing);
   hinge.rotation.y=-side*Math.PI*.505*swing;
  }
  entry.position.y=-1.73*door;
  entry.visible=door<1;
  backing.visible=u<.19;
  if(interior){
   interior.visible=u>.15;
   const reveal=ease(u,.18,.85);
   interior.position.y=-.19*(1-reveal);
   props[0].object.position.y=.285-.34*(1-ease(u,.49,.98));
  }
 }
 return {canopy,paired,backing,entry,focus,prepare,furnish,setOpen};
}


// A production backlot with a working soundstage footprint and an Art Deco street front.
const framePaint={plaster:0xe7c9a6,ivory:0xfce2bd,sand:0xc5a684,brick:0xb46a58,
 teal:0x39716c,roof:0x375a5c,black:0x26383c,gold:0xc79561,metal:0x788e8b,
 glass:0x486c78,glare:0x7399a5,red:0x87514e};
function frameWordmark(parent){
 const font={
  F:[[0,0,0,6],[0,6,3,6],[0,3,2.6,3]],
  R:[[0,0,0,6],[0,6,2.5,6],[2.5,6,3,5.45],[3,5.45,3,3.8],[3,3.8,2.5,3.2],[2.5,3.2,0,3.2],[1.4,3.2,3.3,0]],
  A:[[0,0,1.55,6],[1.55,6,3.1,0],[.66,2.25,2.44,2.25]],
  M:[[0,0,0,6],[0,6,1.6,3.1],[1.6,3.1,3.2,6],[3.2,6,3.2,0]],
  E:[[0,0,0,6],[0,6,3,6],[0,3,2.6,3],[0,0,3,0]]
 };
 for(const [i,ch] of [..."FRAME"].entries())for(const [x,y,a,b] of font[ch]){
  const x1=(x+i*5.25-12.1)*.115,x2=(a+i*5.25-12.1)*.115,y1=(y-3)*.083,y2=(b-3)*.083;
  const bar=box(parent,(x1+x2)/2,(y1+y2)/2,.005,Math.hypot(x2-x1,y2-y1)+.062,.064,.046,0xffdbaa);
  bar.rotation.z=Math.atan2(y2-y1,x2-x1);luminous(bar,0xffd8a0);
 }
}
function frameFilmReel(p,x,y,z){
 const c=framePaint,emblem=group(p,x,y,z);emblem.name="frame-film-reel";
 const coin=(x,y,z,r,h,color)=>{
  const o=cyl(emblem,x,y,z,r,r,h,color,24);o.rotation.x=Math.PI*.5;return o;
 };
 coin(0,0,0,.254,.082,c.black);
 coin(0,0,.049,.218,.035,c.gold);
 for(let k=0;k<5;k++){
  const a=k*Math.PI*2/5+.2;
  coin(.124*Math.sin(a),.124*Math.cos(a),.070,.044,.017,c.teal);
 }
 coin(0,0,.075,.034,.023,c.ivory);
}
function frameSoundstage(town){
 const c=framePaint,site=group(town,0,0,-.61);
 site.name="frame-production-backlot";site.rotation.y=.07;
 const g=group(site);g.name="frame-soundstage";g.userData.facet="frame-soundstage";
 const yard=group(site);yard.name="frame-studio-forecourt";
 // Brass lines in a compact terrazzo stair. This stays grounded when the shell opens.
 inkBox(yard,0,.002,1.56,5.78,.16,1.08,c.sand);
 inkBox(yard,0,.104,1.602,3.46,.12,.97,c.plaster);
 for(let gStep=0;gStep<4;gStep++){
  const y=.142-gStep*.067,z=2.04+gStep*.191,w=2.41+gStep*.136;
  box(yard,0,y-.049,z,w,.097,.267,c.sand);
  box(yard,0,y,z+.05,w,.024,.15,c.ivory);
  box(yard,0,y+.014,z+.082,w-.08,.011,.026,c.gold);
 }
 for(const x of [-2.77,2.77]){
  box(yard,x,.083,1.73,.28,.18,.97,c.teal);
  inkBox(yard,x,.236,1.835,.358,.137,.48,c.black);
  luminous(box(yard,x,.329,1.835,.296,.043,.416,0xffdb9f),0xe4ba85);
 }
 // A shallow industrial roof and broad glazed clerestory distinguish the soundstage
 // from the cinema-like marquee tucked onto its entry block.
 inkBox(g,0,.177,-.06,5.88,.35,3.02,c.sand);
 inkBox(g,0,1.27,-.175,5.59,2.29,2.74,c.brick);
 inkBox(g,0,2.409,-.179,5.794,.174,2.91,c.plaster);
 inkBox(g,0,2.535,-.177,5.736,.12,2.85,c.roof);
 for(const side of [-1,1]){
  box(g,side*2.850,2.60,-.174,.120,.151,2.960,c.teal);
  for(let j=0;j<5;j++){
   const z=(j-2)*.49-.18;
   inkBox(g,side*2.815,1.942,z,.084,.468,.401,c.black);
   box(g,side*2.868,1.942,z,.023,.395,.338,c.glass);
   box(g,side*2.889,2.065,z,.015,.045,.339,c.glare);
   box(g,side*2.888,1.941,z,.025,.401,.020,c.metal);
   for(const v of [.52,.91,1.28])box(g,side*2.808,v,z,.028,.024,.48,c.sand);
  }
  // A low-profile roof monitor wraps the barrel-like ventilation caps.
  inkBox(g,side*1.65,2.622,-.474,.783,.188,1.229,c.black);
  box(g,side*1.65,2.735,-.474,.876,.101,1.33,c.teal);
  for(const z of [-.88,-.61,-.34,-.07])box(g,side*1.65,2.788,z,.686,.016,.05,c.metal);
  // Recessed auxiliary doors beside the main entry.
  inkBox(g,side*2.11,.974,1.240,1.42,1.66,.343,c.teal);
  box(g,side*2.11,.907,1.420,.632,1.240,.081,c.black);
  box(g,side*2.11,.906,1.468,.507,1.112,.022,c.teal);
  box(g,side*2.11,1.167,1.485,.33,.287,.024,c.glass);
  box(g,side*1.932,.778,1.492,.038,.181,.041,c.gold);
  inkBox(g,side*2.15,1.875,1.341,1.53,.205,.475,c.plaster);
  frameFilmReel(g,side*2.14,2.217,1.332);
 }
 // The stacked center tower borrows from Bombay's Art Deco cinema fronts.
 inkBox(g,0,1.406,1.225,2.91,2.47,.538,c.plaster);
 inkBox(g,0,2.671,1.227,3.10,.185,.604,c.ivory);
 inkBox(g,0,2.829,1.199,2.25,.150,.532,c.teal);
 inkBox(g,0,2.957,1.198,1.695,.119,.495,c.plaster);
 inkBox(g,0,3.044,1.197,1.227,.075,.474,c.ivory);
 for(const x of [-.372,-.186,0,.186,.372]){
  const h=.105+(.372-Math.abs(x))*.35;
  box(g,x,3.076+h*.5,1.322,.09,h,.175,c.gold);
 }
 for(const side of [-1,1]){
  const pier=group(g,side*1.28,.167,1.539);
  inkBox(pier,0,1.111,0,.358,2.22,.228,c.sand);
  inkBox(pier,0,.104,0,.444,.207,.291,c.ivory);
  inkBox(pier,0,2.237,0,.469,.117,.290,c.ivory);
  for(const x of [-.100,0,.100])box(pier,x,1.242,.123,.046,1.694,.038,c.ivory);
 }
 const entrance=group(g,0,0,1.510);entrance.name="frame-soundstage-doors";
 inkBox(entrance,0,1.007,.023,2.15,1.653,.135,c.black);
 for(const side of [-1,1]){
  const x=side*.479;
  inkBox(entrance,x,.973,.099,.924,1.437,.105,c.red);
  box(entrance,x,1.216,.159,.651,.512,.024,c.glass);
  box(entrance,x,1.321,.174,.640,.035,.015,c.glare);
  for(const dx of [-.183,.183])box(entrance,x+dx,1.218,.174,.017,.506,.021,c.gold);
  box(entrance,x-side*.347,.858,.183,.044,.249,.051,c.gold);
  for(let j=0;j<3;j++)box(entrance,x,.405+j*.134,.163,.707,.029,.011,c.gold);
 }
 const marquee=group(g,0,2.168,1.644);marquee.name="frame-studio-marquee";
 inkBox(marquee,0,0,0,3.235,.741,.497,c.gold);
 inkBox(marquee,0,.005,.258,3.096,.650,.109,c.black);
 box(marquee,0,.008,.318,2.935,.531,.025,c.teal);
 frameWordmark(group(marquee,0,.010,.349));
 for(let j=0;j<13;j++)for(const y of [-.296,.306]){
  const bulb=sphere(marquee,(j-6)*.226,y,.324,.026,0xf5cc91);
  luminous(bulb,0xffdfac);
 }
 inkBox(marquee,0,-.315,.236,3.28,.166,.965,c.plaster);
 // The back is a working studio entrance: loading bay, high windows and a Stage 01 sign.
 const loading=group(g,0,0,-1.572);loading.rotation.y=Math.PI;loading.name="frame-loading-door";
 const cBay={red:0x9d574c,clay:0xbd8064,steel:0x638b89,cream:0xe6cbb1};
 inkBox(loading,0,1.127,.016,2.56,1.932,.186,c.plaster);
 inkBox(loading,0,1.113,.112,2.35,1.758,.104,c.black);
 for(let j=0;j<10;j++){
  const y=.356+j*.157;
  box(loading,0,y,.181,2.119,.141,.097,j%2?c.teal:0x518179);
  box(loading,0,y+.046,.233,2.118,.011,.015,cBay.steel);
 }
 for(const x of [-1.144,1.144])inkBox(loading,x,1.068,.236,.081,1.618,.086,c.black);
 inkBox(loading,0,.230,.224,2.31,.133,.174,c.sand);
 for(const sign of [-1,1]){
  const x=sign*1.977;
  inkBox(loading,x,1.612,.036,1.081,.774,.092,c.plaster);
  inkBox(loading,x,1.613,.094,.949,.653,.060,c.black);
  for(const dx of [-.213,.213])for(const y of [1.472,1.761]){
   box(loading,x+dx,y,.139,.384,.237,.048,c.glass);
   box(loading,x+dx,y+.079,.168,.381,.029,.013,c.glare);
  }
  box(loading,x,1.621,.170,.044,.618,.025,c.teal);
  box(loading,x,1.623,.170,.921,.022,.026,c.teal);
  inkBox(loading,x,.742,.039,.868,.636,.075,cBay.red);
  for(const y of [.567,.697,.827,.926])box(loading,x,y,.086,.702,.032,.014,cBay.clay);
  box(loading,x-sign*.21,.761,.098,.061,.176,.035,c.gold);
  const lamp=group(loading,sign*1.331,1.279,.233);
  inkBox(lamp,0,0,0,.146,.252,.128,c.black);
  luminous(box(lamp,0,.038,.075,.096,.110,.042,0xf5c186),0xffc28d);
  box(lamp,0,.148,.042,.183,.062,.232,c.teal);
  const pipe=group(loading,sign*2.687,.345,.033);
  cyl(pipe,0,.945,0,.032,.032,1.907,c.teal,9);
  for(const y of [.349,.935,1.553])cyl(pipe,0,y,0,.050,.049,.041,c.sand,10);
 }
 // The shallow canopy with inset lamps reads as a rear service entrance from water level.
 const canopy=group(loading,0,2.137,.292);
 inkBox(canopy,0,0,.170,3.271,.144,1.122,c.teal);
 inkBox(canopy,0,.006,.749,3.288,.203,.052,c.gold);
 for(const x of [-1.034,0,1.034]){
  luminous(box(canopy,x,-.080,.437,.223,.031,.154,0xe8cfa7),0xffd6a0);
 }
 for(const x of [-1.351,1.351])bough(canopy,[x,-.388,-.122],[x,-.045,.615],.031,c.black);
 const stage=group(loading,0,2.395,.080);stage.name="frame-stage-01-sign";
 inkBox(stage,0,0,0,2.461,.407,.183,c.gold);
 inkBox(stage,0,0,.097,2.334,.301,.047,c.black);
 const type={S:[7,4,7,1,7],T:[7,2,2,2,2],A:[2,5,7,5,5],G:[7,4,5,5,7],E:[7,4,6,4,7],"0":[7,5,5,5,7],"1":[2,6,2,2,7]};
 for(const [i,ch] of [..."STAGE 01"].entries())(type[ch]||[]).forEach((row,y)=>{
  for(let j=0;j<3;j++)if(row&(4>>j))luminous(box(stage,(i*4+j-15)*.058,(2-y)*.043,.126,.047,.037,.012,cBay.cream),0xf0d1a2);
 });
 const apron=group(site,0,0,-2.12);apron.name="frame-rear-loading-apron";
 inkBox(apron,0,-.181,-.030,5.69,.372,1.32,0x968878);
 box(apron,0,.020,-.047,5.64,.068,1.28,0xb8a598);
 for(const x of [-1.33,1.33])box(apron,x,.059,-.018,.061,.013,1.181,c.gold);
 for(let j=0;j<10;j++)box(apron,-1.147+j*.25,.059,-.633,.125,.015,.068,j%2?c.black:c.gold);
 for(const side of [-1,1]){
  for(const z of [-.588,.428]){
   cyl(apron,side*1.49,.162,z,.043,.055,.265,c.black,10);
   cyl(apron,side*1.49,.272,z,.045,.046,.047,c.gold,10);
  }
  for(let j=0;j<3;j++){
   const x=side*(1.87+j*.31),z=side*.15+(j%2)*.24;
   inkBox(apron,x,.226,z,.282,.328,.274,j%2?c.teal:c.roof);
   box(apron,x,.384,z,.283,.028,.276,cBay.steel);
   box(apron,x,.239,z-.145,.073,.038,.019,c.gold);
  }
 }
 return g;
}

// Deccan: a modern operations center with a blue data-wall facing the harbor.
function deccanHeadquarters(town){
 const g=group(town,0,0,-.55);g.name="deccan-headquarters";g.userData.facet="deccan-headquarters";
 const coal=0x38434c, slate=0x4a5660, paper=0xe5d5bc, stone=0xb6a999, trim=0x819597;
 const glass=0x365369, air=0x628395, blue=0x416c9e, indigo=0x344e72, cobalt=0x537eaf, mist=0xb7d5df;
 const deckY=.34;
 const panelPart=(name,x,z,axis,dir,start)=>{
  const hinge=group(g,x,deckY,z);hinge.name="deccan-wall-"+name;hinge.userData.batchBoundary=true;
  hinge.userData.fold={axis,dir,start};
  return {hinge,face:group(hinge,-x,-deckY,-z)};
 };
 const front=panelPart("front",0,1.36,"x",1,.13),back=panelPart("back",0,-1.45,"x",-1,.28);
 const left=panelPart("left",-2.80,0,"z",1,.21),right=panelPart("right",2.72,0,"z",-1,.24);
 const roof=group(g,0,deckY,0),cap=group(roof,0,-deckY,0);roof.name="deccan-roof";roof.userData.batchBoundary=true;
 g.foldout={roof,walls:[front.hinge,left.hinge,right.hinge,back.hinge]};
 const f=front.face;
 // Three visibly joined volumes: concrete plinth, long glass operations hall and taller east tower.
 inkBox(g,0,.133,0,5.734,.268,3.044,stone);
 inkBox(g,0,.290,-.017,5.638,.100,2.995,slate);
 inkBox(f,-.563,1.435,1.268,4.456,2.268,.151,coal);
 inkBox(f,1.819,1.913,1.193,1.759,3.199,.209,slate);
 inkBox(back.face,-.56,1.435,-1.414,4.45,2.268,.15,coal);
 inkBox(back.face,1.819,1.913,-1.513,1.759,3.199,.18,slate);
 inkBox(left.face,-2.767,1.435,-.072,.15,2.268,2.80,coal);
 inkBox(right.face,2.658,1.913,-.19,.17,3.199,2.77,slate);
 for(const [side,x] of [[left,-2.66],[right,2.56]])for(let j=0;j<4;j++){
  box(side.face,x,.922+j*.423,-.19,.035,.032,2.43,trim);
 }
 for(let j=0;j<9;j++)for(let row=0;row<3;row++){
  const x=-2.51+j*.594;
  box(back.face,x,.77+row*.59,x>.95?-1.607:-1.497,.49,.48,.028,row%2?air:glass);
 }
 inkBox(cap,-.639,2.618,-.070,4.649,.185,2.965,paper);
 inkBox(cap,1.831,3.550,-.220,1.882,.195,2.819,paper);
 inkBox(cap,1.835,3.691,-.238,1.482,.093,2.384,coal);
 for(const x of [1.394,2.214])box(cap,x,3.753,-.459,.075,.038,.851,trim);
 // Reflective glazing sits behind deep frames; alternating broad blue shades are fixed painterly washes.
 const tones=[glass,0x49667a,0x446074,air,0x4d7187,0x526e80];
 for(let j=0;j<7;j++){
  const x=-2.591+j*.563;
  for(let k=0;k<3;k++)box(f,x,.725+k*.594,1.333,.521,.537,.052,tones[(j*3+k)%tones.length]);
  box(f,x-.278,1.346,1.369,.031,1.78,.049,coal);
 }
 for(let k=0;k<4;k++)box(f,-.894,.435+k*.597,1.372,3.967,.041,.060,slate);
 for(const side of [-1,1]){
  const x=side*(side>0?2.715:2.811),face=side>0?right.face:left.face;
  for(let j=0;j<5;j++)for(let k=0;k<3;k++){
   box(face,x,.713+k*.624,(j-2)*.480-.041,.077,.558,.436,tones[(j*2+k+Number(side>0))%tones.length]);
  }
  for(let j=0;j<6;j++)box(face,x+side*.050,1.352,(j-2.5)*.485-.041,.058,1.90,.045,coal);
  for(const y of [.407,1.014,1.644,2.273])box(face,x+side*.053,y,-.041,.076,.044,2.437,slate);
 }
 // A dark volumetric sign band rests between projecting cream cornices.
 inkBox(f,-.723,2.251,1.386,4.153,.612,.183,coal);
 box(f,-.722,2.519,1.484,4.196,.043,.075,blue);
 box(f,-.794,1.958,1.486,3.987,.032,.074,trim);
 const word=group(f,-.713,2.252,1.493);word.name="deccan-wordmark";
 const polygon=(points)=>{
  const p=new T.Shape();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;
 };
 function glyph(letter){
  if(letter==="D"){
   const p=new T.Shape().moveTo(0,0).lineTo(.145,0).quadraticCurveTo(.328,0,.328,.180)
    .quadraticCurveTo(.328,.365,.145,.365).lineTo(0,.365).closePath();
   const h=new T.Path().moveTo(.069,.065).lineTo(.140,.065).quadraticCurveTo(.258,.065,.258,.180)
    .quadraticCurveTo(.258,.300,.140,.300).lineTo(.069,.300).closePath();
   p.holes.push(h);return p;
  }
  if(letter==="E")return polygon([[0,0],[.308,0],[.308,.065],[.069,.065],[.069,.158],[.265,.158],
   [.265,.220],[.069,.220],[.069,.300],[.308,.300],[.308,.365],[0,.365]]);
  if(letter==="C")return new T.Shape().moveTo(.313,.049)
   .quadraticCurveTo(.272,-.010,.186,-.010).quadraticCurveTo(0,-.010,0,.181)
   .quadraticCurveTo(0,.375,.186,.375).quadraticCurveTo(.276,.375,.313,.313).lineTo(.260,.268)
   .quadraticCurveTo(.227,.305,.184,.305).quadraticCurveTo(.071,.305,.071,.181)
   .quadraticCurveTo(.071,.060,.184,.060).quadraticCurveTo(.227,.060,.260,.098).closePath();
  if(letter==="A"){
   const p=polygon([[0,0],[.071,0],[.108,.092],[.231,.092],[.268,0],[.340,0],[.199,.365],[.140,.365]]);
   const h=new T.Path().moveTo(.129,.151).lineTo(.211,.151).lineTo(.171,.270).closePath();p.holes.push(h);
   return p;
  }
  return polygon([[0,0],[.069,0],[.069,.250],[.263,0],[.329,0],[.329,.365],[.260,.365],
   [.260,.116],[.067,.365],[0,.365]]);
 }
 for(const [j,ch] of [..."DECCAN"].entries()){
  const geo=new T.ShapeGeometry(glyph(ch),12);
  luminous(mesh(word,geo,paper,(j-2.5)*.408-.165,-.182,0),0xf5e7d1);
 }
 // Large physical data-wall: an architectural motif inspired by activity and audit dashboards.
 const panel=group(f,1.881,1.962,1.161);panel.name="deccan-dashboard-wall";
 inkBox(panel,0,0,0,1.535,2.654,.122,coal);
 inkBox(panel,0,0,.071,1.331,2.439,.079,indigo);
 box(panel,0,.927,.117,1.204,.391,.017,blue);
 for(const [j,w] of [.573,.315,.413].entries())box(panel,-.556+w*.5,1.012-j*.082,.132,w,.024,.015,mist);
 for(const x of [.312,.436,.56])luminous(box(panel,x,.962,.138,.047,.049,.020,cobalt),0x8db6d5);
 box(panel,0,.158,.122,1.208,1.029,.018,0x415d80);
 for(let j=0;j<5;j++)box(panel,0,-.228+j*.162,.142,1.135,.010,.013,0x6582a1);
 for(const [j,h] of [.245,.386,.309,.532,.448,.627,.730].entries()){
  const o=box(panel,-.463+j*.155,-.220+h*.5,.163,.095,h,.041,j>4?0x80adcc:cobalt);
  if(j===6)luminous(o,0x95c3df);
 }
 for(const [j,[a,b]] of [[[-.48,.082],[-.332,.165]],[[-.332,.165],[-.173,.139]],[[-.173,.139],[-.011,.327]],
  [[-.011,.327],[.142,.262]],[[.142,.262],[.306,.458]],[[.306,.458],[.482,.493]]].entries()){
  bough(panel,[a[0],a[1],.193],[b[0],b[1],.193],.014,j>3?0xc4e2ed:mist);
 }
 for(let j=0;j<3;j++){
  const y=-.500-j*.208;
  box(panel,-.005,y,.137,1.086,.148,.026,blue);
  luminous(box(panel,-.454,y,.155,.060,.056,.013,j===1?0xe3ba8b:mist),j===1?0xe3ba8b:mist);
  box(panel,-.290,y,.154,.172,.023,.010,mist);
  box(panel,.271,y,.153,.361,.022,.015,cobalt);
 }
 // Concrete portals and recessed entrance; low warm pins avoid competing with the blue wall.
 for(const x of [-2.72,-.039,.889,2.764])inkBox(f,x,1.254,1.412,.111,1.934,.177,paper);
 inkBox(f,-.241,1.232,1.417,1.83,.141,.799,paper);
 box(f,-.241,1.142,1.767,1.663,.032,.055,coal);
 for(const x of [-.849,-.244,.363])luminous(box(f,x,1.134,1.691,.187,.029,.073,paper),0xf0c99a);
 for(const x of [-.541,.034]){
  inkBox(f,x,.773,1.411,.497,.835,.137,coal);
  box(f,x,.789,1.500,.408,.748,.054,glass);
  box(f,x,.811,1.536,.336,.598,.032,air);
  box(f,x+(x<0?.117:-.117),.726,1.565,.028,.188,.045,paper);
 }
 for(let j=0;j<3;j++){
  const z=1.524+j*.149,y=.251-j*.070;
  inkBox(g,-.249,y-.066,z,2.073+j*.132,.131,.218,stone);
  box(g,-.249,y+.012,z+.055,2.065+j*.132,.022,.106,paper);
 }
 for(const [x,z,w] of [[-1.973,1.626,1.044],[1.938,1.441,1.066]]){
  inkBox(g,x,.358,z,w,.255,.397,coal);
  box(g,x,.495,z,w-.064,.030,.324,0x8c7564);
  for(let j=0;j<5;j++){
   const s=sphere(g,x+(j-2)*(w-.083)/5,.555+Math.sin(j*2)*.027,z+Math.sin(j*7)*.068,.104,j%2?0x77907d:0x597c6d);
   s.scale.set(.95,1.35,.77);
  }
 }
 return g;
}


// House of Oviya: original modeled architecture interpreting the layered lotus mark.
// The exterior is shaped geometry and painted vertex colors, not a logo texture.
function oviyaLotusPavilion(town){
 const g=group(town,0,0,-.55);g.name="oviya-lotus-pavilion";g.userData.facet="oviya-lotus-pavilion";
 const ivory=0xf4e5cb,stone=0xd9c3b0,gold=0xb88574;
 const plinth=group(g);plinth.name="oviya-lotus-plinth";
 const foot=cyl(plinth,0,.080,0,1,1,.163,stone,48);foot.scale.set(3.92,1,3.02);
 const upper=cyl(plinth,0,.183,0,1,1,.095,ivory,48);upper.scale.set(3.82,1,2.91);
 const lowerLine=cyl(plinth,0,.141,0,1,1,.032,gold,48);lowerLine.scale.set(3.88,1,2.97);
 const lip=cyl(plinth,0,.216,0,1,1,.027,0xe8c8b9,48);lip.scale.set(3.74,1,2.81);
 const outerLeft=group(g,-.688,.527,.312),outerRight=group(g,.688,.527,.312);
 const crown=group(g,0,.320,.121);
 for(const [p,name] of [[outerLeft,"oviya-petals-left"],[outerRight,"oviya-petals-right"],
  [crown,"oviya-petals-crown"]]){
  p.name=name;p.userData.batchBoundary=true;
 }
 
 const satin=celPaint(new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,flatShading:false}));
 // Hand-drawn profiles in proportional sketch coordinates, independent of the uploaded asset.
 const sym=(seq,side=1)=>{
  const shape=new T.Shape();
  for(const [code,...v] of seq){
   const a=[];for(let i=0;i<v.length;i+=2)a.push(side*(v[i]-350)*.01225,(565-v[i+1])*.01055+.375);
   if(code==="m")shape.moveTo(...a);else if(code==="l")shape.lineTo(...a);
   else if(code==="c")shape.bezierCurveTo(...a);else shape.quadraticCurveTo(...a);
  }
  shape.closePath();return shape;
 };
 const crownForm=[["m",350,4],["c",421,70,466,164,450,252],["c",444,328,405,381,352,390],
  ["c",302,383,250,325,250,236],["c",241,147,282,75,350,4]];
 const inlayForm=[["m",350,120],["c",378,170,435,227,431,297],["c",429,345,396,383,350,389],
  ["c",306,384,273,345,270,297],["c",265,226,324,169,350,120]];
 const heartForm=[["m",350,143],["c",379,189,421,237,419,296],["c",416,342,394,376,350,384],
  ["c",312,377,282,342,282,295],["c",281,236,321,186,350,143]];
 const highForm=[["m",184,40],["c",221,55,246,72,269,94],["c",257,115,247,147,241,178],
  ["c",217,154,193,140,169,129],["c",170,99,175,70,184,40]];
 const sideForm=[["m",56,135],["c",133,120,200,150,241,194],["c",231,284,269,352,312,380],
  ["c",249,362,177,318,147,235],["c",161,295,194,348,251,373],["c",184,350,129,311,103,258],["c",80,211,77,166,56,135]];
 const wideForm=[["m",7,299],["c",44,281,75,276,103,275],["c",137,334,191,377,286,395],
  ["c",207,414,156,416,101,396],["c",59,382,31,348,7,299]];
 const lowForm=[["m",64,493],["c",75,459,97,430,129,415],["c",194,424,250,419,280,409],
  ["c",264,431,252,456,256,478],["c",185,521,122,485,64,493]];
 const locketForm=[["m",350,397],["c",395,405,433,429,432,466],["c",427,502,388,524,350,560],
  ["c",312,523,277,500,270,468],["c",268,433,306,404,350,397]];
 const pale=new T.Color(0xf5aabd),rose=new T.Color(0xe6819e),wine=new T.Color(0xad405c),divider=new T.Color(ivory),dividerShade=new T.Color(stone);
 function petal(p,shape,{z=0,thick=.188,dip=.28,roll=.022,paleShift=.0,cream=false,name="oviya-petal",origin=0,sy=1}={}){
  const geo=new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:true,bevelSize:cream?.013:.033,
   bevelThickness:cream?.010:.030,bevelSegments:2,curveSegments:14});
  const pos=geo.attributes.position,colors=new Float32Array(pos.count*3);geo.computeBoundingBox();
  const span=Math.max(geo.boundingBox.max.y-geo.boundingBox.min.y,.01),base=geo.boundingBox.min.y;
  const col=new T.Color();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i), yy=pos.getY(i), d=pos.getZ(i), t=Math.max(0,Math.min(1,(yy-base)/span));
   // Convex ceramic tile section, shallow but truly three-dimensional front to back.
   const bulge=dip*(1-Math.pow(2*t-1,2))-.021*x*x+roll*x;
   pos.setXYZ(i,x-p.position.x,origin+(yy-origin)*sy-p.position.y,z+d+bulge-p.position.z);
   if(cream)col.copy(divider).lerp(dividerShade,.11+.06*Math.sin(t*Math.PI));
   else{
    col.copy(wine).lerp(rose,Math.min(1,t*1.49)).lerp(pale,Math.max(0,(t-.36)/.64));
    col.lerp(pale,Math.max(0,paleShift));
    if(d<0)col.lerp(wine,.11);
   }
   colors.set([col.r,col.g,col.b],i*3);
  }
  pos.needsUpdate=true;
  geo.setAttribute("color",new T.BufferAttribute(colors,3));geo.computeVertexNormals();geo.computeBoundingSphere();
  const m=new T.Mesh(geo,satin);m.name=name;p.add(m);return m;
 }
 // The two fans have different depth layers: their negative contours are transparent ivory channels.
 for(const [s,p] of [[1,outerLeft],[-1,outerRight]]){
  petal(p,sym(highForm,s),{z:-.390,thick:.268,dip:.221,roll:s*.026,paleShift:.06,name:"oviya-high-sepal"});
  petal(p,sym(sideForm,s),{z:.166,thick:.265,dip:.289,roll:s*.025,paleShift:.025,name:"oviya-sweeping-petal"});
  petal(p,sym(wideForm,s),{z:.312,thick:.283,dip:.342,roll:s*.030,name:"oviya-wide-wing"});
  petal(p,sym(lowForm,s),{z:.456,thick:.269,dip:.258,roll:s*.020,name:"oviya-lower-fan"});
 }
 petal(crown,sym(crownForm),{z:.007,thick:.344,dip:.273,paleShift:.04,name:"oviya-heart-crown"});
 petal(crown,sym(inlayForm),{z:.373,thick:.141,dip:.255,cream:true,name:"oviya-ivory-heart-inlay"});
 petal(crown,sym(heartForm),{z:.529,thick:.065,dip:.255,name:"oviya-pink-heart"});
 petal(crown,sym(locketForm),{z:.633,thick:.287,dip:.223,paleShift:.02,name:"oviya-lower-teardrop"});
 // Solid pink forms continue around the wrapped shoulders and back.
 g.oviyaBloom=oviyaSideAndRearPetals(g);
 g.lotus={outerLeft,outerRight,crown,plinth};
 return g;
}

function oviyaSideAndRearPetals(g){
 const blush=new T.Color(0xf2a0b1),rose=new T.Color(0xdf7693),bottom=new T.Color(0xb1496a);
 const cream=new T.Color(0xf7dfc9),milkPink=new T.Color(0xf7becc),dark=new T.Color(0xb45170);
 const ceramic=celPaint(new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,flatShading:false}));
 const petals=[];
 // r, rise, reach, half-width, transverse cup, foot height, start spread and ring twist.
 // Tall inner petals lean in and overlap, forming a real closed central bud.
 // The logo-facing petals remain unchanged. These cupped petals wrap only
 // the shoulders and back, deepening the silhouette without flattening the mark.
 const rings=[
  {n:7,r:.75,h:2.03,z:2.83,w:1.08,cup:.27,y:.29,spread:.19,lead:0,lo:1.04,hi:5.243},
  {n:6,r:.48,h:3.49,z:1.80,w:1.08,cup:.32,y:.35,spread:.27,lead:0,lo:1.24,hi:5.043},
  {n:5,r:.21,h:5.02,z:-.10,w:.834,cup:.28,y:.38,spread:.16,lead:1.36,lo:1.01,hi:5.273}
 ];
 function carve(pivot,c,ring,i,angle){
  const f=Math.sin(i*5.13+ring*1.77),q=Math.sin(i*2.67+ring*2.12);
  const h=c.h+f*(ring===2?.109:.176), reach=c.z+(ring===2?0:q*.121);
  const width=c.w*(1+q*.061);
  const upper=ring===2?c.lead:reach*.696;
  const arc=new T.CubicBezierCurve3(new T.Vector3(0,0,0),new T.Vector3(0,h*.247,c.spread),
   new T.Vector3(0,h*.752,upper),new T.Vector3(0,h,reach));
  const M=30,N=14,stride=N+1,layer=(M+1)*stride,vert=[],vertexColors=[],index=[];
  const P=new T.Vector3(),tangent=new T.Vector3(),col=new T.Color();
  for(let side=0;side<2;side++){
   for(let j=0;j<=M;j++){
    const t=j/M, sin=Math.sin(Math.PI*t), mid=Math.pow(Math.max(0,sin),.841);
    const span=.014+width*mid*(.668+.454*t);
    arc.getPoint(t,P);arc.getTangent(t,tangent);
    for(let k=0;k<=N;k++){
     const u=2*k/N-1, edge=u*u, bend=mid*edge;
     const cupY=bend*c.cup*(ring===2?.55:1.05),cupZ=bend*c.cup*.71;
     const ripple=Math.sin(Math.PI*t*1.91+q)*mid;
     const curl=.069*f*u*ripple+q*.053*mid;
     // A rounded solid shell: two fully curved faces plus a closed softly rolled rim.
     const depth=(side===0?1:-1)*(.018+.070*Math.pow(Math.max(0,1-edge),.63)*mid);
     vert.push(P.x+span*u+.105*f*mid,P.y+cupY+curl-tangent.z*depth,
      P.z-cupZ+.055*q*u*mid+tangent.y*depth);
     col.copy(bottom).lerp(rose,Math.min(1,.23+1.17*t)).lerp(ring===2?milkPink:blush,
      T.MathUtils.smoothstep(t,.38,1)*.89);
     if(side===1)col.lerp(dark,.14+.06*mid);
     else col.lerp(milkPink,.079*(1-edge)*mid);
     const lip=T.MathUtils.smoothstep(Math.abs(u),.77,1)*mid*.69;
     col.lerp(cream,lip+(1-lip)*T.MathUtils.smoothstep(t,.94,1)*.34);
     vertexColors.push(col.r,col.g,col.b);
    }
   }
  }
  for(let j=0;j<M;j++)for(let k=0;k<N;k++){
   const a=j*stride+k,b=a+1,d=a+stride,e=d+1;
   index.push(a,b,d,b,e,d,a+layer,d+layer,b+layer,b+layer,d+layer,e+layer);
  }
  const join=(a,b)=>{index.push(a,a+layer,b,b,a+layer,b+layer);};
  for(let j=0;j<M;j++){
   join((j+1)*stride,j*stride);
   join(j*stride+N,(j+1)*stride+N);
  }
  for(let k=0;k<N;k++){
   join(k,k+1);
   join(M*stride+k+1,M*stride+k);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(vert,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(vertexColors,3));
  geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere();
  const petal=new T.Mesh(geo,ceramic);
  petal.name=["oviya-outer-petal","oviya-middle-petal","oviya-bud-petal"][ring];
  pivot.add(petal);
  // Closed transforms stay zero; tipping the local X pivot swings the tip radially outward.
  pivot.name=`oviya-petal-pivot-${ring}-${i}`;
  pivot.userData.ring=ring;pivot.userData.angle=angle;pivot.userData.batchBoundary=true;
 }
 for(const [ring,c] of rings.entries()){
  for(let i=0;i<c.n;i++){
   const angle=T.MathUtils.lerp(c.lo,c.hi,i/(c.n-1));
   const heading=group(g,0,0,-.40);heading.name=`oviya-petal-heading-${ring}-${i}`;heading.rotation.y=angle;
   const pivot=group(heading,0,c.y,c.r);
   carve(pivot,c,ring,i,angle);
   petals.push({pivot,ring,angle});
  }
 }
 return petals;
}

function oviyaGardens(p){
 const court=group(p);court.name="oviya-gardens";
 // Cream landing stones join the existing jetty to the pink pavilion.
 for(let j=0;j<7;j++){
  const z=1.60+j*.221,y=.772+j*.049;
  inkBox(court,0,y-.085,z,1.626+j*.022,.172,.250,j%2?0xdbb4a4:0xe3c1ab);
  box(court,0,y+.016,z+.018,1.55+j*.025,.029,.205,0xe9caba);
 }
 for(const side of [-1,1]){
  for(const [x,z,h] of [[3.82,-1.82,1.13],[3.57,1.13,.83],[2.95,-2.65,.84]]){
   cherry(court,side*x,.73,z,h,2*x+14*side);
  }
  for(const [x,z,r] of [[2.14,2.10,.40],[2.98,1.59,.31],[3.28,-.1,.49],[4.11,-.16,.26]]){
   const hedge=sphere(court,side*x,.739+r*.48,z,r,0x72866c);hedge.scale.set(1.06,.77,.76);
   for(let j=0;j<3;j++)sphere(court,side*x+(j-1)*r*.51,.782+r,r*.31+z,.048+r*.078,j>0?0xd48b94:0xeea8aa);
  }
  for(const x of [1.39,2.71]){
   const lantern=group(court,side*x,.739,2.295-Math.abs(x-1.39)*.19);
   cyl(lantern,0,.062,0,.194,.231,.124,0xa27466,18);
   cyl(lantern,0,.168,0,.158,.180,.124,0xc89570,18);
   luminous(cyl(lantern,0,.225,0,.106,.122,.040,0xf2c590,18),0xf3c68f);
  }
 }
}
function oviyaCollectionDisplays(p){
 const layouts=[
  ["pooja-chowki",-1.20,-.59,.55],["shubh-labh",0,-.73,.42],["tealight",1.20,-.59,.55],
  ["toran",-.91,.63,.30],["wooden-serveware",.91,.63,.43]
 ];
 const brass=0xdaac68,marigold=0xf3ac4c,rose=0xbc5d70,leaf=0x718c60,walnut=0x946345;
 return layouts.map(([slug,x,z,rise],i)=>{
  const o=group(p,x,.34,z);o.name="oviya-"+slug+"-display";
  o.userData.exhibitIndex=i;o.userData.batchBoundary=true;
  rounded(o,0,rise*.5,0,.75,rise,.64,0xbd9985,.04);
  const plinth=rounded(o,0,.087+rise,0,.86,.17,.74,i%2?0xd9af9d:0xe6c6af,.045);
  const glaze=plinth.material.color.clone();
  const litGlaze=glaze.clone().lerp(new T.Color(0xffecd2),.62);
  plinth.material=celPaint(plinth.material.clone());
  plinth.userData.batchBoundary=true;
  const model=group(o,0,.18+rise,0);
  let y=.46,zPick=.02;
  switch(slug){
   case "pooja-chowki":{
    for(const x of [-.252,.252])for(const z of [-.204,.204])cyl(model,x,.064,z,.052,.066,.128,walnut,12);
    rounded(model,0,.143,0,.715,.14,.56,0xbd593f,.042);
    rounded(model,0,.217,0,.639,.035,.49,brass,.025);
    box(model,0,.239,0,.54,.015,.39,0xbf6655);
    cyl(model,0,.26,0,.077,.077,.026,0xf3d29a,18);
    for(let j=0;j<8;j++){
     const theta=j*Math.PI/4;
     const petal=sphere(model,Math.sin(theta)*.125,.266,Math.cos(theta)*.125,.064,0xefc587);
     petal.scale.set(.62,.17,1.15);petal.rotation.y=theta;
    }
    y=.45;break;
   }
   case "shubh-labh":{
    // Two separate matching beaded hangings.
    for(const x of [-.28,.28])cyl(model,x,.355,-.145,.027,.044,.71,walnut,12);
    bough(model,[-.295,.695,-.145],[.295,.695,-.145],.029,walnut);
    for(const side of [-1,1]){
     const x=side*.156;
     bough(model,[x,.675,-.132],[x,.515,-.112],.009,brass);
     for(let j=0;j<8;j++){
      const theta=j*Math.PI*.25;
      const petal=sphere(model,x+Math.cos(theta)*.081,.420+Math.sin(theta)*.081,-.097,.059,rose);
      petal.scale.set(1,.86,.53);
     }
     const medallion=sphere(model,x,.42,-.058,.082,brass);medallion.scale.set(1,1,.43);
     const stone=sphere(model,x,.42,-.019,.043,side<0?0xf5c48d:0x94a480);stone.scale.z=.36;
     for(let j=0;j<3;j++)sphere(model,x+(j-1)*.033,.302+.018*Math.abs(j-1),-.074,.022,0xf5dbaa);
    }
    y=.60;zPick=-.11;break;
   }
   case "tealight":{
    cyl(model,0,.038,0,.369,.322,.076,walnut,26);
    cyl(model,0,.084,0,.355,.363,.025,brass,26);
    for(let j=0;j<8;j++){
     const theta=j*Math.PI*.25;
     const petal=sphere(model,Math.cos(theta)*.275,.11,Math.sin(theta)*.275,.105,rose);
     petal.scale.set(1.28,.29,.48);petal.rotation.y=-theta;
    }
    for(const [x,z,r] of [[0,.08,.102],[-.14,-.099,.07],[.14,-.099,.07]]){
     cyl(model,x,.135,z,r,r,.079,brass,18);
     cyl(model,x,.181,z,r*.82,r*.88,.021,0xffe0ab,18);
     const flame=sphere(model,x,.229,z,.029,0xffc06b);flame.scale.set(.67,1.58,.67);luminous(flame,0xffcc81);
    }
    y=.42;zPick=.077;break;
   }
   case "toran":{
    for(const x of [-.37,.37])cyl(model,x,.297,-.135,.024,.039,.59,walnut,12);
    bough(model,[-.37,.58,-.135],[.37,.58,-.135],.025,walnut);
    let prev;
    for(let j=0;j<9;j++){
     const x=(j-4)*.089,y=.565-.14*(1-(x/.37)**2);
     const next=[x,y,-.09];
     if(prev)bough(model,prev,next,.019,brass);
     prev=next;
     const puff=sphere(model,...next,.058,j%2?marigold:0xf6cb68);puff.scale.set(1,.88,.91);
     const mango=sphere(model,x,y-.079,-.07,.046,leaf);
     mango.scale.set(.66,1.28,.48);mango.rotation.z=x*.9;
     sphere(model,x,y-.14,-.062,.024,brass);
    }
    y=.635;zPick=-.09;break;
   }
   default:{
    // Carved wooden tray with a raised rim, two handles and inset dishes.
    rounded(model,0,.066,0,.71,.13,.50,walnut,.074);
    rounded(model,0,.13,0,.64,.028,.419,0xbf8b56,.025);
    for(const side of [-1,1]){
     rounded(model,0,.156,side*.219,.62,.064,.042,0xa06b45,.02);
     rounded(model,side*.334,.157,0,.054,.061,.42,0xa06b45,.022);
     const handle=mesh(model,new T.TorusGeometry(.083,.015,7,18),brass,side*.366,.176,0);
     handle.rotation.y=Math.PI/2;
    }
    for(const [x,z,r] of [[-.145,.032,.13],[.115,-.05,.109]]){
     cyl(model,x,.171,z,r,r*.81,.073,0xc29869,23);
     cyl(model,x,.211,z,r*.91,r,.016,0xd9af75,23);
     cyl(model,x,.22,z,r*.68,r*.77,.011,0xb88450,23);
    }
    y=.405;zPick=.03;
   }
  }
  const anchor=group(o,0,y+rise,zPick);
  // Cache the craft's silhouette bounds once, excluding its plinth.
  const bounds=new T.Box3(),scratch=new T.Vector3();
  o.updateWorldMatrix(true,true);
  const worldToDisplay=new T.Matrix4().copy(o.matrixWorld).invert();
  const relative=new T.Matrix4();
  model.traverse(part=>{
   if(!part.isMesh)return;
   if(!part.geometry.boundingBox)part.geometry.computeBoundingBox();
   const {min,max}=part.geometry.boundingBox;
   relative.multiplyMatrices(worldToDisplay,part.matrixWorld);
   for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
    bounds.expandByPoint(scratch.set(x,y,z).applyMatrix4(relative));
   }
  });
  const corners=[];
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
   corners.push(new T.Vector3(x,y,z));
  }
  batchStatic(o);
  return {object:o,anchor,corners,setHighlighted:on=>plinth.material.color.copy(on?litGlaze:glaze)};
 });
}

function oviyaLotusFoldout(shell){
 const bloom=shell.oviyaBloom;
 const {outerLeft,outerRight,crown}=shell.lotus;
 const petals=[outerLeft,outerRight,crown,...bloom.map(({pivot})=>pivot)];
 for(const o of petals)o.userData.batchBoundary=true;
 const focus=group(shell,0,1.21,.197);
 let room, props=[];
 function prepare(){
  for(const o of petals)batchStatic(o);
  batchStatic(shell);
 }
 function furnish(){
  if(room)return props;
  room=group(shell,0,0,.12);room.visible=false;
  room.name="oviya-open-atelier";room.userData.batchBoundary=true;
  inkBox(room,0,.130,.04,4.16,.28,2.68,0xa87378);
  rounded(room,0,.280,.04,3.98,.082,2.54,0xeaccac,.04);
  for(let i=0;i<4;i++)box(room,0,.327,-.73+i*.469,3.92,.012,.014,0xbe9d89);
  const rug=cyl(room,0,.336,.18,.982,.982,.019,0xc2838d,36);rug.scale.z=.74;
  props=oviyaCollectionDisplays(room);
  batchStatic(room);
  return props;
 }
 function setOpen(amount){
  const u=T.MathUtils.clamp(amount,0,1);
  const spread=T.MathUtils.smoothstep(u,0,.81),peel=T.MathUtils.smoothstep(u,.19,.96);
  outerLeft.rotation.z=spread*.86;outerRight.rotation.z=-spread*.86;
  outerLeft.position.x=-.688-spread*.32;outerRight.position.x=.688+spread*.32;
  crown.rotation.x=-peel*1.61;crown.position.y=.320-peel*.35;crown.position.z=.121-peel*.79;
  for(const {pivot,ring,angle} of bloom){
   const near=(1+Math.cos(angle))*.5;
   const outer=ring===0,inner=ring>=2;
   const unfold=T.MathUtils.smoothstep(u,outer?.015:inner?.21:.09,outer?.82:.99);
   // Open a low path on the dock side; the back stays raised as the gallery's canopy.
   const tilt=(outer?.41:inner?1.00:.72)+near*(outer?.25:inner?.25:.34);
   pivot.rotation.x=tilt*unfold;
  }
  if(room){
   const lift=T.MathUtils.smoothstep(u,.44,.96);
   room.visible=u>.40;
   for(const {object} of props)object.position.y=.34-(1-lift)*.50;
  }
 }
 return {prepare,furnish,setOpen,focus,petals,bloom};
}

// SC Dev's Techshila: brick, jaali screens and a low terracotta roof.
function scDevTechshila(town){
 const c={brick:0xae6750,brickDeep:0x874b40,mortar:0x926756,column:0xb57561,
  roof:0x9d513e,tile:0xb6614b,cream:0xece2c9,cool:0xc7cbbe,stone:0xb7b1a5,
  ink:0x343e48,glass:0x4d6574,glassLow:0x6a7d82,clay:0x995e4d,green:0x72836e};
 const site=group(town,0,0,-.60);site.name="scdev-techshila-site";
 const g=group(site);g.name="scdev-techshila";g.userData.facet="scdev-techshila";
 const foundation=group(site);foundation.name="scdev-techshila-foundation";
 inkBox(foundation,0,.087,.040,6.580,.219,3.220,c.stone);
 function forecourt(back){
  const entry=group(site,0,0,back?.030:0);entry.rotation.y=back?Math.PI:0;
  entry.name=back?"scdev-techshila-rear-forecourt":"scdev-techshila-forecourt";
  inkBox(entry,0,.190,1.668,6.616,.117,.902,c.cool);
  for(let j=0;j<12;j++){
   const x=(j-5.5)*.535;
   box(entry,x,.253,1.67,.015,.011,.864,0x8f9690);
   box(entry,x,.252,1.700,.515,.011,.018,0xb1a99f);
  }
  for(let j=0;j<4;j++){
   const z=2.087+j*.151,y=.201-j*.056;
   inkBox(entry,1.630,y-.056,z,2.978+j*.041,.112,.236,j%2?0x9a9e95:0xa6a79d);
   box(entry,1.630,y+.007,z+.044,2.921+j*.041,.016,.106,c.cream);
  }
  const garden=group(entry,-1.339,.229,2.031);
  inkBox(garden,0,.057,0,3.397,.132,.412,c.stone);
  box(garden,0,.135,0,3.282,.036,.328,0x827b63);
  for(let j=0;j<13;j++){
   const x=(j-6)*.238,v=Math.sin(j*4.41),o=sphere(garden,x,.170+.014*v,.057*v,.135,j%4===0?0x849073:c.green);
   o.scale.set(1.1,.77,.81);
  }
  if(back){
   // Extend the rear landing down to the island rather than floating its stair over the lawn.
   inkBox(entry,1.63,-.236,2.390,3.162,.406,.950,c.stone);
   box(entry,1.63,-.027,2.713,3.152,.036,.349,0xb0aea3);
  }
 }
 forecourt(false);forecourt(true);
 const middle=group(g);middle.name="techshila-wall-core";
 // This animated core must not be merged into the non-animated hall. Otherwise
 // hiding it leaves the baked opaque box standing in front of the back row.
 middle.userData.batchBoundary=true;
 inkBox(middle,0,1.450,.015,6.092,2.53,2.289,c.ink);
 // Keep the matching façades intact. Only their mounts change: the panels
 // rotate outward and their inner linings become decking, as in Playroom.
 const deck=.218;
 const folding=(name,x,z,axis,dir,start,width)=>{
  const hinge=group(g,x,deck,z);hinge.name="techshila-wall-"+name;
  hinge.userData.batchBoundary=true;hinge.userData.fold={axis,dir,start};
  const lining=group(hinge);
  // The lining faces the interior when closed and points up when the wall opens.
  lining.rotation.y=axis==="z"?-dir*Math.PI/2:dir<0?Math.PI:0;
  wallLining(lining,0,.02,width,2.43,0x775749);
  // Put the inner parquet above the folded brick and mullions so the four
  // open walls read as continuous decking, not exposed roof-colored slabs.
  lining.translateZ(axis==="x"?-.29:-.21);
  lining.visible=false;lining.userData.batchBoundary=true;hinge.deckLining=lining;
  return {hinge,face:group(hinge,-x,-deck,-z)};
 };
 const front=folding("front",0,1.33,"x",1,.13,6.37),back=folding("back",0,-1.30,"x",-1,.28,6.37);
 const west=folding("west",-3.16,.015,"z",1,.21,2.73),east=folding("east",3.105,.015,"z",-1,.24,2.73);
 const bricks=[c.brick,0xb57256,0xa6614c,0xc07d60,0xaa624b,0x9a5c4a,c.brickDeep,0xb96d54];
 const panes=[0x384c58,0x4c6677,0x596d76,0x3b505b,0x67808d,0x435960,0x4a606b];
 // Both long sides repeat the glass, charcoal mullions and pale head/sill from the entrances.
 for(const direction of [-1,1]){
  const side=group(direction<0?west.face:east.face);side.name=direction<0?"techshila-west-glazing":"techshila-east-glazing";
  const at=direction*(direction<0?3.174:3.106);
  const dx=(z)=>at+direction*z;
  inkBox(side,dx(-.038),1.415,.015,.126,2.495,2.73,c.ink);
  for(let j=0;j<6;j++)for(let k=0;k<6;k++){
   const z=(j-2.5)*.448+.015,y=.393+k*.382;
   box(side,dx(.020),y,z,.037,.349,.415,panes[(j*3+k*2+4)%panes.length]);
  }
  for(let j=0;j<7;j++)box(side,dx(.044),1.351,(j-3)*.448+.015,.037,2.284,.027,c.ink);
  for(let k=0;k<7;k++)box(side,dx(.046),.208+k*.382,.015,.038,.025,2.692,c.ink);
  inkBox(side,dx(.050),.223,.015,.127,.110,2.828,c.cool);
  inkBox(side,dx(.048),2.659,.015,.135,.151,2.837,c.cream);
 }
 // Each lattice tile is masonry with four real triangular holes, open to the dark glass.
 const tile=new T.Shape().moveTo(-.112,-.114).lineTo(.112,-.114).lineTo(.112,.114).lineTo(-.112,.114).closePath();
 const tri=(a,b,d)=>{
  const p=new T.Path().moveTo(...a).lineTo(...b).lineTo(...d).closePath();tile.holes.push(p);
 };
 tri([-.089,.011],[-.089,.088],[-.019,.088]);
 tri([.018,.088],[.089,.088],[.089,.011]);
 tri([-.089,-.011],[-.019,-.089],[-.089,-.089]);
 tri([.019,-.089],[.089,-.011],[.089,-.089]);
 const lattice=new T.ExtrudeGeometry(tile,{depth:.041,bevelEnabled:false});
 const rearFace=back.face;
 function elevation(back){
  const facade=group(back?rearFace:front.face,0,0,back?.030:0);facade.rotation.y=back?Math.PI:0;
  facade.name=back?"techshila-rear-elevation":"techshila-front-elevation";
  // The original asymmetrical brick bay stays on the left as seen from either entrance.
  inkBox(facade,-2.180,1.443,1.246,1.995,2.526,.210,c.mortar);
  inkBox(facade,.954,1.467,1.171,4.274,2.525,.150,c.ink);
  for(let row=0;row<18;row++){
   const y=.263+row*.138;
   for(let j=0;j<8;j++){
    const a=Math.max(-3.151,-3.211+j*.294+(row%2)*.144),b=Math.min(-1.185,-3.211+(j+1)*.294+(row%2)*.144);
    if(b-a>.037)box(facade,(a+b)*.5,y,1.375,b-a-.013,.123,.038,bricks[(row*11+j*5)%bricks.length]);
   }
  }
  for(let j=0;j<12;j++)for(let k=0;k<6;k++){
   const x=-1.013+j*.351,y=.387+k*.383;
   box(facade,x,y,1.267,.326,.352,.063,panes[(j*5+k*3)%panes.length]);
  }
  for(let j=0;j<13;j++)box(facade,-1.188+j*.351,1.351,1.310,.023,2.272,.028,c.ink);
  for(let k=0;k<7;k++)box(facade,.923,.197+k*.383,1.314,4.248,.023,.031,c.ink);
  for(const [x,n,base] of [[-1.010,10,.336],[-.351,10,.336],[.087,10,.336],
   [1.058,5,1.606],[1.411,5,1.606],[1.772,5,1.606],[2.140,5,1.606],[2.501,5,1.606]]){
   for(let j=0;j<n;j++){
    const a=mesh(facade,lattice,j%3===0?0xb6795e:c.clay,x,base+j*.227,1.333);
    a.name="techshila-jaali-tile";
   }
  }
  // White rectangular entrance portal sits forward of the right-hand glazing.
  for(const x of [.584,2.709])inkBox(facade,x,.831,1.360,.159,1.404,.209,c.cream);
  inkBox(facade,1.646,1.456,1.376,2.292,.323,.226,c.cream);
  box(facade,1.645,1.286,1.551,2.123,.043,.366,c.cool);
  inkBox(facade,1.644,.256,1.394,2.242,.123,.352,c.cool);
  for(const x of [.956,1.413,1.870,2.327]){
   box(facade,x,.748,1.438,.433,.969,.046,x<1.5?c.glassLow:0x819194);
   box(facade,x,.821,1.468,.411,.153,.019,0xa6afa8);
   box(facade,x+.216,.772,1.474,.022,.960,.034,c.ink);
  }
  for(const x of [1.585,1.691])box(facade,x,.691,1.505,.036,.200,.047,c.cool);
  // Thin vector strokes and serif terminals approximate the actual architectural lettering.
  const sign=group(facade,1.651,1.466,1.498);sign.name=back?"techshila-rear-wordmark":"techshila-wordmark";
  const glyph={
   T:[[[0,.20],[.16,.20]],[[.08,.20],[.08,0]],[[.043,0],[.117,0]]],
   E:[[[.146,.20],[.018,.20],[.018,0],[.151,0]],[[.018,.103],[.126,.103]]],
   C:[[[.154,.179],[.123,.198],[.070,.201],[.032,.178],[.013,.140],[.012,.062],[.032,.025],[.073,.003],[.130,.004],[.156,.023]]],
   H:[[[.018,0],[.018,.20]],[[.142,0],[.142,.20]],[[.018,.10],[.142,.10]]],
   S:[[[.145,.178],[.116,.197],[.061,.200],[.021,.175],[.021,.141],[.055,.117],[.120,.090],[.145,.065],[.140,.032],[.108,.006],[.052,.005],[.016,.023]]],
   I:[[[.041,.20],[.119,.20]],[[.08,.20],[.08,0]],[[.041,0],[.119,0]]],
   L:[[[.024,.20],[.024,0],[.148,0]],[[.003,.20],[.062,.20]]],
   A:[[[.005,0],[.080,.204],[.156,0]],[[.034,.068],[.127,.068]]]
  };
  const strokes=[];
  for(const [j,ch] of [..."TECHSHILA"].entries()){
   for(const pts of glyph[ch])for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i-1],[u,v]=pts[i],length=Math.hypot(u-x,v-y), r=.0092;
    const dx=(v-y)/length*r,dy=-(u-x)/length*r,k=(j-4)*.200-.080;
    strokes.push(k+x+dx,y-.100+dy,0,k+u+dx,v-.100+dy,0,k+u-dx,v-.100-dy,0,
     k+x+dx,y-.100+dy,0,k+u-dx,v-.100-dy,0,k+x-dx,y-.100-dy,0);
   }
  }
  const textGeo=new T.BufferGeometry();textGeo.setAttribute("position",new T.Float32BufferAttribute(strokes,3));textGeo.computeVertexNormals();
  mesh(sign,textGeo,c.ink,0,0,0);
  // Cylindrical reddish columns, capitals and structural concrete immediately below the roof.
  for(const [j,x] of [-2.990,-1.794,-.690,.486,2.987].entries()){
   const z=1.655;
   inkBox(facade,x,.248,z,.342,.132,.349,c.cream);
   cyl(facade,x,.331,z,.165,.187,.111,c.brickDeep,16);
   cyl(facade,x,1.555,z,.101,.133,2.426,j%2?c.column:0xab6b59,22);
   cyl(facade,x,2.732,z,.158,.104,.147,c.column,18);
   inkBox(facade,x,2.830,z,.361,.122,.351,c.tile);
  }
 }
 elevation(false);elevation(true);
 // A shallow uninterrupted pitched roof with terracotta seams and a wide pale soffit.
 const roofPivot=group(g,0,deck,0);roofPivot.userData.batchBoundary=true;
 const roof=group(roofPivot,0,-deck,0);roof.name="techshila-terracotta-roof";
 inkBox(roof,0,2.903,.015,6.891,.137,3.490,c.cream);
 for(const z of [1.681,-1.651])box(roof,0,2.858,z,6.855,.067,.156,0xd5c4a9);
 for(const dir of [-1,1]){
  const slope=Math.hypot(1.717,.136),plane=group(roof,0,3.006,dir*.842+.015);
  plane.rotation.x=dir*Math.atan2(.136,1.717);
  inkBox(plane,0,0,0,6.931,.099,slope,c.roof);
  for(let j=0;j<31;j++){
   const x=(j-15)*.216;
   box(plane,x,.055,0,.020,.014,slope-.014,j%3===0?c.tile:0xac5a48);
  }
  inkBox(plane,0,.014,dir*slope*.5,6.957,.084,.083,c.tile);
 }
 inkBox(roof,0,3.098,.013,6.915,.068,.178,c.tile);
 for(const x of [-3.318,3.318])box(roof,x,2.973,.010,.095,.090,3.376,c.roof);
 g.scDevSite=site;
 g.foldout={roof:roofPivot,walls:[front.hinge,west.hinge,east.hinge,back.hinge],middle,deck};
 return g;
}


function landmark(p,i){
 if(i===0)return casinoHall(p);
 if(i===7)return deccanHeadquarters(p);
 if(i===8)return oviyaLotusPavilion(p);
 if(i===9)return scDevTechshila(p);
 if(i===10)return awardsPavilion(p);
 if(i===3)return designHouse(p);
 if(i===6){
  const cottage=keeperCottage(p);classicLighthouse(p);return cottage;
 }
 if(i===1){
  return frameSoundstage(p);
 }else if(i===2){
  return mitFoodCourt(p);
 }else if(i===3){
  const g=machiya(p,-.31,-.40,4.47,2.62,2.35,0xe2c7a1,2);
  noren(g,0,1.69,2.22,3.04,.49,0x9f514c);
  for(const x of [-2.54,2.46])paperLantern(g,x,1.71,1.85,.19);
  return g;
 }else if(i===4){
  return fieldLab(p);
 }else{
  return aviationHangar(p);
 }
}
// Collision shares the actual rendered rock outline, not a smaller circle.
const rockLayers=[[7.95,-.65],[8.22,-.16],[8.25,.025],[8.16,.15],[7.85,.31]];
export function islandCollision(i){
 const [x,z]=points[i];
 // The shallow underwater lip is solid too; use both contours where
 // the above-water boardwalk cutout diverges from the submerged shore.
 const contours=rockLayers.slice(1,3).map(([r,y])=>Array.from({length:96},(_,k)=>{
  const p=islandPoint(i,k/96*Math.PI*2,r,y);
  return [p[0]+x,p[2]+z];
 }));
 contours.push([[-.88,2.92],[.88,2.92],[.88,5.55],[.56,5.55],[.56,7.38],[-.56,7.38],[-.56,7.05],[-.71,7.05],[-.71,6.80],[-.56,6.80],[-.56,5.55],[-.88,5.55]].map(([a,b])=>[x+a,z+b]));
 return {x,z,contours};
}
// The keeper's spare motorboat is dry-stored on its own wooden cradle.
// It shares the illustrated hull language, not the player boat or its controls.
const keeperBoatSite={x:3.55,z:.48,yaw:.92};
function keeperParkedMotorboat(island){
 const {x,z,yaw}=keeperBoatSite, pad=group(island,x,.727,z);
 pad.name="lighthouse-parked-motorboat";pad.userData.batchBoundary=true;pad.rotation.y=yaw;
 const cradle=group(pad);cradle.name="keeper-motorboat-cradle";cradle.userData.batchBoundary=true;
 rounded(cradle,0,.006,.047,1.35,.041,2.84,0x958877,.085);
 for(const side of [-1,1]){
  const xx=side*.377;
  inkBox(cradle,xx,.070,.044,.135,.104,2.16,0x785846);
  for(const zz of [-.602,.502]){
   inkBox(cradle,xx,.172,zz,.102,.219,.179,0x947252);
   const bunk=rounded(cradle,side*.244,.327,zz,.27,.102,.174,0xaf8a68,.016);
   bunk.rotation.z=side*.245;
  }
 }
 for(const zz of [-.602,.502])inkBox(cradle,0,.109,zz,.96,.139,.139,0x84614b);

 const spare=group(pad,0,.214,.017);spare.name="keeper-spare-runabout";spare.userData.batchBoundary=true;
 spare.scale.setScalar(.71);
 retroRunabout(spare,{wine:0x4b776e,wineDark:0x355653,milk:0xf0debb,board:0xa16f50});
 mountSternHardware(spare);
 // Empty, upholstered bench and a little parked helm: no cloned driver or wake.
 rounded(spare,0,.417,-.375,1.014,.126,.391,0xab886d,.036);
 rounded(spare,0,.567,-.578,1.031,.279,.134,0xe1c4a0,.045).rotation.x=-.11;
 for(const xx of [-.24,0,.24])box(spare,xx,.563,-.503,.008,.203,.013,0xb99275);
 const wheel=mesh(spare,new T.TorusGeometry(.098,.012,8,14),0x594838,.262,.593,.307);
 wheel.rotation.x=-.55;
 for(const [u,v] of [[0,.079],[-.068,-.036],[.068,-.036]]){
  bough(spare,[.262,.593,.307],[.262+u,.593+v,.307-v*.53],.007,0xc0b49b);
 }
 for(const zz of [-.668,.563]){
  const loop=mesh(pad,new T.TorusGeometry(.046,.014,6,10),0xd5b280,.49,.129,zz);
  loop.rotation.x=Math.PI/2;
  bough(pad,[.49,.135,zz],[.413,.508,zz+.018],.013,0xd4ab75);
 }
 batchStatic(spare);batchStatic(cradle);batchStatic(pad);
}

// Small, exterior-only vignettes on surveyed dry patches beside the ten stops.
function themedIslandDetails(p,i){
 const sites=[
  ["playroom",-4.73,3.34,.725,.10],["frame",3.75,-.75,.727,-.29],
  ["bitepay",2.39,2.47,1.086,-.12],["studio",-4.48,3.34,.720,.18],
  ["case-studies",-2.19,2.53,1.086,.09],["skyclub",-3.73,2.40,.726,.15],
  ["lighthouse",4.71,3.33,.725,-.18],["deccan",4.76,-.75,.725,-.27],
  ["oviya",-4.73,2.39,.725,.14],["scdev",-4.25,.40,.726,-.12]
 ];
 if(!sites[i])return;
 const [key,x,z,y,yaw]=sites[i],g=group(p,x,y,z);g.name="island-theme-"+key;g.userData.facet=g.name;
 g.rotation.y=yaw;
 const ink=0x454953,sand=0xdac9ab,brass=0xceab73,wood=0xa68166,
  rust=0xb47761,steel=0x85949a,pool=0x537d8d,paper=0xf1deba,leaf=0x72947e,plum=0x69495b;
 const pad=(w,d,color=0xa29781)=>rounded(g,0,.017,0,w,.057,d,color,.025);
 const leg=(x,z,h,color=ink)=>box(g,x,h*.5,z,.056,h,.060,color);
 const pipe=(a,b,color=steel,r=.025)=>bough(g,a,b,r,color);
 const disc=(p,x,y,z,r,h,c)=>cyl(p,x,y,z,r,r,h,c,14);
 const glass=(p,x,y,z,w,h,c)=>luminous(box(p,x,y,z,w,h,.023,c),c);
 const wheel=(p,x,y,z,r=.111)=>{
  disc(p,x,y,z,r,.069,ink).rotation.z=Math.PI/2;
  disc(p,x+Math.sign(x||1)*.041,y,z,r*.43,.018,steel).rotation.z=Math.PI/2;
 };
 const caseBox=(p,x,y,z,w,h,d,body=pool)=>{
  inkBox(p,x,y,z,w,h,d,body);
  box(p,x,y+h*.5-.026,z,w+.023,.053,d+.018,ink);
  for(const u of [-1,1]){
   box(p,x+u*w*.32,y,z+d*.5+.012,.041,h-.033,.028,brass);
  }
  const handle=mesh(p,new T.TorusGeometry(w*.22,.011,6,12,Math.PI),ink,x,y+h*.5+.002,z);
  handle.rotation.x=-Math.PI/2;
 };
 if(i===0){
  // The casino already has dice and poker chips; a deco box-office ticket complements the entry.
  pad(.961,.684,0xa49482);
  inkBox(g,0,.099,0,.750,.135,.498,plum);
  inkBox(g,0,.313,0,.530,.342,.352,0x773f55);
  rounded(g,0,.534,0,.666,.109,.430,brass,.024);
  for(const s of [-1,1])box(g,s*.192,.324,.193,.031,.334,.032,brass);
  const ticket=group(g,0,.718,.021);ticket.rotation.x=-.313;ticket.rotation.z=-.091;
  rounded(ticket,0,0,0,.551,.388,.082,0xaf5c68,.022);
  rounded(ticket,0,0,.057,.467,.305,.026,paper,.010);
  for(let j=0;j<5;j++)box(ticket,.109,(j-2)*.052,.075,.020,.026,.009,plum);
  for(const k of [-1,0,1])box(ticket,-.059,k*.063,.076,.118+.032*k,.017,.009,plum);
  const knob=sphere(g,.319,.632,-.041,.065,brass);knob.scale.set(.81,1.08,.82);
 }else if(i===1){
  // A vintage two-spool cinema camera and a clapper on a wheeled production case.
  pad(1.26,.931,0x9a9286);
  const cam=group(g,-.205,.872,-.015);cam.rotation.y=-.341;
  for(const a of [.1,2.16,4.24]){
   const x0=-.205+Math.cos(a)*.397,z0=Math.sin(a)*.330;
   pipe([x0,.054,z0],[-.205,.822,0],ink,.036);
   box(g,x0,.055,z0,.133,.051,.127,steel);
  }
  cyl(g,-.205,.778,0,.088,.117,.193,wood,13);
  rounded(cam,0,0,0,.470,.336,.378,ink,.039);
  for(const x0 of [-.143,.149]){
   disc(cam,x0,.298,-.004,.172,.141,ink).rotation.x=Math.PI/2;
   disc(cam,x0,.298,.074,.144,.034,steel).rotation.x=Math.PI/2;
   for(let j=0;j<5;j++){
    const a=j/5*2*Math.PI;
    disc(cam,x0+Math.cos(a)*.085,.298+Math.sin(a)*.085,.095,.026,.011,ink).rotation.x=Math.PI/2;
   }
  }
  for(const [z0,r,h,col] of [[.258,.137,.184,steel],[.363,.116,.076,ink],[.413,.087,.025,pool]]){
   disc(cam,.056,-.016,z0,r,h,col).rotation.x=Math.PI/2;
  }
  caseBox(g,.337,.164,.131,.453,.227,.407,0x687b7a);
  const clap=group(g,.355,.409,.206);clap.rotation.x=-.31;clap.rotation.z=-.114;
  box(clap,0,0,0,.385,.266,.044,ink);
  for(let j=0;j<3;j++)box(clap,0,-.073+j*.060,.027,.273,.010,.020,sand);
  const bar=group(clap,-.191,.140,.005);bar.rotation.z=.221;
  box(bar,.178,.016,0,.367,.075,.053,steel);
  for(let j=0;j<5;j++)box(bar,.031+j*.067,.016,.030,.038,.063,.017,j%2?paper:ink).rotation.z=-.16;
 }else if(i===2){
  // A compact canteen table, trays, buns and steel tumblers beside the Food Court.
  const table=group(g,0,.471,-.063);
  rounded(table,0,0,0,1.126,.084,.562,0xa6a69b,.030);
  for(const x0 of [-.442,.442])for(const z0 of [-.232,.126])leg(x0,z0,.435,ink);
  for(const x0 of [-.432,.432]){
   cyl(g,x0,.104,.345,.115,.140,.206,pool,12);
   disc(g,x0,.226,.345,.183,.038,leaf);
  }
  for(const [j,x0] of [-.261,.256].entries()){
   rounded(table,x0,.057,-.005,.411,.033,.335,j?pool:rust,.014);
   disc(table,x0-.072,.082,-.020,.112,.025,paper);
   const bun=sphere(table,x0-.082,.134,-.029,.088,brass);bun.scale.set(1,.56,1);
   cyl(table,x0+.104,.132,.041,.049,.040,.122,steel,11);
   disc(table,x0+.104,.196,.041,.041,.012,ink);
   box(table,x0-.018,.092,.105,.166,.012,.038,wood);
  }
 }else if(i===3){
  // A sketch easel, leaning framed color trial, and three actual sample swatches.
  pad(.960,.753,0xa8a9a1);
  const easel=group(g,-.13,0,-.073);
  for(const x0 of [-.298,.298])pipe([x0,.048,.211],[x0*.49,1.034,-.009],wood,.034);
  pipe([-.005,.052,-.318],[0,1.062,.018],wood,.033);
  const board=group(easel,0,.674,.158);board.rotation.x=-.184;board.rotation.z=.054;
  inkBox(board,0,0,0,.584,.531,.055,ink);
  box(board,0,0,.034,.532,.484,.020,paper);
  const art=group(board,-.082,.049,.057);
  const arc=disc(art,0,0,0,.129,.023,rust);arc.rotation.x=Math.PI/2;
  box(art,.139,-.102,0,.268,.159,.021,pool);
  const block=box(art,.115,.060,.018,.169,.196,.021,leaf);block.rotation.z=.19;
  box(board,0,-.280,.046,.676,.041,.110,wood);
  for(const [k,col] of [rust,leaf,pool].entries())box(board,(k-1)*.143,-.177,.058,.092,.044,.028,col);
  for(const [k,col] of [0xb38c79,paper,0x6d9590].entries()){
   const a=rounded(g,.355,.125+k*.041,.209,.267,.076,.193,col,.015);a.rotation.y=.05+k*.22;
  }
 }else if(i===4){
  // The research lab already has large instruments; this is a low field-notes trolley.
  const tray=group(g,0,.379,-.024);
  rounded(tray,0,0,0,1.097,.088,.584,pool,.026);
  rounded(g,0,.160,-.024,.865,.055,.486,steel,.019);
  for(const x0 of [-.441,.441])for(const z0 of [-.264,.214]){
   leg(x0,z0,.363,steel);wheel(g,x0,.092,z0,.084);
  }
  caseBox(tray,-.274,.111,-.056,.348,.155,.297,0x506b78);
  const data=group(tray,.251,.237,-.017);data.rotation.x=-.579;data.rotation.z=-.138;
  rounded(data,0,0,0,.364,.302,.051,ink,.018);
  glass(data,0,.016,.035,.286,.214,pool);
  for(const [j,w] of [.204,.138,.182].entries())box(data,-.096+w*.5,.075-j*.061,.056,w,.014,.017,j?paper:0x99cada);
  for(let j=0;j<3;j++){
   const book=box(tray,.221,.075+j*.037,.166,.351-j*.047,.031,.197,[rust,wood,sand][j]);book.rotation.y=j*.13;
  }
 }else if(i===5){
  // A parked baggage trolley. It sits to the west of the apron, nowhere near the runway.
  const cart=group(g);cart.rotation.y=.293;
  inkBox(cart,0,.168,0,.933,.110,.522,0xbd9858);
  box(cart,0,.234,0,.833,.048,.447,steel);
  for(const x0 of [-.432,.432])for(const z0 of [-.173,.173])wheel(cart,x0,.106,z0);
  for(const x0 of [-.372,.372])pipe([x0,.189,-.230],[x0,.625,-.392],ink,.022);
  pipe([-.372,.626,-.392],[.372,.626,-.392],ink,.022);
  caseBox(cart,-.187,.352,.006,.362,.221,.357,pool);
  caseBox(cart,.194,.336,.048,.296,.194,.297,rust);
  const warning=group(g,.512,.023,.269);
  disc(warning,0,.033,0,.117,.043,ink);
  cyl(warning,0,.142,0,.046,.083,.196,0xd08d55,11);
  cyl(warning,0,.163,0,.052,.061,.047,paper,11);
 }else if(i===6){
  // Coil of line, weathered quay crate and a striped harbor buoy.
  pad(.976,.623,0x9c9380);
  const crate=group(g,-.231,.199,-.020);crate.rotation.y=.151;
  inkBox(crate,0,0,0,.435,.298,.448,wood);
  for(let j=0;j<4;j++)box(crate,0,(j-1.5)*.067,.230,.412,.017,.028,0x715952);
  const brace=box(crate,0,0,.248,.064,.384,.030,sand);brace.rotation.z=.879;
  for(let j=0;j<4;j++){
   const coil=mesh(g,new T.TorusGeometry(.150+j*.024,.026,7,23),j%2?brass:wood,-.216,.369+j*.005,.004);
   coil.rotation.x=Math.PI/2;
  }
  const buoy=group(g,.293,.263,.056);buoy.rotation.z=-.151;
  const body=sphere(buoy,0,0,0,.227,0xa8645a);body.scale.set(.82,1,.83);
  cyl(buoy,0,-.023,0,.190,.184,.103,paper,15);
  cyl(buoy,0,.225,0,.086,.106,.083,ink,10);
  mesh(buoy,new T.TorusGeometry(.053,.014,7,13),ink,0,.293,0);
 }else if(i===7){
  // A matching field operations kiosk, with equipment slots and a lockable service cabinet.
  pad(.948,.723,0x9ba19b);
  inkBox(g,0,.100,0,.708,.145,.516,steel);
  inkBox(g,0,.389,0,.749,.442,.502,0x516571);
  for(const x0 of [-.281,.281])box(g,x0,.398,.262,.055,.426,.039,steel);
  const panel=group(g,0,.699,.092);panel.rotation.x=-.216;
  rounded(panel,0,0,0,.694,.336,.073,ink,.022);
  glass(panel,0,.018,.045,.600,.237,0x557b9c);
  for(const [j,len] of [.218,.143,.264].entries())box(panel,-.237+len*.5,.076-j*.058,.061,len,.017,.013,0xbdd5d8);
  for(let j=0;j<4;j++){
   const h=.072+j*.024;
   glass(panel,.06+j*.066,-.046+h*.5,.071,.035,h,j>1?0xb3dcea:0x77a8c2);
  }
  for(let j=0;j<4;j++)box(g,.057,.479-j*.073,.271,.360,.022,.032,ink);
  glass(g,-.196,.475,.286,.035,.034,0x98c9dc);
 }else if(i===8){
  // A small maker table: stacked pottery, a hand-strung toran, and glazed swatches.
  pad(1.137,.762,0xcfac9c);
  const tabletop=group(g,0,.361,-.007);
  rounded(tabletop,0,0,0,1.033,.087,.579,0xa87869,.028);
  for(const x0 of [-.416,.416])for(const z0 of [-.195,.195])leg(x0,z0,.331,wood);
  for(let j=0;j<3;j++){
   const x0=-.237+j*.031,y0=.087+j*.052;
   disc(tabletop,x0,y0,-.021,.235-j*.034,.047,[rust,0xab7180,sand][j]);
   disc(tabletop,x0,y0+.023,-.021,.202-j*.032,.018,j===2?0xbb8f68:brass);
  }
  for(let j=0;j<5;j++){
   const x0=.027+j*.088,z0=.187-.024*j;
   const bead=sphere(tabletop,x0,.091,z0,.055,j%2?0xc2798d:brass);bead.scale.set(1,.75,1);
   if(j)pipe([x0-.081,.071,z0+.021],[x0,.071,z0],wood,.010);
  }
  const bundle=group(tabletop,.312,.058,-.106);bundle.rotation.y=-.14;
  for(let j=0;j<3;j++)box(bundle,0,.027*j,0,.293-j*.034,.026,.184-j*.023,[0xb66a7e,paper,0xd5a097][j]);
 }else{
  // Student development team workbench: open laptop, wire spool, and organizing drawers.
  pad(1.192,.791,0xaca491);
  rounded(g,0,.469,0,1.094,.091,.585,wood,.026);
  for(const x0 of [-.434,.434])for(const z0 of [-.197,.203])leg(x0,z0,.424,ink);
  caseBox(g,-.244,.209,-.007,.379,.239,.411,0x647679);
  rounded(g,-.067,.528,.063,.515,.044,.398,steel,.014);
  const lap=group(g,-.066,.729,-.094);lap.rotation.x=-.244;
  rounded(lap,0,0,0,.525,.340,.054,ink,.017);
  glass(lap,0,.003,.034,.456,.280,0x576f7b);
  for(const [j,len] of [.213,.132,.247,.165].entries())box(lap,-.179+len*.5,.092-j*.052,.053,len,.012,.010,j%2?0xcbd8b2:0x8fcab4);
  for(let j=0;j<4;j++)box(g,-.064,.555,-.004+j*.057,.427,.011,.013,ink);
  disc(g,.340,.581,.053,.121,.095,0x66867a);
  disc(g,.340,.640,.053,.070,.049,brass);
  const probe=box(g,.350,.529,-.160,.227,.036,.054,paper);probe.rotation.y=.305;
 }
 return g;
}


export function island(scene,i,preset){
 const [x,z]=points[i];const p=group(scene,x,0,z);p.userData.index=i;
 terrain(p,i,rockLayers,0x8c8477,"rock");
 terrain(p,i,[[7.92,.29],[7.81,.393],[7.65,.502],[7.55,.54]],0xcbb591,"sand");
 terrain(p,i,[[7.14,.537],[6.99,.62],[6.83,.696],[6.66,.73],[6.42,.73]],tones[i],"ground");
 inkRim(p,i,7.55,.54,0x74645f,true);
 inkRim(p,i,6.42,.73,0x5d6358,true);
 ring(p,i,8.65,.06,0xf4e5b6,.61);ring(p,i,9.12,.049,0xeadcb2,.30);
 for(let j=0;i!==8&&j<27;j++){
  const a=random(j+5,i)*Math.PI*2,r=4.05+2.25*random(j+22,i);const x=Math.cos(a)*r,z=Math.sin(a)*r*.74;
  if(z>2.8&&Math.abs(x)<3.83)continue;
  if(i===4&&Math.abs(Math.abs(x)-3.95)<1.44&&Math.abs(z-.82)<1.95)continue;
  if(i===0&&Math.abs(Math.abs(x)-4.25)<.77&&Math.abs(z)<1.83)continue;
  if(i===2&&Math.abs(x)<3.63&&z>-2.74&&z<2.97)continue;
  if(i===7&&Math.abs(x)<3.40&&z>-2.66&&z<3.18)continue;
  if(i===9&&Math.abs(x)<4.04&&z>-2.78&&z<3.18)continue;
  if(i===10&&Math.abs(x)<5.15&&z>-3.62&&z<3.66)continue;
  if(i===5&&((x>-.18&&x<4.32&&Math.abs(z)<4.2)||(x>-4.46&&x<.20&&z> -3.80&&z<1.84)))continue;
  if(i===6){
   const dxBoat=x-keeperBoatSite.x,dzBoat=z-keeperBoatSite.z;
   if(Math.abs(dxBoat)<1.55&&Math.abs(dzBoat)<1.43)continue;
   const {x:cx,z:cz,yaw,depth}=keeperSite,cs=Math.cos(yaw),sn=Math.sin(yaw);
   const dx=x-cx,dz=z-cz,side=dx*cs-dz*sn,along=(dx*sn+dz*cs)/depth;
   if(Math.abs(side)<2.57&&Math.abs(along)<2.30)continue; // clear the cottage and its folding panels
  }
  if(j<13){
   const h=.9+1.12*random(j+11,i);
   if([2,3,4,5].includes(i)&&j%4===1)cherry(p,x,.72,z,h*1.17,j+i*29);
   else if(j%4===0)paintedTree(p,x,.72,z,h*1.26,j+17*i);
   else if(j%4===2)broadleaf(p,x,.72,z,h,0x637659,1);
   else paintedTree(p,x,.72,z,h*1.15,j+17*i);
  }
  else{const q=sphere(p,x,.73,z,.19+.37*random(j+43,i),j%2?grass[i]:0xa99e83);q.scale.set(1.12,.52,.83)}
 }
 const town=group(p,0,i===5||i===8?.74:i===6?.73:1.18,0);
 if(i!==5&&i!==8)for(let row=0;row<5;row++)for(let j=0;j<9;j++){
  const x=(j-4)*.72,z=1.12+row*.43;
  if(i===6&&x<-1.18)continue; // Keep the cottage hearth below the adjacent raised pier.
  box(p,x,.93,z,.708,.32,.421,sandstone[(i+row*2+j)%5]);
 }
 if(i!==5&&i!==6&&i!==8)box(p,0,.91,-.80,i===9?7.18:i===10?6.08:6.53,.53,4.25,i===7?0x7a8588:i===9?0x9a866d:i===10?0xc4ae8e:0x945e58);
 if(i===5)skyClubRunway(p);
 if(i===8)oviyaGardens(p);
 const hall=landmark(town,i),cabinet=openingBuilding(town,hall,i);
 if(i===0)playroomIslandDecor(p,hall);
 if(i===4)caseLabEquipment(p);
 if(i===10)awardForecourt(p);
 if(i===6)keeperParkedMotorboat(p);
 if(i===3)torii(p,1.85,.73,2.22,.73);
 timberLanding(p,i);
 if(i!==0&&i!==5&&i!==8)for(let n=0;n<5;n++){
  const z=1.69+n*.241,x=.096*Math.sin(n*.8);
  const stone=cyl(p,x,1.098,z,.201,.211,.026,n%2?0xcbb597:0xb29b87,8);stone.scale.z=.70;
 }
 if(i!==5&&i!==8)for(const side of [-1,1]){
  if(i===7){
   const bollard=group(p,side*3.22,1.10,2.58);
   inkBox(bollard,0,.231,0,.162,.462,.163,0x37454d);
   luminous(box(bollard,0,.423,0,.166,.056,.166,0xb3e0ef),0xa9dfff);
  }else lantern(p,side*3.3,.70,2.77,i+1);
  for(let c=0;c<6;c++){const a=(.32+c*.137)*Math.PI,x=side*Math.cos(a)*5.48,z=Math.sin(a)*4.17;
   if(Math.abs(x)<1.11)continue;
   box(p,x,.97,z,.088,.48,.088,0x5c585a);
   if(c!==5){const b=(.32+(c+1)*.137)*Math.PI,x2=side*Math.cos(b)*5.48,z2=Math.sin(b)*4.17;
    if(x*x2>0&&Math.abs(x2)>1.11){const v=box(p,(x+x2)/2,1.08,(z+z2)/2,Math.hypot(x2-x,z2-z),.062,.068,0x8d827c);v.rotation.y=-Math.atan2(z2-z,x2-x)}}
  }
  for(let n=0;n<3;n++){
    const x=side*(3.12+n*.54),z=1.9+Math.cos(n)*.3;
    if(i===7){
     rounded(p,x,1.02,z,.45,.37,.47,0x58646b,.044);
     const bush=sphere(p,x,1.23,z,.23,grass[i]);bush.scale.set(1.05,.72,.92);
    }else{const pot=cyl(p,x,1.00,z,.24,.20,.44,0x8b6457,7);sphere(p,x,1.29,z,.31,grass[i]);}
    if(n===1&&i!==7){const crate=box(p,side*1.54,.77,2.93,.31,.26,.36,0x9d7455);crate.rotation.y=.21*side;}
  }
 }
 
 themedIslandDetails(p,i);
 return {object:p,center:new T.Vector3(x,0,z),dock:new T.Vector3(x,0,z+8.3),cabinet,casinoLighting:hall.casinoLighting};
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
// A soft, unbroken shoreline rise instead of repeating stone terraces.
const shorelineProfile=[[-1.6,-.72],[-.12,.03],[.45,.27],[1.34,.53],[2.70,.94],[4.1,1.48],[6.88,2.40],[10.63,3.50],[14.77,4.24],[22.19,4.48],[42,4.70]];
function bankRelief(a,offset){return (.57*Math.sin(a*8.1)+.28*Math.cos(a*13.0))*Math.min(1,Math.max(0,offset/10));}
function bankHeight(a,offset){
 const n=shorelineProfile.findIndex(([r])=>r>=offset);
 if(n<1)return(n===0?shorelineProfile[0][1]:shorelineProfile.at(-1)[1])+bankRelief(a,offset);
 const [x,y]=shorelineProfile[n-1],[u,v]=shorelineProfile[n];
 return y+(v-y)*(offset-x)/(u-x)+bankRelief(a,offset);
}
function bankStrip(p,n,step){
 const phases=shorelineProfile;
 const colors=[0x5c6965,0x777571,0x92877a,0x8d8d75,0x7b896b,0x6a7c66,0x62765d,0x577058,0x50694f,0x546951,0x536854];
 const positions=[],indices=[],shade=[],tint=new T.Color();
 for(let r=0;r<phases.length;r++)for(let k=0;k<n;k++){
  const a=k*step,[offset,y]=phases[r], [x,z]=shorePoint(a,offset);
  tint.setHex(colors[r]).multiplyScalar(.96+.05*Math.sin(a*9+r*.14)+.035*Math.cos(a*21));
  positions.push(x,y+bankRelief(a,offset),z);shade.push(tint.r,tint.g,tint.b);
  if(r===phases.length-1)continue;
  const j=r*n+k,kNext=r*n+(k+1)%n;
  indices.push(j,kNext,kNext+n,j,kNext+n,j+n);
 }
 const g=new T.BufferGeometry();
 g.setAttribute("position",new T.Float32BufferAttribute(positions,3));g.setAttribute("color",new T.Float32BufferAttribute(shade,3));
 g.setIndex(indices);g.computeVertexNormals();
 const o=new T.Mesh(g,celPaint(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 p.add(o);return o;
}
function summit(p,x,z){
 const n=38;
 const rings=[[37,3.5],[28,10.4],[18.5,19.2],[11.6,26.3],[7.4,31.7],[4.65,35.6],[1.75,36.8]];
 const colors=[0x586879,0x657385,0x78879b,0x8e9aaa,0xc1c8c6,0xe3dfcb,0xf3e8cc];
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
function anchorWaterfront(g,bank,w,d){
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[s*(w*.5+.16),t*(d*.5+.13)]);
 g.updateWorldMatrix(true,false);
 // Probe along the real terrain mesh. The top of the masonry stays level;
 // each exposed wall continues down into the particular slope beneath it.
 const sampled=corners.map(([x,z])=>{
  const v=g.localToWorld(new T.Vector3(x,0,z));
  ray.set(new T.Vector3(v.x,110,v.z),down);
  return ray.intersectObject(bank,false)[0]?.point.y??v.y-.08;
 });
 const original=g.getWorldPosition(new T.Vector3()).y, top=Math.max(...sampled)+.035;
 g.position.y+=top-original;
 const points=[];
 corners.forEach(([x,z],i)=>points.push(x,sampled[i]-top-.115,z,x,.048,z));
 const faces=[0,1,2,2,1,3,2,3,4,4,3,5,4,5,6,6,5,7,6,7,0,0,7,1,1,5,3,1,7,5];
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(points,3));geo.setIndex(faces);geo.computeVertexNormals();
 const stone=new T.Mesh(geo,printCard(0x82786d));stone.name="terrain-fitted-footing";g.add(stone);
 g.userData.waterfrontGrounded=true;
 const lip=inkBox(g,0,.040,0,w+.33,.056,d+.28,0xa1927b);lip.material=printCard(0xa1927b);
 return stone;
}
// Fill the rear slope before the horizon, with small villages breaking up
// the overlapping canopy. All additions stay outside the navigable lagoon.
function fillShore(p,bank){
 const cover=group(p,0,0,0),occupied=[];
 cover.name="wooded-shore-cover";
 for(const o of p.children){
  if(o===cover)continue;
  o.traverse(g=>{
   if(!g.userData.waterfrontGrounded&&g.userData.facet!=="painted-foliage")return;
   const {x,z}=g.getWorldPosition(new T.Vector3());
   occupied.push({x,z,r:g.userData.waterfrontGrounded?2.35:.92});
  });
 }
 const room=(x,z,r)=>occupied.every(o=>(x-o.x)**2+(z-o.z)**2>(r+o.r)**2);
 const palette=[0xd2b294,0xc1ad90,0xb4b099,0x9caa98,0xc2a08f];
 for(let i=0;i<12;i++){
  const center=(i+.46)*Math.PI/6;
  for(let j=0;j<4;j++){
   const a=center+(j-1.5)*.052+(random(i,j+90)-.5)*.020;
   const r=7.25+random(i,j+95)*2.8+(j%2)*4.65;
   const w=1.78+random(i,j+102)*.66,d=1.46+random(i,j+111)*.52;
   const extent=Math.hypot(w+.58,d+.92)*.5;
   const site=[r,r+3.6,r+7.2].map(offset=>shorePoint(a,offset)).find(([x,z])=>room(x,z,extent));
   if(!site)continue;
   const [x,z]=site;
   const home=machiya(cover,x,z,w,d,1.25+random(i,j+119)*.54,palette[(i+j*2)%palette.length],3);
   home.rotation.y=Math.atan2(-x,coastMidZ-z)+(random(i,j+128)-.5)*.24;
   anchorWaterfront(home,bank,w,d);
   occupied.push({x,z,r:extent});
  }
 }
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 for(let row=0;row<2;row++){
  const n=row?98:110;
  for(let i=0;i<n;i++){
   const a=(i+(row?.46:.16)+(random(i,row+136)-.5)*.73)*Math.PI*2/n;
   const [x,z]=shorePoint(a,(row?28:14.4)+random(i,row+141)*(row?8.5:9.8));
   const h=(row?4.5:3.5)+random(i,row+148)*3;
   if(!room(x,z,row?1.12:1.04))continue;
   ray.set(new T.Vector3(x,110,z),down);
   const hit=ray.intersectObject(bank,false)[0];
   if(!hit)continue;
   const y=hit.point.y-.09;
   const tint=[0x526c58,0x476451,0x607258,0x3f5c50,0x577061][(i+row*2)%5];
   if(!row&&(i%28===6||i%28===7||i%28===8))cherry(cover,x,y,z,h*.86,i+1700);
   else if(i%3===1)broadleaf(cover,x,y,z,h,tint,row);
   else pine(cover,x,y,z,h,tint);
   occupied.push({x,z,r:.96});
  }
 }
}
export function distantShore(p){
 const n=144,step=Math.PI*2/n,bank=bankStrip(p,n,step);bank.updateWorldMatrix(true,false);
 for(let i=0;i<n;i++){
  const a=i*step+(random(i,3)-.5)*step*.7;
  for(let k=0;k<2;k++){
   const deep=k===1,offset=(deep?12:3.5)+random(i,k+4)*(deep?11:2.4);
   const angle=a+(deep?.006:0),[x,z]=shorePoint(angle,offset);
   const y=bankHeight(angle,offset)-.035;
   const h=(deep?2.4:1.7)+random(i,k+10)*(deep?3.6:2.75);
   if(!deep&&(i%13===0||i%13===1)&&i%3===1){const o=machiya(p,x,z,1.55,1.28,1.32,0xb49b8b,3);o.position.y=y;anchorWaterfront(o,bank,1.55,1.28);continue}
   const col=[0x3e6150,0x50654e,0x3b574e,0x617458,0x526951][i%5];
   if(!deep&&((i>=23&&i<=29)||(i>=47&&i<=50)||(i>=100&&i<=104)))cherry(p,x,y,z,h*.93,i);
   else if(i%5===1||i%5===3)broadleaf(p,x,y,z,h,col,Number(i%5===3));
   else if(i%3===0)paintedTree(p,x,y,z,h,i);
   else pine(p,x,y,z,h,col);
   if(!deep&&i%2===0){const r=.9+random(i,6)*1.12, [bx,bz]=shorePoint(a,r);const stone=sphere(p,bx,bankHeight(a,r),bz,.24+random(i,11)*.65,0x696978);stone.scale.set(1.35,.53,.92)}
  }
 }
 // A few roofs behind the tree line retain the Japanese silhouette
 // without rebuilding a continuous paved waterfront edge.
 for(const side of [-1,1])for(let j=0;j<5;j++){
  const a=(j-2)*.34+(side===1?0:Math.PI),[x,z]=shorePoint(a,9.30);
  const inland=group(p,x,bankHeight(a,9.30),z);inland.rotation.y=-side*Math.PI*.5;
  const width=3.10+(j%3)*.56,depth=2.56+j%2*.31;
  const home=machiya(inland,-1.65,0,width,depth,1.59+(j%3)*.32,sandstone[(j+2)%5],3);
  anchorWaterfront(home,bank,width,depth);
  if(j%2===0){
   const watch=pagoda(inland,1.90,-.05,-.69,1.69,2.94+j%3*.36,beni,2);
   anchorWaterfront(watch,bank,1.78,1.50);
  }
 }
 fillShore(p,bank);
 // Boats tucked into the island apron, away from the approach lane.
 mooredBoat(p,-5.38,35.15,-1.28,.68);
 mooredBoat(p,21.1,23.4,1.44,.62);
 mooredBoat(p,19.91,-4.41,1.22,.58);
 const before=p.children.length;
 summit(p,-33,-95);
 const backdrop=p.children[before];
 backdrop.scale.set(1.08,.56,1);
 backdrop.position.set(-18,-.5,-3);
}
// A single batch of ink-colored petals. The ambient volume is fixed in
// world space; only its invisible, feathered edges wrap around the camera.
export function cherryFall(scene,land,{compact=false}={}){
 const crowns=[];
 land.updateWorldMatrix(true,true);
 land.traverse(o=>{
  if(!o.userData.petalHeight)return;
  crowns.push(o.localToWorld(new T.Vector3(0,o.userData.petalHeight,0)));
 });
 const span=38,half=span*.5,ambient=compact?92:148;
 const outline=new T.Shape();
 outline.moveTo(0,-.61);
 outline.bezierCurveTo(-.30,-.41,-.63,.09,-.42,.43);
 outline.bezierCurveTo(-.23,.65,-.06,.42,.01,.29);
 outline.bezierCurveTo(.13,.48,.32,.59,.45,.34);
 outline.bezierCurveTo(.56,.10,.30,-.41,0,-.61);
 const geometry=new T.ShapeGeometry(outline,5);
 const material=new T.MeshBasicMaterial({side:T.DoubleSide,fog:true});
 const petals=new T.InstancedMesh(geometry,material,ambient+crowns.length*2);
 petals.name="falling-cherry-petals";petals.frustumCulled=false;petals.visible=false;
 petals.instanceMatrix.setUsage(T.DynamicDrawUsage);
 const palette=[0xffc3d2,0xe998b0,0xffdcd9,0xf6a6bb].map(c=>new T.Color(c));
 const tint=new T.Color(),day=new T.Color(0xffffff),night=new T.Color(0xcaa7d4);
 const seeds=Array.from({length:petals.count},(_,i)=>{
  petals.setColorAt(i,palette[i%palette.length]);
  return [0,1,2,3,4,5].map(j=>random(i+230,j+19));
 });
 scene.add(petals);
 const pose=new T.Object3D();
 const fract=x=>x-Math.floor(x),smooth=T.MathUtils.smoothstep;
 const wrap=(value,center)=>center+(fract((value-center)/span+.5)-.5)*span;
 function update(time,eye,visible,daylight){
  petals.visible=visible;if(!visible)return;
  material.color.copy(tint.copy(night).lerp(day,daylight));
  for(let i=0;i<seeds.length;i++){
   const [a,b,c,d,e,f]=seeds[i];
   const period=8+a*8, age=fract(c+time/period);
   const spin=time*(.85+e*1.1)+a*6.283;
   const crown=i<ambient?null:crowns[Math.floor((i-ambient)/2)];
   let x,y,z,edge=1;
   if(crown){
    x=crown.x+(b-.5)*1.7+age*(2+f*2)+Math.sin(spin)*.31;
    y=crown.y+(.4-d*.82)-age*(1.65+b*2);
    z=crown.z+(e-.5)*2.15+Math.cos(spin*.74)*.49;
   }else{
    x=wrap(a*span+time*(.22+b*.31)+Math.sin(spin*.72)*.62,eye.x);
    z=wrap(b*span+time*(.04+d*.18)+Math.cos(spin*.59)*.57,eye.z);
    y=.38+(1-age)*(5+f*4.5);
    const dist=Math.max(Math.abs(x-eye.x),Math.abs(z-eye.z));
    edge=1-smooth(dist,half-3.1,half);
   }
   const near=smooth(Math.hypot(x-eye.x,y-eye.y,z-eye.z),2.55,4.75);
   const life=smooth(age,0,.12)*(1-smooth(age,.82,1));
   const size=(.126+.112*d)*near*life*edge;
   pose.position.set(x,y,z);
   pose.rotation.set(spin*.77+e,spin*.44+d*5,spin*.63);
   pose.scale.set(size,size, size);pose.updateMatrix();
   petals.setMatrixAt(i,pose.matrix);
  }
  petals.instanceMatrix.needsUpdate=true;
 }
 return {object:petals,update};
}
// Low-poly wildlife lives in its own small animation group. It does not
// take part in docking, routing or boat collision.
export function harborWildlife(scene,surfaceHeight){
 const wildlife=group(scene);wildlife.name="harbor-wildlife";
 const ellipsoid=(g,x,y,z,sx,sy,sz,color)=>{
  const o=mesh(g,new T.SphereGeometry(1,12,8),color,x,y,z);
  o.scale.set(sx,sy,sz);return o;
 };
 function mallard(i){
  const bird=group(wildlife);bird.name="mallard-"+(i+1);
  const hen=i%3===2;
  const body=hen?0xa57b55:0xb3a297,wing=hen?0x8d674e:0x877c80;
  ellipsoid(bird,0,.16,0,.39,.27,.61,body);
  const tail=ellipsoid(bird,0,.28,-.46,.22,.12,.28,wing);tail.rotation.x=.31;
  for(const side of [-1,1]){
   ellipsoid(bird,side*.265,.235,-.09,.15,.14,.40,wing);
   ellipsoid(bird,side*.378,.245,-.09,.028,.052,.21,0x556a86);
  }
  ellipsoid(bird,0,.315,.315,.255,.235,.25,hen?0x775747:0x64474e);
  ellipsoid(bird,0,.43,.45,.145,.142,.15,0xf1ddbd);
  ellipsoid(bird,0,.565,.50,.205,.215,.235,hen?0xa88058:0x3d765a);
  ellipsoid(bird,0,.51,.743,.139,.066,.195,0xe5ab4c);
  for(const side of [-1,1])ellipsoid(bird,side*.17,.622,.594,.032,.041,.04,0x201d2a);
  batchStatic(bird);
  bird.scale.setScalar(hen?.39:(i%3===0?.51:.46));
  return bird;
 }
 const flocks=[
  {x:8.35,z:33.6,rx:2.25,rz:3.05,pace:.32,phase:-.68},
  {x:-16.30,z:-32.5,rx:2.35,rz:2.73,pace:.268,phase:1.35},
  {x:18.30,z:44.10,rx:2.00,rz:2.15,pace:.290,phase:2.44}
 ];
 const ducks=Array.from({length:flocks.length*3},(_,i)=>mallard(i));
 function update(time,visible=true,animated=true){
  wildlife.visible=visible;if(!visible)return;
  const t=animated?time:0;
  ducks.forEach((bird,i)=>{
   const f=flocks[Math.floor(i/3)],a=t*f.pace+f.phase-(i%3)*.79;
   const x=f.x+Math.cos(a)*f.rx,z=f.z+Math.sin(a)*f.rz;
   bird.position.set(x,surfaceHeight(x,z,t)+.045,z);
   bird.rotation.set(Math.sin(t*1.6+i)*.045,Math.atan2(-Math.sin(a)*f.rx,Math.cos(a)*f.rz),Math.sin(t*1.35+i)*.056);
  });
 }
 return {object:wildlife,update};
}

// Open clinker hull: paired inner/outer rings are actual surfaces, so the
// wooden benches and ribs remain legible as the camera circles the boat.
function riverHull(p,main=false){
 const n=40, shell=[[],[],[],[],[],[]], floor=.09;
 for(let j=0;j<n;j++){
  const a=j/n*Math.PI*2, sn=Math.sin(a),cs=Math.cos(a);
  const taper=main?.825-.18*cs+.067*Math.sin(2*a)**2:.82-.13*cs+.08*Math.sin(2*a)**2;
  const x=sn*taper,z=cs*(cs>0?1.80:1.47);
  const sheer=main?.423+.27*Math.max(0,cs)**6+.078*Math.max(0,-cs)**4:.43+.19*Math.max(0,cs)**4+.047*Math.max(0,-cs)**2;
  shell[0].push(new T.Vector3(x*.62,floor-.13,z*.84));
  shell[1].push(new T.Vector3(x*.90,sheer-.17,z*.98));
  shell[2].push(new T.Vector3(x,sheer,z));
  shell[3].push(new T.Vector3(x*.94,sheer+.008,z*.967));
  shell[4].push(new T.Vector3(x*.60,floor+.14,z*.79));
  shell[5].push(new T.Vector3(x*.55,floor+.10,z*.75));
 }
 const paint=main?[0x765b4d,0x9b734e,0xd1a06d,0x8a6c58,0xb27f55]:[0x583e47,0x73484a,0xbe8a66,0x634344,0x805a4d];
 for(let ring=0;ring<5;ring++){
  const pos=[],idx=[];
  for(let i=0;i<n;i++){
   pos.push(...shell[ring][i].toArray(),...shell[ring+1][i].toArray());
   const k=i*2,next=((i+1)%n)*2;idx.push(k,k+1,next,k+1,next+1,next);
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
  const o=mesh(p,geo,paint[ring],0,0,0);
  o.material=hullMaterial(paint[ring]);
 }
 rounded(p,0,.13,-.025,.9,.09,2.35,0x765039,.033);
 for(let j=0;j<7;j++){
  const z=-1.18+j*.36,w=.49+.59*Math.sqrt(Math.max(0,1-(z/1.56)**2));
  rounded(p,0,.212,z,w,.052,.070,j%2?0xc28b58:0x976144,.016);
  if(!main)for(const side of [-1,1])bough(p,[side*w*.49,.218,z],[side*(w*.50+.10),.396,z],.035,0xc69565);
 }
 for(const z of (main?[]:[-.83,.36,.89])){
  const w=z>.8?.91:1.07;
  rounded(p,0,.396,z,w,.063,.22,0xad774e,.022);
  box(p,0,.431,z,w*.93,.014,.037,0xdfa474);
 }
 return p;
}
const hullPaint=new Map();
function hullMaterial(c){
 if(!hullPaint.has(c))hullPaint.set(c,celPaint(new T.MeshLambertMaterial({color:c,side:T.DoubleSide})));
 return hullPaint.get(c);
}
function mooredBoat(p,x,z,heading,scale=1){
 const b=group(p,x,.02,z);b.rotation.y=heading;b.scale.setScalar(scale);b.userData.facet="moored-boat";
 riverHull(b);
 bough(b,[0,.41,.75],[.83,.35,-.72],.025,0xe3a56f);
 return b;
}
// Fill the hull between port and starboard with an opaque longitudinal strip.
function runaboutSurface(parent,name,sections,color,faceUp=true){
 const xyz=[],indices=[];
 for(const [port,starboard] of sections)xyz.push(...port,...starboard);
 for(let i=0;i<sections.length-1;i++){
  const a=i*2;
  if(faceUp)indices.push(a,a+2,a+1,a+1,a+2,a+3);
  else indices.push(a,a+1,a+2,a+1,a+3,a+2);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const surface=new T.Mesh(geometry,hullMaterial(color));surface.name=name;parent.add(surface);
 return surface;
}
// Companion to the islands' printed planes, kept local to the hero boat so
// the rest of the coast and its original materials do not change.
const runaboutPrint=new Map();
function runaboutPrintMaterial(col,side=T.FrontSide){
 const key=col+":"+side;
 if(!runaboutPrint.has(key)){
  const mat=new T.MeshLambertMaterial({color:col,side});
  mat.userData.runaboutPrint=true;
  mat.onBeforeCompile=shader=>{
   shader.vertexShader="varying vec3 platePosition;\n"+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace("#include <project_vertex>",`
    platePosition=transformed;
    #include <project_vertex>
   `);
   shader.fragmentShader="varying vec3 platePosition;\n"+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
    vec3 keyLight=normalize(mat3(viewMatrix)*vec3(-.56,.65,.40));
    float light=dot(normal,keyLight);
    float blocks=.68+.22*smoothstep(-.14,-.065,light)+.22*smoothstep(.43,.485,light);
    float roll=abs(dot(normal,normalize(vViewPosition)));
    float endInk=(1.-smoothstep(.10,.34,roll))*.22;
    // Soft offsets like two overlapping ink passes, not noisy screen hatching.
    float plate=sin(dot(platePosition,vec3(4.3,6.4,4.7))+.5*sin(platePosition.z*6.8));
    vec3 shade=mix(vec3(.86,.85,.98),vec3(1.16,1.07,.85),smoothstep(-.19,.50,light));
    vec3 printed=mix(outgoingLight,diffuseColor.rgb,.18);
    printed*=shade*blocks*(.975+.028*smoothstep(-.1,.36,plate));
    outgoingLight=mix(printed,vec3(.051,.035,.052),endInk);
    #include <opaque_fragment>
   `);
  };
  mat.customProgramCacheKey=()=>"runabout-illustrated-flat-ink-v1";
  runaboutPrint.set(key,mat);
 }
 return runaboutPrint.get(key);
}
function printRunabout(o,col,side=T.FrontSide){
 o.material=runaboutPrintMaterial(col,side);return o;
}
// The architectural stroke technique: authored, depth-tested contours over
// the surfaces, with no edge filter and no strokes crossing the glass.
function runaboutStrokes(p,name,paths,color,opacity=.73){
 const pos=[];
 for(const path of paths)for(let i=1;i<path.length;i++)pos.push(...path[i-1],...path[i]);
 const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 const stamp=new T.LineSegments(geo,new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}));
 stamp.name=name;stamp.userData.batchBoundary=true;stamp.userData.runaboutInk=true;
 p.add(stamp);return stamp;
}
function retroRunabout(b,{milk=0xead8b5,wine=0x8e474b,wineDark=0x603d4a,board=0x946449}={}){
 const chrome=0xc6c8bc,dark=0x454a54;
 // Hard-chine inboard shape: broad square tail, flatter deck, long knife bow.
 const outline=new T.CatmullRomCurve3([
  new T.Vector3(.645,.373,-1.47),new T.Vector3(.773,.395,-1.14),
  new T.Vector3(.794,.407,-.56),new T.Vector3(.766,.429,.12),
  new T.Vector3(.659,.463,.789),new T.Vector3(.419,.524,1.40),
  new T.Vector3(.0,.613,1.94)
 ],false,"centripetal");
 const stations=Array.from({length:43},(_,i)=>outline.getPoint(i/42));
 const bands=[
  [.55,-.195,wineDark],[.73,-.126,wineDark],[.93,-.034,wine],[.975,.007,wine],
  [1,.036,0xce977d],[1,.049,chrome],[.993,.072,milk],[.965,.087,board]
 ];
 const at=(p,level,s)=>{const [w,d]=bands[level];return [p.x*w*s,d+p.y,zAt(p,level)]};
 function zAt(p,level){return p.z+(level<4?(-Math.sign(p.z))*(4-level)*.032:0)}
 for(let k=0;k<bands.length-1;k++){
  const xyz=[],idx=[],col=bands[k][2];
  for(const side of [-1,1]){
   const start=xyz.length/3;
   for(let j=0;j<stations.length;j++){
    xyz.push(...at(stations[j],k,side),...at(stations[j],k+1,side));
    if(j<stations.length-1){const a=start+j*2;idx.push(a,a+1,a+2,a+2,a+1,a+3)}
   }
  }
  const a=xyz.length/3,stern=stations[0];
  xyz.push(...at(stern,k,-1),...at(stern,k+1,-1),...at(stern,k,1),...at(stern,k+1,1));
  idx.push(a,a+1,a+2,a+2,a+1,a+3);
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(xyz,3));geo.setIndex(idx);geo.computeVertexNormals();
  b.add(new T.Mesh(geo,runaboutPrintMaterial(col,T.DoubleSide)));
 }
 const lines=[],rail=[];
 for(const side of [-1,1]){
  rail.push(stations.map(p=>[side*(p.x+.004),p.y+.040,p.z]));
  lines.push(stations.map(p=>{
   const [x,y,z]=at(p,2,side);return [x+side*.007,y+.004,z];
  }));
  for(const j of [4,5,6,8,9,33,34,36]){
   const p=stations[j],q=stations[j+1],a=at(p,2,side),m=at(q,2,side),n=at(q,3,side);
   lines.push([[a[0]+side*.008,a[1]+.002,a[2]],[side*.010+T.MathUtils.lerp(m[0],n[0],.63),T.MathUtils.lerp(m[1],n[1],.63),m[2]]]);
  }
 }
 runaboutStrokes(b,"runabout-authored-chine-ink",lines,0x483442,.65);
 runaboutStrokes(b,"runabout-authored-sheer-ink",rail,0x5c3b45,.69);
 // Close the keel, then fit the cockpit sole into the hull at its inside edges.
 runaboutSurface(b,"closed-runabout-keel",stations.map(p=>[at(p,0,-1),at(p,0,1)]),wineDark,false);
 const cockpit=group(b);cockpit.name="watertight-cockpit";cockpit.userData.batchBoundary=true;
 const deck=stations.filter(p=>p.z>=-1.23&&p.z<=.70).map(p=>{
  const y=.366+.025*T.MathUtils.smoothstep(Math.abs(p.z+.21),.29,1.04);
  const upper=bands.findIndex(([,dy])=>p.y+dy>=y);
  const walls=[-1,1].map(side=>{
   const low=at(p,upper-1,side),high=at(p,upper,side),u=(y-low[1])/(high[1]-low[1]);
   return low.map((v,i)=>T.MathUtils.lerp(v,high[i],u));
  });
  return walls;
 });
 printRunabout(runaboutSurface(cockpit,"solid-cockpit-sole",deck,0x805743),0x805743,T.DoubleSide);
 // Longitudinal inlay gives the floor a clear wood read without open seams.
 for(const x of [-.31,-.155,0,.155,.31]){
  runaboutSurface(cockpit,"teak-floor-inlay",deck.map(([a,b])=>[
   [x-.004,a[1]+.003,a[2]],[x+.004,b[1]+.003,b[2]],
  ]),0xbd9065);
 }
 // Cabin is absent: two mahogany-covered engine and bow decks frame the
 // small cockpit. The prop is below the hull, rather than an outboard block.
 const fore=new T.Shape().moveTo(-.632,.49).quadraticCurveTo(-.55,1.315,0,1.89)
   .quadraticCurveTo(.55,1.315,.632,.49).quadraticCurveTo(0,.444,-.632,.49);
 const cap=new T.ExtrudeGeometry(fore,{depth:.037,bevelEnabled:true,bevelSegments:3,bevelThickness:.020,bevelSize:.023,curveSegments:20});
 cap.rotateX(-Math.PI*.5);cap.rotateY(Math.PI);
 printRunabout(mesh(b,cap,board,0,.468,.005),board).rotation.x=-.089;
 for(const x of [-.243,-.123,0,.123,.243]){
  const end=1.76-Math.abs(x)*1.41;
  bough(b,[x,.530+.62*.089,.59],[x*.87,.527+end*.089,end],.0065,0xe7be87);
 }
 // Sparse inlay curves, arranged like the illustrated roof strokes.
 const forehead=[];
 for(const side of [-1,1])for(const z of [.77,1.03,1.23]){
  const x=side*(.43-(z-.77)*.29),surface=z=>.527+z*.089;
  forehead.push([[x,surface(z)+.006,z],[x*.93,surface(z+.09)+.006,z+.09],[x*.74,surface(z+.17)+.006,z+.17]]);
 }
 runaboutStrokes(b,"runabout-drawn-teak-grain",forehead,0xe7bc86,.60);
 const aft=printRunabout(rounded(b,0,.442,-1.143,1.356,.122,.678,board,.033),board);aft.rotation.x=-.021;
 printRunabout(rounded(b,0,.511,-1.128,1.131,.038,.482,0xa97152,.018),0xa97152);
 for(let j=-3;j<=3;j++){
  const x=j*.149;
  rounded(b,x,.530,-1.131,.012,.010,.462,0xe8bd88,.004);
 }
 for(const side of [-1,1]){
  rounded(b,side*.597,.533,-1.318,.144,.036,.088,chrome,.013);
  rounded(b,side*.645,.342,-1.465,.120,.076,.047,chrome,.022);
  const lamp=side>0?0x8fd2b2:0xf28a77;
  luminous(rounded(b,side*.46,.604,.913,.07,.045,.094,lamp,.015),lamp);
 }
 // Almond-ivory seats, a dash with a small three-dial cluster, and split glass.
 printRunabout(rounded(b,0,.422,-.621,1.128,.135,.325,milk,.058),milk);
 const seat=printRunabout(rounded(b,0,.582,-.752,1.15,.263,.105,0xe1c79f,.050),0xe1c79f);seat.rotation.x=-.14;
 for(let j=-2;j<=2;j++)rounded(b,j*.183,.592,-.805,.010,.204,.015,0xbda07f,.004);
 rounded(b,0,.573,.395,.728,.140,.243,wineDark,.045);
 rounded(b,0,.662,.361,.72,.067,.222,board,.023);
 for(let j=-1;j<=1;j++){
  const ring=cyl(b,j*.14,.650,.244,.031,.031,.018,chrome,14);ring.rotation.x=Math.PI/2;
  const dial=cyl(b,j*.14,.652,.232,.021,.021,.012,dark,14);dial.rotation.x=Math.PI/2;
 }
 const wheel=useSoft(mesh(b,new T.TorusGeometry(.133,.016,9,28),0x563d47,0,.782,.158),0x563d47);
 wheel.rotation.x=-.28;
 for(let j=0;j<3;j++){
  const a=j*2*Math.PI/3;
  const spoke=box(b,.050*Math.cos(a),.782+.050*Math.sin(a),.151,.113,.015,.014,chrome);spoke.rotation.z=a;
 }
 const panes=[],indices=[],top=[];
 for(let j=0;j<=20;j++){
  const x=(j/20-.5)*1.28,side=Math.abs(x/.64);
  const y=.87-.127*side,z=.49-.277*side**1.27;
  panes.push(x,.568,z,x*.97,y,z-.141);top.push([x*.97,y,z-.141]);
  if(j<20){const n=j*2;indices.push(n,n+1,n+2,n+2,n+1,n+3);}
 }
 const glass=new T.BufferGeometry();glass.setAttribute("position",new T.Float32BufferAttribute(panes,3));glass.setIndex(indices);glass.computeVertexNormals();
 const screen=new T.Mesh(glass,new T.MeshLambertMaterial({color:0xabc9cf,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide}));
 screen.name="split-chrome-windscreen";b.add(screen);
 for(let j=0;j<top.length-1;j++)bough(b,top[j],top[j+1],.011,chrome);
 for(const j of [0,10,20])bough(b,[panes[j*6],panes[j*6+1],panes[j*6+2]],top[j],.017,chrome);
 // Thin chrome rub rail, broad transom badge and slatted stern step.
 for(const side of [-1,1]){
  const rub=new T.CatmullRomCurve3(stations.filter((_,j)=>j%3===0).map(p=>new T.Vector3(p.x*side,p.y+.052,p.z)));
  useSoft(mesh(b,new T.TubeGeometry(rub,34,.013,5,false),chrome,0,0,0),chrome);
 }
 rounded(b,0,.316,-1.492,.584,.067,.036,0xe1c69c,.022);
 for(let j=-1;j<=1;j++){
  const mark=box(b,j*.064,.319,-1.514,.032,.032,.013,wine);mark.rotation.z=Math.PI/4;
 }

}
function mountSternHardware(b){
 const stern=group(b,0,0,0);stern.name="fitted-stern-hardware";
 const chrome=0x9c9990,dark=0x454a54,teak=0x946449;
 // Mount the swim step into the transom, not out past its curved underside.
 const crossbar=rounded(stern,0,.251,-1.439,.68,.055,.108,chrome,.014);
 const rails=group(stern,0,0,0);rails.name="stern-platform-braces";
 for(const x of [-.235,.235]){
  bough(rails,[x,.266,-1.385],[x,.209,-1.61],.035,chrome);
  bough(rails,[x,.195,-1.387],[x,.198,-1.568],.022,dark);
 }
 for(let j=0;j<3;j++)rounded(rails,0,.224,-1.481-j*.062,.714-j*.046,.039,.062,teak,.009);
 // One solid inboard drive fairing with an upper flange inside the hull.
 const drive=group(stern,0,0,0);drive.name="inboard-drive-mount";
 rounded(drive,0,.222,-1.377,.199,.067,.159,dark,.025);
 const profile=new T.Shape().moveTo(-1.32,.253).lineTo(-1.433,.253)
  .quadraticCurveTo(-1.440,.12,-1.513,.018).quadraticCurveTo(-1.509,-.012,-1.469,-.010)
  .lineTo(-1.407,.028).quadraticCurveTo(-1.359,.106,-1.32,.253);
 const fin=new T.ExtrudeGeometry(profile,{depth:.105,bevelEnabled:true,bevelSize:.013,bevelThickness:.01,bevelSegments:2,curveSegments:9});
 fin.rotateY(-Math.PI*.5);
 useSoft(mesh(drive,fin,dark,.0525,0,0),dark);
 rounded(drive,0,.013,-1.489,.133,.088,.119,0x545a61,.027);
 for(const part of [rails,drive])batchStatic(part);
 return stern;
}
function sculptedDriverShape(p,profile,col,x,y,z,sides=20){
 const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),sides);
 return printRunabout(mesh(p,g,col,x,y,z),col);
}
function driverOval(p,x,y,z,xr,yr,zr,col){
 const o=printRunabout(mesh(p,new T.SphereGeometry(1,16,10),col,x,y,z),col);
 o.scale.set(xr,yr,zr);return o;
}
function driverSleeve(parent,side,color){
 const rings=12,sides=12,indices=[];
 const geometry=new T.BufferGeometry();
 const position=new T.BufferAttribute(new Float32Array((rings+1)*sides*3),3).setUsage(T.DynamicDrawUsage);
 const normal=new T.BufferAttribute(new Float32Array(position.count*3),3).setUsage(T.DynamicDrawUsage);
 for(let j=0;j<rings;j++)for(let i=0;i<sides;i++){
  const a=j*sides+i,n=j*sides+(i+1)%sides,b=a+sides;
  indices.push(a,n,b,n,n+sides,b);
 }
 geometry.setIndex(indices);geometry.setAttribute("position",position);geometry.setAttribute("normal",normal);
 geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.38,.16),.63);
 const sleeve=printRunabout(mesh(parent,geometry,color,0,0,0),color);
 sleeve.name=side<0?"driver-port-sleeve":"driver-starboard-sleeve";
 sleeve.userData.ringSize=sides;
 const shoulder=new T.Vector3(side*.174,.145,.053),wrist=new T.Vector3(side*.108,.31,.385);
 const from=new T.Vector3(),elbow=new T.Vector3(),p=new T.Vector3(),tangent=new T.Vector3();
 const across=new T.Vector3(),around=new T.Vector3(),rawNormal=new T.Vector3();
 const cos=Array.from({length:sides},(_,i)=>Math.cos(i/sides*Math.PI*2));
 const sin=Array.from({length:sides},(_,i)=>Math.sin(i/sides*Math.PI*2));
 function pose(body,steer,breath){
  from.copy(shoulder).applyQuaternion(body.quaternion).add(body.position);
  elbow.lerpVectors(from,wrist,.53);
  elbow.x+=side*(.083+.016*side*steer);
  elbow.y-=.076+.006*breath;
  elbow.z+=.018;
  for(let j=0;j<=rings;j++){
   const t=j/rings,u=1-t;
   p.copy(from).multiplyScalar(u*u).addScaledVector(elbow,2*u*t).addScaledVector(wrist,t*t);
   tangent.copy(elbow).sub(from).multiplyScalar(u).addScaledVector(wrist,t).addScaledVector(elbow,-t).normalize();
   across.set(1,0,0).addScaledVector(tangent,-tangent.x).normalize();
   around.crossVectors(tangent,across).normalize();
   const r=T.MathUtils.lerp(.074,.041,t)+Math.sin(t*Math.PI)*.003;
   for(let i=0;i<sides;i++){
    const k=j*sides+i,c=cos[i],s=sin[i];
    position.setXYZ(k,p.x+r*(c*across.x+.84*s*around.x),p.y+r*(c*across.y+.84*s*around.y),p.z+r*(c*across.z+.84*s*around.z));
    rawNormal.copy(across).multiplyScalar(c).addScaledVector(around,s/.84).normalize();
    normal.setXYZ(k,rawNormal.x,rawNormal.y,rawNormal.z);
   }
  }
  position.needsUpdate=true;normal.needsUpdate=true;
 }
 return {pose};
}
export function boat(scene){
 const b=group(scene);b.userData.facet="burgundy-inboard-runabout";
 retroRunabout(b);
 const coat=0xa85c43,collar=0xc58d5d,skin=0xc89976;
 // Rounded tailoring, articulated fabric and the same saffron outfit/hat.
 const driver=group(b,0,.52,-.26);driver.userData.facet="original-saffron-driver";driver.userData.batchBoundary=true;
 rounded(driver,0,.035,-.03,.47,.10,.46,0x463f52,.035);
 rounded(driver,0,.171,-.24,.49,.33,.075,0x4e495b,.034);
 for(const k of [-1,1]){
  const thigh=driverOval(driver,k*.121,.177,.135,.103,.097,.210,0x30425b);thigh.rotation.x=.105;
  driverOval(driver,k*.12,.136,.266,.085,.089,.134,0x30425b);
  driverOval(driver,k*.12,.099,.326,.078,.058,.139,0x25384f);
 }
 const body=group(driver,0,.24,-.11);body.name="driver-torso-pivot";body.userData.batchBoundary=true;
 const torso=sculptedDriverShape(body,[
  [0,-.125],[.102,-.125],[.142,-.107],[.156,-.073],[.163,-.01],
  [.178,.061],[.188,.122],[.186,.171],[.166,.203],[.129,.226],[.08,.238],[0,.238],
 ],coat,0,.065,.079);
 torso.scale.z=.67;torso.rotation.x=.09;
 const seamAt=(a,r,y)=>new T.Vector3(Math.sin(a)*r,y,Math.cos(a)*r).multiply(torso.scale).applyEuler(torso.rotation).add(torso.position).toArray();
 const jacketYoke=[Array.from({length:15},(_,i)=>seamAt(2.25+i/14*1.78,.189,.185-.06*Math.sin(i/14*Math.PI)))];
 for(const k of [-1,1]){
  jacketYoke.push([[.175,.129],[.172,.065],[.158,-.018],[.147,-.072]].map(([r,y])=>seamAt(Math.PI+k*1.05,r+.006,y)));
 }
 runaboutStrokes(body,"sailor-drawn-jacket-seams",jacketYoke,0x633a47,.82);
 const lapel=useSoft(mesh(body,new T.TorusGeometry(.085,.020,8,24),collar,0,.298,.067),collar);
 lapel.rotation.x=Math.PI*.5-.1;lapel.scale.set(1.19,1.03,1);
 driverOval(body,0,.344,.085,.071,.060,.069,skin);
 const look=group(body,0,.383,.085);look.name="driver-head-pivot";look.userData.batchBoundary=true;
 driverOval(look,0,.085,.017,.145,.156,.139,0xc89674);
 driverOval(look,0,.117,-.034,.151,.129,.106,0x3b3541);
 for(const k of [-1,1]){
  driverOval(look,k*.138,.069,.018,.025,.038,.025,skin);
  driverOval(look,k*.043,.087,.151,.008,.011,.004,0x46373a);
 }
 driverOval(look,0,.068,.150,.027,.028,.031,skin);
 const brim=sculptedDriverShape(look,[
  [0,-.015],[.139,-.017],[.203,-.018],[.221,-.011],[.224,0],
  [.218,.008],[.193,.013],[.145,.018],[0,.018],
 ],0xcead74,0,.181,-.032);
 brim.scale.z=1.11;brim.rotation.z=.04;
 const crown=sculptedDriverShape(look,[
  [0,-.040],[.159,-.040],[.160,-.024],[.153,-.007],[.140,.025],
  [.121,.055],[.093,.067],[0,.067],
 ],0xc8a16b,0,.229,-.031);
 crown.scale.z=1.04;crown.rotation.z=.035;
 const hatBand=sculptedDriverShape(look,[
  [.157,-.011],[.163,-.008],[.161,.009],[.155,.013],
 ],0x72544c,0,.199,-.031);
 hatBand.scale.z=1.04;hatBand.rotation.z=.035;
 const hatStroke=Array.from({length:37},(_,i)=>{
  const a=i/36*Math.PI*2;
  return new T.Vector3(Math.cos(a)*.223,-.008,Math.sin(a)*.223).multiply(brim.scale).applyEuler(brim.rotation).add(brim.position).toArray();
 });
 runaboutStrokes(look,"sailor-drawn-hat-brim",[hatStroke],0x5b424b,.77);
 const arms=group(driver);arms.name="driver-anchored-sleeves";arms.userData.batchBoundary=true;
 const sleeves=[-1,1].map(k=>{
  const hand=driverOval(driver,k*.108,.31,.406,.052,.043,.066,skin);
  hand.rotation.y=-k*.29;hand.rotation.z=k*.14;
  driverOval(driver,k*.078,.329,.420,.024,.023,.034,skin);
  return driverSleeve(arms,k,coat);
 });
 const restY=body.position.y;
 b.userData.updateDriver=(time,{reduced=false,speed=0,turnRate=0}={})=>{
  const t=Number.isFinite(time)?time:0;
  const steering=reduced?0:T.MathUtils.clamp(turnRate/2.23,-1,1);
  const pace=reduced?0:Math.min(1,Math.abs(speed)/16);
  const idle=reduced?0:Math.sin(t*1.62)*.84+Math.sin(t*2.4+.43)*.16;
  const sway=reduced?0:Math.sin(t*.93+.43);
  const lookAhead=reduced?0:Math.sin(t*.37+.75);
  body.position.y=restY+idle*.012;
  body.rotation.set(idle*.027+pace*.014,sway*.017+steering*.039,sway*.021-steering*.080);
  look.rotation.set(-idle*.028+lookAhead*.015,steering*.135+lookAhead*.058+sway*.021,steering*.022-sway*.019);
  for(const sleeve of sleeves)sleeve.pose(body,steering,idle);
 };
 b.userData.updateDriver(0,{reduced:true});
 batchStatic(look);batchStatic(body);batchStatic(driver);
 batchStatic(b);
 mountSternHardware(b);
 return b;
}
// This cutaway stays attached to its island, under the sailing camera.
function casinoFoldout(town,hall){
 const {roof,walls}=hall.foldout;
 const focus=group(town,hall.position.x,.88,hall.position.z+.14);
 const wood=0xa57858,trim=0xe9bd81,plum=0x563d5c,carpet=0x963f53,base=0x463244;
 let interior,props=[];
 const step=(a,b,u)=>{u=T.MathUtils.clamp((u-a)/(b-a),0,1);return u*u*(3-2*u)};
 function furnish(){
  if(interior)return props;
  interior=group(hall);interior.visible=false;
  const stage=group(interior);
  inkBox(stage,0,.516,-.017,6.02,.098,3.02,base);
  box(stage,0,.552,-.017,5.98,.046,2.99,wood);
  for(let row=0;row<10;row++){
   const z=(row-4.5)*.289;
   box(stage,0,.577,z,5.91,.008,.015,0x733f3b);
   for(let n=-2;n<=2;n++)box(stage,n*1.05+(row%2?.32:-.20),.577,z-.144,.014,.008,.275,0x733f3b);
  }
  inkBox(stage,0,.596,.15,2.14,.027,2.36,carpet);
  for(const x of [-.96,.96])box(stage,x,.615,.15,.028,.008,2.20,trim);
  for(const z of [-.89,1.19])box(stage,0,.615,z,1.90,.008,.028,trim);
  for(const z of [-.61,.06,.73]){
   const mark=box(stage,0,.617,z,.23,.008,.23,0xcd7b6c);mark.rotation.y=Math.PI/4;
  }
  inkBox(stage,0,.73,-1.27,1.74,.31,.29,base);
  inkBox(stage,0,.912,-1.27,1.84,.086,.36,trim);
  for(const x of [-.70,.70]){
   cyl(stage,x,1.01,-1.26,.09,.115,.13,plum,12);
   luminous(sphere(stage,x,1.14,-1.26,.113,0xffd895),0xffd895);
  }
  // Velvet banquettes and low planter rails dress the rear corners without hiding the exhibits.
  for(const side of [-1,1]){
   const x=side*2.15,z=-1.19;
   inkBox(stage,x,.74,z,1.17,.32,.43,base);
   inkBox(stage,x,.93,z+.059,1.14,.15,.33,plum);
   inkBox(stage,x,1.01,z-.171,1.11,.36,.14,carpet);
   for(const dx of [-.32,.32]){
    const cushion=box(stage,x+dx,1.045,z-.07,.21,.19,.13,0xc27868);cushion.rotation.z=dx*.62;
   }
   cyl(stage,side*2.81,.76,-1.25,.14,.109,.34,plum,10);
   for(let j=0;j<3;j++){
    const leaf=sphere(stage,side*2.81+(j-1)*.075,.99+(j%2)*.07,-1.25,.11,j%2?0x78a076:0x577758);
    leaf.scale.set(.72,1.39,.79);
   }
  }
  batchStatic(stage);
  // The porch wall becomes the second display row, keeping all six games in view.
  const positions=[[-3.02,-.52],[0,-.57],[3.02,-.52],[-2.68,1.79],[0,1.89],[2.68,1.79]];
  for(const [j,[x,z]] of positions.entries()){
   const obj=group(interior,x,.58,z);
   obj.scale.setScalar(j<3?1.14:1.02);obj.userData.exhibitIndex=j;
   const suitColor=[0x594a54,0x474956,0x4e5560,0x484e54,0x534e51,0x424d59][j];
   cyl(obj,0,.053,0,.48,.49,.106,base,24);
   const light=new T.Mesh(new T.TorusGeometry(.447,.018,7,28),
    new T.MeshBasicMaterial({color:0xd3d7df,transparent:true,opacity:.44,toneMapped:false}));
   light.position.y=.112;light.rotation.x=-Math.PI/2;obj.add(light);
   const setHighlighted=(active)=>{light.material.opacity=active?.96:.44;};
   cyl(obj,0,.226,0,.368,.405,.24,suitColor,16);
   cyl(obj,0,.355,0,.443,.446,.075,0x9ca2ad,24);
   cyl(obj,0,.394,0,.391,.391,.016,plum,24);
   addExhibit(obj,0,j,suitColor);
   const anchor=group(obj,0,.31,.45); // Badge sits on the plinth, not over the model.
   batchStatic(obj);props.push({object:obj,anchor,setHighlighted});
  }
  return props;
 }
 function prepare(){for(const wall of walls)batchStatic(wall);batchStatic(roof);batchStatic(hall);}
 function setOpen(u){
  const shrink=step(.015,.39,u);
  roof.visible=shrink<1;
  roof.scale.set(1-.28*shrink,1-.997*shrink,1-.28*shrink);
  roof.position.y=.48-.26*shrink;
  for(const wall of walls){
   const {axis,dir,start}=wall.userData.fold;
   wall.rotation[axis]=dir*Math.PI/2*step(start,.92,u);
  }
  if(interior){
   interior.visible=u>.19;
   for(const {object} of props){
    const reveal=step(.59,.95,u);
    object.visible=reveal>.01;
    object.position.y=.58-.81*(1-reveal);
   }
  }
 }
 return {walls,roof,focus,prepare,furnish,setOpen};
}
// Front-lit display objects have a decorated first-party matte. A selected
// portfolio thumbnail can later replace the matte without resizing the frame.
function studioExhibit(obj,index){
 const paper=0xece1cf,ink=0x334d58,warm=0xd9a97b;
 const accents=[0xac5471,0x659178,0xbe704f,0x696787,0x54898d,0xb27771];
 const title=["ticket","phone-wallet","editorial","web-screen","dashboard","print"][index],accent=accents[index];
 const [w,h]=[[1.14,.72],[.67,1.05],[.87,.94],[1.19,.75],[1.13,.82],[.86,.94]][index];
 const art=group(obj,0,.53+h*.46,-.018);art.name="studio-art-frame-"+title;art.rotation.x=-.34;
 if(index===0){
  rounded(art,-.062,-.045,-.028,w+.136,h+.115,.041,0xd48b93,.011).rotation.z=-.086;
  rounded(art,0,0,0,w+.117,h+.107,.053,paper,.015);
  for(const x of [-1,1])for(let j=0;j<5;j++)box(art,x*(w*.5+.038),(j-2)*h*.175,.032,.037,.021,.012,accent);
 }else if(index===1){
  rounded(art,0,0,0,w+.12,h+.18,.080,ink,.033);
  rounded(art,0,-h*.5-.045,.047,w*.32,.021,.010,0xa8b8aa,.004);
 }else{
  inkBox(art,0,0,0,w+.118,h+.108,.079,index%2?warm:ink);
  box(art,0,0,.050,w+.047,h+.043,.020,paper);
 }
 const fallback=group(art,0,0,.066);fallback.name="studio-decorated-matte";fallback.userData.batchBoundary=true;
 box(fallback,0,0,0,w,h,.014,index===1?0x355462:0xddd7c7);
 box(fallback,0,h*.35,.012,w*.85,h*.12,.012,accent);
 if(index===0){
  for(let j=0;j<14;j++)box(fallback,w*.24+j*.015,-h*.12,.014,.008,h*.34,.012,j%3?ink:accent);
  for(let j=0;j<4;j++)box(fallback,-w*.174,h*(.13-j*.11),.015,w*(.49-j*.048),.024,.013,accent);
 }else if(index===1){
  rounded(fallback,0,h*.092,.013,w*.85,h*.27,.026,accent,.011);
  for(let j=0;j<3;j++)box(fallback,-w*.11,-h*(.108+j*.094),.021,w*.59,.031,.013,0xc9d1c2);
 }else{
  const big=index===2||index===5;
  box(fallback,big?0:-w*.20,h*.012,.015,big?w*.85:w*.44,h*.41,.016,accent);
  for(let j=0;j<4;j++)box(fallback,big?-w*.084:w*.227,h*(big?-.257+j*.052:-.25+j*.107),.022,w*(big?.67-j*.042:.28-j*.018),.019,.014,j%2?accent:ink);
 }
 batchStatic(fallback);
 const material=new T.MeshBasicMaterial({toneMapped:false});
 const image=new T.Mesh(new T.PlaneGeometry(1,1),material);
 image.name="studio-photo-surface";image.position.z=.108;image.visible=false;image.userData.batchBoundary=true;
 art.add(image);
 function setArt(texture,aspect){
  if(!texture?.isTexture||!Number.isFinite(aspect)||aspect<=0)return false;
  const maxW=w*.978,maxH=h*.978,drawW=Math.min(maxW,maxH*aspect);
  image.scale.set(drawW,drawW/aspect,1);
  if(texture.colorSpace===T.NoColorSpace)texture.colorSpace=T.SRGBColorSpace;
  material.map=texture;material.needsUpdate=true;image.visible=true;fallback.visible=false;
  return true;
 }
 return {setArt,image};
}
function studioFoldout(town,house){
 const {roof,walls}=house.foldout;
 const focus=group(town,house.position.x,.84,house.position.z+.19);
 const dark=0x324d58,slate=0x68828a,clay=0xa28371,stone=0xe2d6ba,teak=0xb28c72;
 const pending=new Map();
 let gallery,props=[],activeCount=0,progress=0;
 const tween=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
 function furnish(count=6){
  activeCount=Math.max(0,Math.min(6,Math.floor(count)||0));
  if(gallery){setOpen(progress);return props.slice(0,activeCount);}
  gallery=group(house);gallery.name="design-studio-open-gallery";gallery.userData.batchBoundary=true;gallery.visible=false;
  const stage=group(gallery);
  inkBox(stage,0,.459,.02,5.74,.104,3.14,stone);
  for(let j=1;j<10;j++)box(stage,0,.515,-1.54+j*.314,5.68,.012,.016,0xc0a693);
  for(const x of [-2.59,2.59]){
   rounded(stage,x,.646,-.184,.27,.24,1.08,dark,.038);
   box(stage,x,.77,-.184,.25,.054,1.02,teak);
   for(let j=0;j<3;j++)sphere(stage,x,.92,j*.32-.48,.16,j%2?0x718c72:0x9aab8a).scale.set(.69,1.60,.72);
  }
  inkBox(stage,0,.529,-.021,5.07,.014,2.86,slate);
  inkBox(stage,0,.539,-.021,4.93,.011,2.73,0xcdbeaa);
  for(const x of [-2.09,2.09])inkBox(stage,x,.551,.026,.025,.011,2.54,slate);
  // Offset gallery rows let a dock-side camera see both the model and the image.
  inkBox(stage,.08,.79,-.884,5.60,.46,1.18,stone);
  inkBox(stage,.08,1.02,-.884,5.56,.025,1.14,0xcdbeaa);
  const coords=[[-1.93,.99],[0,1.23],[1.63,.96],[-1.98,-.89],[0,-1.03],[2.37,-.90]];
  coords.forEach(([x,z],j)=>{
   const {scale,floor}={scale:j<3?.99:1.02,floor:j<3?.56:1.03};
   const obj=group(gallery,x,floor,z);obj.scale.setScalar(scale);obj.userData.exhibitIndex=j;obj.userData.studioFloor=floor;
   inkBox(obj,0,.117,0,1.29,.234,.67,j%2?slate:dark);
   inkBox(obj,0,.263,0,1.33,.084,.73,stone);
   inkBox(obj,0,.323,.02,1.22,.045,.67,clay);
   const edge=rounded(obj,0,.164,.350,1.16,.029,.024,0xe0b182,.007);
   const highlight=new T.MeshBasicMaterial({color:0xd5e2c5,toneMapped:false});
   edge.material=highlight;edge.userData.batchBoundary=true;
   const display=studioExhibit(obj,j);
   const anchor=group(obj,0,.316,.37);anchor.name="studio-exhibit-anchor-"+j;
   batchStatic(obj);
   if(pending.has(j))display.setArt(...pending.get(j));
   props.push({object:obj,anchor,...display,setHighlighted(value){
    highlight.color.setHex(value?0xe9edf1:0xa6bac0);
   }});
  });
  batchStatic(stage);
  setOpen(progress);return props.slice(0,activeCount);
 }
 function setArt(index,texture,aspect){
  if(!Number.isInteger(index)||index<0||index>=6||!texture?.isTexture||!Number.isFinite(aspect)||aspect<=0)return false;
  if(props[index])return props[index].setArt(texture,aspect);
  pending.set(index,[texture,aspect]);return true;
 }
 function prepare(){for(const wall of walls)batchStatic(wall);batchStatic(roof);batchStatic(house);}
 function setOpen(amount){
  progress=T.MathUtils.clamp(Number.isFinite(amount)?amount:0,0,1);
  const shrink=tween(.03,.44,progress);
  roof.visible=shrink<1;roof.scale.set(1-.23*shrink,1-.998*shrink,1-.23*shrink);roof.position.y=.44-.20*shrink;
  for(const wall of walls){
   const {axis,dir,start}=wall.userData.fold;
   wall.rotation[axis]=dir*Math.PI*.5*tween(start,.94,progress);
  }
  if(!gallery)return;
  gallery.visible=progress>.205;
  const reveal=tween(.57,.96,progress);
  props.forEach(({object},j)=>{
   object.visible=j<activeCount&&reveal>.005;
   object.position.y=object.userData.studioFloor-.91*(1-reveal);
  });
 }
 return {walls,roof,focus,prepare,furnish,setOpen,setArt};
}
function caseLabFoldout(lab){
 const c=labColors,hinge=lab.labHatch,focus=group(lab,0,.98,.33);
 let inside,props=[];
 function furnish(count){
  if(!count||inside)return props;
  inside=group(lab,0,0,0);inside.name="case-lab-interior";inside.visible=false;inside.userData.batchBoundary=true;
  const floor=group(inside);
  inkBox(floor,0,.363,.025,5.59,.086,3.38,c.ink);
  box(floor,0,.415,.025,5.43,.025,3.28,c.edge);
  for(let j=1;j<8;j++)box(floor,0,.432,-1.59+j*.406,5.35,.011,.016,c.metal);
  for(const x of [-2.56,2.56])luminous(box(floor,x,.438,.027,.038,.016,3.18,c.cyan),c.cyan);
  // Workstations and the instrument wall dress the room without becoming additional exhibits.
  inkBox(floor,0,.574,-1.410,5.29,.291,.463,c.ink);
  inkBox(floor,0,.761,-1.409,5.45,.102,.50,c.metal);
  for(const s of [-1,1]){
   const x=s*1.887;
   inkBox(floor,x,.648,-.270,.908,.448,1.09,c.metal);
   inkBox(floor,x,.905,-.242,1.103,.087,1.128,c.ink);
   box(floor,x,.958,-.061,.881,.031,.55,c.edge);
   const instrument=group(floor,x,1.113,-.556);instrument.rotation.x=-.18;
   inkBox(instrument,0,0,0,.727,.306,.073,c.ink);
   box(instrument,0,0,.043,.618,.206,.026,c.glass);
   for(const [i,w] of [.37,.228,.29].entries()){
    luminous(box(instrument,-.24+w*.5,.051-i*.051,.063,w,.013,.015,i===0?c.cyan:c.warm),i===0?c.cyan:c.warm);
   }
   for(let j=0;j<4;j++)box(floor,x+(j-1.5)*.191,.656,.286,.137,.029,.024,c.edge);
  }
  for(const [i,x] of [-.53,0,.53].entries()){
   inkBox(floor,x,.968,-1.404,.392,.275,.162,c.ink);
   luminous(box(floor,x,.976,-1.314,.32,.138,.020,i===1?c.warm:c.cyan),i===1?c.warm:c.cyan);
   for(const dx of [-.093,0,.093])box(floor,x+dx,.975,-1.292,.016,.144,.011,c.glass);
  }
  batchStatic(floor);
  const object=group(inside,0,.443,.65);object.name="case-lab-upi-paper";object.userData.exhibitIndex=0;
  const trimColor=new T.MeshBasicMaterial({color:0x71adab,toneMapped:false});
  inkBox(object,0,.047,0,1.20,.09,1.109,c.ink);
  inkBox(object,0,.251,-.071,.675,.35,.771,c.metal);
  inkBox(object,0,.450,-.071,1.239,.12,1.072,c.ink);
  for(const x of [-.513,.513]){
   const line=box(object,x,.503,.410,.110,.024,.042,c.cyan);line.material=trimColor;
  }
  // A stylized title page, not a reproduction or a chart of study findings.
  const page=group(object,0,.940,.161);page.rotation.x=-.70;
  inkBox(page,0,-.022,-.060,1.063,1.234,.115,c.metal);
  box(page,.032,-.013,.012,.894,1.069,.036,0xc4af99);
  box(page,.001,0,.039,.904,1.070,.033,c.paper);
  box(page,.001,.344,.062,.784,.247,.017,0x446b74);
  labStamp(page,"UPI",0,.350,.077,.041,0xece3bd);
  box(page,-.16,.138,.069,.413,.026,.014,0x42666d);
  for(const [i,w] of [.708,.641,.687,.431,.708,.601,.311].entries()){
   box(page,-.353+w/2,.026-i*.063,.068,w,.016,.016,i===3?0xa87a67:0x8d948a);
  }
  box(page,.285,-.423,.067,.128,.026,.016,0x447179);
  const anchor=group(page,0,-.585,.092);
  const setHighlighted=active=>trimColor.color.setHex(active?0xc5ffff:0x71adab);
  batchStatic(object);props=[{object,anchor,setHighlighted}];
  return props;
 }
 function prepare(){batchStatic(hinge);batchStatic(lab);}
 function setOpen(amount){
  const u=T.MathUtils.clamp(amount,0,1),t=u*u*(3-2*u);
  hinge.rotation.x=-1.37*t;
  if(!inside)return;
  inside.visible=u>.14;
  const p=T.MathUtils.smoothstep(u,.42,.95),object=props[0].object;
  object.visible=p>.004;object.position.y=.443-.62*(1-p);
 }
 return {hinge,focus,prepare,furnish,setOpen};
}
function gingerKeeperCat(obj){
 const c=keeperPaint,fur=0xe78d42,chin=0xffe2a9,earPink=0xcf7772,ink=0x362129,tabby=0xb9652e;
 const colors=new Map();
 function clay(p,geometry,color,x=0,y=0,z=0){
  if(!colors.has(color))colors.set(color,new T.MeshLambertMaterial({color}));
  const o=new T.Mesh(geometry,colors.get(color));o.position.set(x,y,z);p.add(o);return o;
 }
 function pebble(p,x,y,z,sx,sy,sz,color){
  const o=clay(p,new T.SphereGeometry(1,18,12),color,x,y,z);
  o.scale.set(sx,sy,sz);return o;
 }
 function curve(p,coords,r,color){
  const path=new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v)));
  return clay(p,new T.TubeGeometry(path,14,r,6,false),color);
 }
 rounded(obj,0,.057,0,.94,.119,.689,c.berry,.044);
 rounded(obj,0,.114,0,.913,.040,.662,0xbc7972,.014);

 // A low, tucked-in pose instead of a tall toy shape. The tail lies on the cushion.
 const body=group(obj);body.name="keeper-cat-body";body.userData.batchBoundary=true;
 pebble(body,.041,.277,-.045,.278,.146,.225,fur);
 pebble(body,-.118,.210,.097,.147,.075,.113,chin);
 for(const x of [-.205,-.068]){
  pebble(body,x,.163,.218,.067,.028,.081,chin);
  curve(body,[[x+.013,.187,.253],[x+.014,.184,.264],[x+.014,.179,.277]],.003,0xd19461);
 }
 const tail=[[.217,.240,-.192],[.323,.201,-.150],[.393,.169,-.060],[.377,.161,.066],[.293,.163,.165],[.204,.167,.212]];
 curve(body,tail,.029,fur);
 const tailTip=group(body,.204,.167,.212);tailTip.name="keeper-cat-tail-tip";tailTip.userData.batchBoundary=true;
 pebble(tailTip,0,0,0,.034,.029,.035,fur);

 // Pointed ears, a small muzzle, and clean dot eyes read as a kitten even at phone scale.
 const head=group(obj,-.141,.358,.111);head.name="keeper-cat-head";head.userData.batchBoundary=true;
 head.rotation.y=-.16; head.rotation.z=.09;
 pebble(head,0,0,0,.171,.128,.142,fur);
 pebble(head,0,-.056,.107,.111,.055,.045,chin);
 for(const sign of [-1,1]){
  const ear=new T.Shape().moveTo(-.055,-.028)
   .quadraticCurveTo(-.060,.011,sign*.010,.102)
   .quadraticCurveTo(sign*.027,.127,sign*.041,.098)
   .quadraticCurveTo(sign*.053,.052,.056,-.032).closePath();
  const peak=group(head,sign*.108,.083,-.020);peak.name=sign<0?"keeper-cat-ear-left":"keeper-cat-ear-right";peak.userData.batchBoundary=true;
  clay(peak,new T.ExtrudeGeometry(ear,{depth:.036,bevelEnabled:true,bevelThickness:.012,bevelSize:.010,bevelSegments:2,curveSegments:8}),fur);
  const inset=new T.Shape().moveTo(-.028,-.016).quadraticCurveTo(-.020,.016,sign*.022,.071)
   .quadraticCurveTo(sign*.031,.078,.030,-.018).closePath();
  clay(head,new T.ShapeGeometry(inset,8),earPink,sign*.108,.087,.028);
  const eye=pebble(head,sign*.065,-.005,.133,.022,.031,.013,ink);
  eye.rotation.y=sign*.15;
  luminous(pebble(head,sign*.065-.007,.007,.146,.006,.007,.003,0xfff6e6),0xfff6e6);
  for(let i=0;i<2;i++){
   const y=-.048-i*.019;
   curve(head,[[sign*.090,y,.130],[sign*.132,y+.003,.112],[sign*(.178-i*.008),y+(i===0?.014:-.003),.098]],.0022,0x856249);
  }
 }
 const nose=new T.Shape().moveTo(-.014,.008).quadraticCurveTo(0,.013,.014,.008)
  .quadraticCurveTo(.010,-.004,0,-.009).quadraticCurveTo(-.010,-.004,-.014,.008).closePath();
 clay(head,new T.ShapeGeometry(nose,8),0x9c514c,0,-.044,.153);
 curve(head,[[-.021,-.064,.149],[-.011,-.070,.152],[0,-.057,.155],[.011,-.070,.152],[.022,-.064,.149]],.0026,ink);
 for(const x of [-.031,0,.031]){
  curve(head,[[x*.75,.111,.063],[x,.098,.088],[x*1.16,.079,.108]],.006,tabby);
 }
 batchStatic(body);batchStatic(head);
}
function keeperPlaque(obj,kind){
 const c=keeperPaint, colors=[0x4c9bd1,0x34313f,0x2b75ac],color=colors[kind];
 rounded(obj,0,.060,0,.715,.124,.550,c.walnut,.039);
 rounded(obj,0,.126,0,.573,.037,.438,c.oak,.014);
 const plate=group(obj,0,.449,-.026);plate.name="keeper-social-plaque";
 plate.rotation.x=-.56;plate.userData.batchBoundary=true;
 rounded(plate,0,0,0,.605,.587,.109,c.walnut,.038);
 const rim=new T.MeshBasicMaterial({color:c.linen,toneMapped:false});
 rounded(plate,0,0,.069,.547,.534,.027,c.linen,.011).material=rim;
 rounded(plate,0,0,.089,.501,.489,.026,color,.015);
 const white=0xffedcf;
 const shape=(q)=>luminous(mesh(plate,new T.ShapeGeometry(q,13),white,0,0,.107),white);
 if(kind===0){
  // The classic blue bird, raised as an enamel silhouette.
  shape(new T.Shape().moveTo(-.210,-.124).quadraticCurveTo(-.136,-.132,-.076,-.077)
   .quadraticCurveTo(-.153,-.071,-.174,-.008).quadraticCurveTo(-.135,-.012,-.137,.006)
   .quadraticCurveTo(-.199,.027,-.194,.091).quadraticCurveTo(-.172,.066,-.153,.073)
   .quadraticCurveTo(-.201,.121,-.175,.175).quadraticCurveTo(-.104,.078,.005,.090)
   .quadraticCurveTo(-.009,.171,.067,.185).quadraticCurveTo(.104,.194,.130,.164)
   .quadraticCurveTo(.155,.165,.190,.192).quadraticCurveTo(.182,.155,.161,.147)
   .quadraticCurveTo(.188,.145,.211,.159).quadraticCurveTo(.194,.131,.161,.113)
   .quadraticCurveTo(.166,.012,.094,-.066).quadraticCurveTo(-.019,-.171,-.210,-.124).closePath());
 }else if(kind===1){
  // A contrasting Octocat silhouette with pointed ears and a curled tail.
  shape(new T.Shape().moveTo(-.145,.065).quadraticCurveTo(-.162,.111,-.142,.187).quadraticCurveTo(-.085,.184,-.058,.151)
   .quadraticCurveTo(0,.166,.057,.151).quadraticCurveTo(.094,.182,.143,.187)
   .quadraticCurveTo(.161,.116,.146,.065).quadraticCurveTo(.194,.018,.156,-.028)
   .quadraticCurveTo(.132,-.056,.073,-.060).quadraticCurveTo(.091,-.076,.093,-.113)
   .lineTo(.093,-.166).quadraticCurveTo(.051,-.197,.019,-.177).lineTo(.019,-.136)
   .lineTo(-.013,-.136).lineTo(-.013,-.173).quadraticCurveTo(-.051,-.193,-.079,-.165)
   .lineTo(-.080,-.133).quadraticCurveTo(-.149,-.126,-.170,-.092)
   .quadraticCurveTo(-.193,-.057,-.211,-.057).quadraticCurveTo(-.222,-.031,-.189,-.040)
   .quadraticCurveTo(-.163,-.043,-.143,-.079).quadraticCurveTo(-.119,-.103,-.071,-.096)
   .quadraticCurveTo(-.065,-.071,-.057,-.061).quadraticCurveTo(-.147,-.049,-.166,-.008)
   .quadraticCurveTo(-.173,.027,-.145,.065).closePath());
 }else{
  shape(new T.Shape().moveTo(-.155,-.161).lineTo(-.087,-.161).lineTo(-.087,.065).lineTo(-.155,.065).closePath());
  luminous(mesh(plate,new T.CircleGeometry(.040,16),white,-.120,.137,.107),white);
  shape(new T.Shape().moveTo(-.042,-.161).lineTo(.029,-.161).lineTo(.029,-.032)
   .quadraticCurveTo(.029,.010,.068,.010).quadraticCurveTo(.101,.011,.101,-.037)
   .lineTo(.101,-.161).lineTo(.170,-.161).lineTo(.170,-.012)
   .quadraticCurveTo(.170,.081,.090,.081).quadraticCurveTo(.050,.081,.026,.052)
   .lineTo(.026,.073).lineTo(-.042,.073).closePath());
 }
 batchStatic(plate);
 return {setHighlighted:active=>rim.color.setHex(active?0xffffff:c.linen),plaque:plate};
}
function keeperHobbies(room,depth){
 const cream=0xf0dfbb,ink=0x33404c,walnut=0x715347,walnutLight=0x9d765b,teal=0x567c76,gold=0xcda16d;
 const display=(name,x,y,z)=>{
  const o=group(room,x,y,z);o.name="keeper-"+name;o.userData.batchBoundary=true;o.scale.z=1/depth;
  return o;
 };

 // A chess position in progress, next to a tiny clock, on an oak coffee table.
 const chess=display("chess-table",.019,.497,-.074);
 for(const x of [-.405,.405])for(const z of [-.279,.279])cyl(chess,x,.115,z,.042,.053,.23,walnut,8);
 rounded(chess,0,.243,0,.945,.055,.690,walnutLight,.024);
 const board=group(chess,-.046,.283,.005);board.rotation.y=-.11;
 inkBox(board,0,.013,0,.597,.028,.597,walnut);
 const step=.0675;
 for(let x=0;x<8;x++)for(let z=0;z<8;z++)box(board,(x-3.5)*step,.032,(z-3.5)*step,step,.013,step,(x+z)%2?0x657776:cream);
 for(const [x,z,rank,dark] of [[0,1,"rook",0],[4,0,"king",0],[5,1,"pawn",0],[4,3,"pawn",0],[1,2,"pawn",0],[7,6,"rook",1],[3,7,"king",1],[2,5,"pawn",1],[3,5,"pawn",1],[7,5,"pawn",1]]){
  const p=group(board,(x-3.5)*step,.039,(z-3.5)*step),color=dark?ink:0xffe9c2;
  cyl(p,0,.009,0,.018,.024,.018,color,10);
  cyl(p,0,.031,0,.010,.019,.026,color,10);
  if(rank==="pawn")sphere(p,0,.053,0,.013,color);
  if(rank==="rook"){
   cyl(p,0,.057,0,.021,.016,.023,color,10);
   for(const [ix,iz] of [[-1,-1],[1,-1],[-1,1],[1,1]])box(p,ix*.012,.073,iz*.012,.011,.012,.011,color);
  }
  if(rank==="king"){
   cyl(p,0,.060,0,.014,.019,.025,color,10);
   box(p,0,.086,0,.009,.036,.012,color);box(p,0,.089,0,.032,.009,.012,color);
  }
 }
 rounded(chess,.373,.302,-.180,.158,.092,.079,ink,.011);
 for(const x of [.335,.412])box(chess,x,.308,-.138,.047,.035,.008,gold);
 
 // A wood-frame tennis racket leans beside the sofa.
 const racket=display("tennis-racket",-1.55,.51,.878);
 racket.rotation.set(-.30,-.29,.24);
 const ellipse=new T.EllipseCurve(0,.603,.148,.201,0,Math.PI*2);
 const hoop=new T.CatmullRomCurve3(ellipse.getPoints(24).slice(0,-1).map(p=>new T.Vector3(p.x,p.y,0)),true);
 mesh(racket,new T.TubeGeometry(hoop,28,.021,7,true),teal,0,0,0);
 for(const n of [-3,-2,-1,0,1,2,3]){
  const x=n*.033,d=.189*Math.sqrt(1-(x/.141)**2);
  box(racket,x,.603,0,.004,d*2,.004,cream);
  const y=n*.046,w=.139*Math.sqrt(1-(y/.194)**2);
  box(racket,0,.603+y,.002,w*2,.004,.004,cream);
 }
 bough(racket,[0,.25,0],[-.076,.434,0],.014,teal);
 bough(racket,[0,.25,0],[.076,.434,0],.014,teal);
 rounded(racket,0,.145,0,.054,.281,.043,walnutLight,.014);
 for(let j=0;j<6;j++)box(racket,0,.042+j*.035,.024,.055,.008,.006,ink);

 // The raised dark panels make the ball readable from the high camera angle.
 const ball=display("football",1.428,.666,1.004);
 ball.rotation.set(.13,.11,-.13);
 const r=.147;
 sphere(ball,0,0,0,r,cream);
 const ico=new T.IcosahedronGeometry(1,0).getAttribute("position");
 const normals=new Map();
 for(let i=0;i<ico.count;i++){
  const n=new T.Vector3().fromBufferAttribute(ico,i).normalize();
  normals.set(n.toArray().map(x=>x.toFixed(3)).join(":"),n);
 }
 for(const n of normals.values()){
  const panel=new T.CircleGeometry(.059,5),points=panel.getAttribute("position");
  for(let i=0;i<points.count;i++){
   const x=points.getX(i),y=points.getY(i);
   points.setZ(i,Math.sqrt((r+.003)**2-x*x-y*y)-r);
  }
  panel.computeVertexNormals();
  const pent=mesh(ball,panel,ink,n.x*r,n.y*r,n.z*r);
  pent.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);
 }
 
 // A little workbench with a real 3D laptop, lit editor, and a small circuit board.
 const tech=display("tech-desk",1.393,.492,-.054);
 rounded(tech,0,.370,0,.523,.054,.555,walnutLight,.020);
 for(const x of [-.206,.206])for(const z of [-.217,.217])cyl(tech,x,.172,z,.030,.037,.345,walnut,8);
 const laptop=group(tech,0,.399,-.045);
 const silver=0x9ba5a4,keys=0x4f6071;
 rounded(laptop,0,.017,.047,.377,.030,.280,silver,.010);
 box(laptop,0,.035,.020,.284,.006,.133,keys);
 for(let row=0;row<4;row++)for(let j=0;j<9;j++){
  box(laptop,(j-4)*.029,.040,(row-1.5)*.026,.022,.007,.018,cream);
 }
 box(laptop,0,.037,.141,.100,.004,.050,0xbbc2bd);
 const lid=group(laptop,0,.039,-.090);lid.rotation.x=-.28;
 rounded(lid,0,.137,0,.369,.270,.028,ink,.012);
 luminous(box(lid,0,.137,.017,.326,.228,.006,0x496684),0x324b66);
 for(let j=0;j<5;j++){
  const length=[.183,.126,.148,.213,.112][j],u=j%2?.024:0;
  luminous(box(lid,-.126+length*.5+u,.205-j*.035,.022,length,.008,.004,teal),j%2===0?0x98c7b5:0xd8ab7a);
 }
 rounded(tech,.176,.410,.167,.102,.030,.128,teal,.007);
 box(tech,.176,.432,.165,.042,.020,.040,ink);
 for(const x of [.145,.207])for(let j=0;j<4;j++)box(tech,x,.422,.129+j*.022,.013,.010,.009,gold);
 
 // A cream-and-red propeller plane on a brass stand between the shelf plaques.
 const plane=display("model-plane",-.123,.849,-.692);
 cyl(plane,0,.025,0,.116,.151,.048,walnut,14);
 bough(plane,[0,.043,0],[.018,.215,.012],.017,gold);
 const body=group(plane,.018,.252,.012);body.rotation.set(.03,.55,-.12);
 const red=0xa25750,pale=0xf6ddb0;
 useSoft(mesh(body,new T.SphereGeometry(1,16,9),pale,0,0,0),pale).scale.set(.072,.071,.229);
 sphere(body,0,0,.154,.072,red).scale.set(.98,.99,.78);
 useSoft(mesh(body,new T.SphereGeometry(1,12,8),0x668b99,0,.058,-.017),0x668b99).scale.set(.049,.029,.074);
 const wing=(pts,thick,y,c)=>{
  const p=new T.Shape();p.moveTo(...pts[0]);pts.slice(1).forEach(v=>p.lineTo(...v));p.closePath();
  mesh(body,new T.ExtrudeGeometry(p,{depth:thick,bevelEnabled:false}),c,0,y,0).rotation.x=Math.PI/2;
 };
 wing([[-.32,-.073],[-.31,.046],[-.26,.081],[.26,.081],[.31,.046],[.32,-.073],[.045,-.124],[-.045,-.124]],.017,.014,pale);
 wing([[-.13,-.206],[-.098,-.131],[.098,-.131],[.13,-.206],[.083,-.239],[-.083,-.239]],.012,.031,red);
 const fin=new T.Shape().moveTo(-.216,.012).lineTo(-.224,.103).lineTo(-.192,.121).lineTo(-.131,.016).closePath();
 mesh(body,new T.ExtrudeGeometry(fin,{depth:.015,bevelEnabled:false}),red,.008,0,0).rotation.y=-Math.PI/2;
 const prop=rounded(body,0,0,.225,.19,.026,.014,walnutLight,.005);prop.rotation.z=.72;
 sphere(body,0,0,.234,.028,gold);
 [chess,racket,ball,tech,plane].forEach(batchStatic);
}

function keeperFoldout(home){
 const c=keeperPaint, {roof,walls}=home.foldout;
 const focus=group(home,0,.736,.10);
 let room,props=[],progress=0;
 function furnish(){
  if(room)return props;
  room=group(home);room.name="keeper-living-room";room.visible=false;room.userData.batchBoundary=true;
  const floor=group(room);
  inkBox(floor,0,.43,0,3.597,.073,2.323,c.walnut);
  for(let j=0;j<12;j++){
   const z=-1.062+j*.193;
   box(floor,0,.472,z,3.53,.027,.186,[0xc29975,0xb98c6b,0xc9a37a][j%3]);
   for(const x of [-1.03,.11,1.19])box(floor,x+(j%2?.195:-.173),.487,z,.011,.006,.183,0x8c624d);
  }
  rounded(floor,0,.504,.33,2.74,.047,1.35,c.berry,.020);
  rounded(floor,0,.529,.33,2.60,.019,1.20,0xbe8273,.008);
  for(const x of [-1.21,1.21])box(floor,x,.542,.33,.039,.009,1.11,c.linen);
  for(const z of [-.222,.882])box(floor,0,.542,z,2.43,.009,.039,c.linen);
  for(let j=0;j<11;j++)for(const z of [-.306,.968])box(floor,(j-5)*.215,.517,z,.075,.018,.099,c.trim);
  // Sofa and cushions, a low hearth, warm lamp, shelves, and stacked books.
  rounded(floor,-1.202,.599,.145,.779,.207,1.32,c.moss,.061);
  rounded(floor,-1.508,.785,.147,.254,.586,1.29,c.sage,.082);
  for(const z of [-.474,.733])rounded(floor,-1.201,.761,z,.743,.314,.196,c.sage,.068);
  for(const z of [-.23,.323])rounded(floor,-1.20,.728,z,.61,.163,.507,0x9da184,.056);
  const pillow=rounded(floor,-1.330,.872,-.287,.206,.303,.287,c.linen,.058);pillow.rotation.set(.161,.075,-.20);
  const blanket=rounded(floor,-1.391,.809,.514,.263,.159,.392,c.berry,.043);blanket.rotation.z=-.29;
  for(const z of [.398,.494,.576])box(floor,-1.382,.886,z,.214,.014,.024,c.linen);
  inkBox(floor,1.410,.660,-.899,.547,.355,.384,c.stone);
  inkBox(floor,1.410,.898,-.974,.562,.532,.216,0xa57967);
  inkBox(floor,1.410,.697,-.766,.372,.271,.039,c.ink);
  luminous(box(floor,1.410,.661,-.738,.178,.108,.027,c.apricot),c.apricot);
  for(const s of [-1,1])box(floor,1.410+s*.079,.654,-.712,.264,.040,.042,c.walnut).rotation.z=s*.24;
  inkBox(floor,1.409,1.164,-.958,.635,.093,.312,c.walnut);
  const shelf=group(floor,-.064,.819,-.663);
  inkBox(shelf,0,-.228,0,2.572,.340,.576,c.walnut);
  rounded(shelf,0,-.019,0,2.693,.102,.633,c.oak,.025);
  for(const s of [-1,1]){
   box(shelf,s*.70,-.244,.301,.409,.190,.030,c.oak);
   box(shelf,s*.57,-.240,.331,.047,.036,.050,c.linen);
  }
  const lamp=group(floor,-1.55,.489,-.870);
  cyl(lamp,0,.053,0,.167,.184,.087,c.walnut,12);
  cyl(lamp,0,.451,0,.025,.030,.806,c.oak,9);
  cyl(lamp,0,.868,0,.113,.234,.284,c.linen,14);
  luminous(cyl(lamp,0,.742,0,.170,.200,.043,c.linen,12),0xf4cd95);
  const tea=group(floor,.416,.579,.534);
  cyl(tea,0,.030,0,.105,.091,.037,c.linen,12);
  cyl(tea,0,.089,0,.074,.056,.100,c.sage,10);
  mesh(tea,new T.TorusGeometry(.034,.010,6,10),c.sage,.077,.089,.017);
  for(let j=0;j<3;j++){
   const volumes=rounded(floor,1.417,.540+.043*j,.688,.339-j*.033,.043,.219,[c.sage,c.oak,c.berry][j],.010);
   volumes.rotation.y=.08+j*.14;
  }
  batchStatic(floor);
  keeperHobbies(room,home.scale.z);
  const stops=[[-.579,.549,.507],[1.036,.551,.608],[-.992,.857,-.656],[.724,.857,-.678]];
  props=stops.map(([x,y,z],i)=>{
   const object=group(room,x,y,z);
   object.name=["keeper-ginger-cat","keeper-twitter","keeper-github","keeper-linkedin"][i];
   object.userData.exhibitIndex=i;object.userData.homeHeight=y;
   // Spread the exhibits with the room but keep the cat and brand marks at natural proportions.
   object.scale.z=1/home.scale.z;
   let detail={};
   if(i===0)gingerKeeperCat(object);else detail=keeperPlaque(object,i-1);
   const anchor=group(object,0,i===0?.693:i===1?.151:.654,i===0?.177:i===1?.283:.092);
   batchStatic(object);return {object,anchor,...detail};
  });
  setOpen(progress);
  return props;
 }
 function prepare(){for(const w of walls)batchStatic(w);batchStatic(roof);batchStatic(home);}
 function setOpen(amount){
  const u=progress=T.MathUtils.clamp(amount,0,1),shut=T.MathUtils.smoothstep(u,.01,.46);
  roof.visible=shut<1;
  roof.scale.set(1-.33*shut,1-.998*shut,1-.33*shut);
  roof.position.y=.396-.23*shut;
  for(const w of walls){
   const {axis,dir,start}=w.userData.fold;
   w.rotation[axis]=dir*Math.PI*.5*T.MathUtils.smoothstep(u,start,.91);
  }
  if(room){
   room.visible=u>.22;
   const reveal=T.MathUtils.smoothstep(u,.52,.98);
   for(const {object} of props){
    object.visible=reveal>.004;object.position.y=object.userData.homeHeight-.42*(1-reveal);
   }
  }
 }
 return {walls,roof,focus,prepare,furnish,setOpen};
}
function deccanFoldout(town,hall){
 const {roof,walls}=hall.foldout,roofY=roof.position.y;
 const focus=group(town,hall.position.x,.68,hall.position.z+.08);
 const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
 let interior,props=[];
 function furnish(){
  if(interior)return props;
  interior=group(hall);interior.name="deccan-showroom";interior.userData.batchBoundary=true;interior.visible=false;
  const stage=group(interior),stone=0xc1cbd0,navy=0x334856;
  inkBox(stage,0,.374,0,5.45,.063,2.64,stone);
  box(stage,0,.411,0,4.97,.018,2.33,0x859bab);
  for(const x of [-2.64,2.64]){
   inkBox(stage,x,.54,-.60,.38,.29,.78,navy);
   for(let k=0;k<3;k++)sphere(stage,x+(k%2?.07:-.06),.78+(k%2)*.08,-.75+k*.15,.13,0x759b83).scale.set(.95,1.23,.90);
  }
  for(let k=0;k<5;k++)box(stage,0,.429,(k-2)*.38,.022,.010,.17,0xc5d7db);
  batchStatic(stage);
  for(const [j,x] of [-1.32,1.32].entries()){
   const obj=group(interior,x,.44,j?.20:.01);obj.userData.exhibitIndex=j;
   inkBox(obj,0,.15,0,1.52,.29,.86,navy);
   inkBox(obj,0,.315,0,1.65,.092,.94,stone);
   const edge=box(obj,0,.275,.477,1.41,.027,.015,0x95a8b4);
   edge.material=new T.MeshBasicMaterial({color:0x9cacb9,toneMapped:false});edge.userData.batchBoundary=true;
   addExhibit(obj,7,j,navy);
   const anchor=group(obj,0,.33,.48);
   batchStatic(obj);props.push({object:obj,anchor,setHighlighted(value){edge.material.color.setHex(value?0xf4f8fb:0x9cacb9);}});
  }
  return props;
 }
 function prepare(){for(const wall of walls)batchStatic(wall);batchStatic(roof);batchStatic(hall);}
 function setOpen(u){
  const shrink=ease(.015,.39,u);
  roof.visible=shrink<1;roof.scale.set(1-.28*shrink,1-.997*shrink,1-.28*shrink);roof.position.y=roofY-.26*shrink;
  for(const wall of walls){
   const {axis,dir,start}=wall.userData.fold;
   wall.rotation[axis]=dir*Math.PI/2*ease(start,.92,u);
  }
  if(interior){
   interior.visible=u>.19;
   for(const {object} of props){
    const reveal=ease(.59,.95,u);
    object.visible=reveal>.01;object.position.y=.44-.81*(1-reveal);
   }
  }
 }
 return {walls,roof,focus,prepare,furnish,setOpen};
}
function scDevFoldout(hall){
 const {roof,walls,middle,deck}=hall.foldout;
 const focus=group(hall,0,.86,.27);
 const stagedEye=new T.Vector3(),stagedLook=new T.Vector3();
 function interiorPose(eye,look,progress,portrait,aspect){
  const u=T.MathUtils.smoothstep(progress,.065,1);
  const fit=Math.max(1,.68/Math.max(.3,aspect));
  // A square-on view retains the two-row silhouette, even on narrow phones.
  hall.localToWorld(stagedEye.set(portrait?.19:.40,1.4+(portrait?7.0:6.9)*fit,.27+(portrait?9.8:9.4)*fit));
  focus.getWorldPosition(stagedLook);
  eye.lerp(stagedEye,u);
  look.lerp(stagedLook,u);
 }
 const ease=(a,b,u)=>T.MathUtils.smoothstep(u,a,b);
 const ink=0x334350,oak=0xbc8a5c,trim=0xe2bf92,teal=0x477f90,cream=0xf3e9da;
 let room,props=[],active=false,moving=false;
 const workspaceUp=new T.Vector3(0,1,0);
 function faceLaptop(p,x,y,z,w,tint,showcase=false){
  const h=w*.64;
  rounded(p,x,y,z,w,.050,w*.56,0x8b969b,.023);
  rounded(p,x,y+.028,z+.055,w*.82,.012,w*.36,ink,.020);
  for(let i=0;i<3;i++)box(p,x,y+.036,z+.01+i*w*.059,w*.57,.009,.010,0xb6c3c8);
  const screen=group(p,x,y+.031,z-w*.219);screen.rotation.x=-.24;
  rounded(screen,0,h*.5,0,w,h,.053,ink,.024);
  if(!showcase){
   // These screens face the people, not the camera. The outer lid still reads
   // as a laptop thanks to its metallic inset and little power light.
   rounded(screen,0,h*.50,-.027,w*.88,h*.81,.012,0x596d76,.017);
   const mark=mesh(screen,new T.CircleGeometry(w*.046,12),0xe3dace,0,h*.52,-.035);
   mark.rotation.y=Math.PI;
   box(screen,w*.32,h*.18,-.037,w*.067,.012,.006,tint);
  }
  rounded(screen,0,h*.52,.029,w*.865,h*.80,.015,0x283e4c,.014);
  luminous(box(screen,0,h*.83,.041,w*.83,h*.090,.005,tint),tint);
  if(showcase){
   for(let i=0;i<3;i++){
    const xx=(i-1)*w*.263;
    rounded(screen,xx,h*.52,.043,w*.229,h*.41,.006,i%2?0x659a93:0x597e9e,.006);
    box(screen,xx,h*.53,.049,w*.142,h*.045,.004,cream);
    box(screen,xx,h*.45,.049,w*.105,h*.033,.004,0xd1edec);
   }
   box(screen,0,h*.246,.046,w*.74,h*.048,.004,0x90c0bc);
  }else for(let i=0;i<4;i++)box(screen,(i%2-.5)*w*.078,h*(.67-i*.109),.043,w*(.60-i*.086),h*.033,.004,i%2?0xf4c888:tint);
 }
 function workbench(p,i){
  const lead=!i;
  const [shirt,skin,hair,accent,style]=[
   [0x76a9ce,0xd39a78,0x282326,0xf7c276,0],
   [0xa05b48,0x865438,0x302526,0xf0a97f,1],
   [0x355348,0xe8b08c,0x282422,0x84d3c1,2],
   [0x3d4853,0xe9b18a,0x342b27,0xefd17d,3],
   [0xe0dccf,0xb78362,0x25252a,0xc6b5e7,4],
  ][i];
  // Chest, waist, depth, hip, limb radius, and face broadness.
  // Different meshes, not uniform scaling: the athletic silhouettes taper
  // from the shoulder while Sarthak's tailored jacket stays slim.
  const [chest,waist,depth,hips,limb,faceWidth]=[
   [.412,.349,.270,.393,.80,.93],
   [.548,.411,.330,.444,1.07,.98],
   [.544,.420,.320,.449,1.04,.98],
   [.467,.402,.302,.419,.94,.973],
   [.409,.369,.276,.377,.81,.95],
  ][style];
  const bench=group(p);bench.name="techshila-bench";
  rounded(bench,0,.018,.07,1.64,.036,1.42,lead?0x487d86:0x818a7d,.070);
  for(const sign of [-1,1])box(bench,sign*.73,.037,.07,.018,.007,1.22,lead?0xd1ae73:0xb2ae98);
  for(const x of [-.66,.66])for(const z of [.20,.69])rounded(bench,x,.310,z,.071,.44,.073,ink,.015);
  rounded(bench,0,.55,.459,1.55,.10,.71,oak,.039);
  const strip=box(bench,0,.546,.823,1.32,.031,.017,accent);
  strip.material=new T.MeshBasicMaterial({color:accent,toneMapped:false});strip.userData.batchBoundary=true;
  rounded(bench,0,.35,-.247,.62,.085,.54,0x546c76,.04);
  rounded(bench,0,.58,-.51,.62,.40,.086,0x546c76,.04);
  cyl(bench,0,.224,-.255,.068,.091,.32,ink,10);
  const laptopSide=i%2?-1:1;
  const laptopWidth=lead?.64:.56;
  const laptop=group(bench,laptopSide*.102,.614,.633);
  laptop.rotation.y=Math.PI+laptopSide*.16;
  faceLaptop(laptop,0,0,0,laptopWidth,accent);
  const keyboard=group(laptop,0,.045,.046);keyboard.name="techshila-keyboard-origin";
  rounded(bench,-laptopSide*.51,.617,.62,.25,.046,.21,0xd8c7a4,.015).rotation.y=-.18;
  for(let j=0;j<3;j++)box(bench,-laptopSide*.51,.643,.572+j*.065,.158,.006,.013,0x998675);
  cyl(bench,laptopSide*.602,.664,.601,.067,.063,.133,0xf4e5d2,12);
  cyl(bench,laptopSide*.602,.733,.601,.052,.052,.008,0x634a42,12);
  const mug=mesh(bench,new T.TorusGeometry(.052,.011,5,12),cream,laptopSide*.672,.67,.599);mug.rotation.y=.16;
  // The character's palms start over the keyboard, not beside or in front of
  // the display. Individually articulated forearms keep the wrists connected.
  const person=group(p,laptopSide*.056,0,-.192);
  const size=lead?1.25:1.12;
  person.scale.setScalar(size);
  const torso=group(person);torso.name="techshila-avatar-torso";torso.userData.batchBoundary=true;
  rounded(torso,0,.620,.025,chest,.349,depth,shirt,.141).rotation.x=.15;
  rounded(torso,0,.512,.045,waist,.267,depth+.001,shirt,.126).rotation.x=.13;
  rounded(torso,0,.508,depth*.50,.66*waist,.021,.024,style===2?0x2b453c:shirt,.009);
  batchStatic(torso);
  const arms=[];
  const aim=new T.Vector3();
  rounded(person,0,.435,.041,hips,.139,depth+.021,0x405464,.055);
  for(const sign of [-1,1]){
   const stance=hips*.365;
   bough(person,[sign*hips*.288,.424,.19],[sign*hips*.345,.400,.43],.072*limb,0x405464);
   bough(person,[sign*hips*.345,.4,.43],[sign*stance,.13,.446],.064*limb,0x405464);
   rounded(person,sign*stance,.116,.506,.156*limb,.089,.196,ink,.039);
   const elbow=new T.Vector3(sign*(chest*.37+.076),.535,.329);
   bough(person,[sign*chest*.423,.685,.079],elbow.toArray(),.084*limb,shirt);
   const sleeve=group(person,...elbow);sleeve.userData.batchBoundary=true;
   cyl(sleeve,0,.46,0,.053*limb,.073*limb,.92,shirt,12);
   cyl(sleeve,0,.936,0,.052*limb,.058*limb,.128,[0x648caa,0x824d42,0x2d4940,0x32404c,0xc9c4b7][i],12);
   batchStatic(sleeve);
   const hand=group(person);hand.name=sign<0?"techshila-left-hand":"techshila-right-hand";
   hand.userData.batchBoundary=true;
   sphere(hand,0,0,.014,.052,skin).scale.set(.96,.52,1.14);
   for(let finger=0;finger<4;finger++){
    const length=[.033,.048,.052,.039][finger],x=(finger-1.5)*.021*sign;
    rounded(hand,x,-.007,.046+length*.23,.020,.023,length,skin,.009);
   }
   rounded(hand,sign*.048,-.008,.011,.028,.022,.057,skin,.009).rotation.y=sign*.48;
   batchStatic(hand);
   // Derive the rest grip from the same laptop transform as the keys.
   const rest=new T.Vector3(-sign*laptopWidth*.17,.032,.029)
    .applyEuler(laptop.rotation).add(keyboard.position.clone().applyEuler(laptop.rotation))
    .add(laptop.position).sub(person.position).divideScalar(size);
   arms.push({elbow,sleeve,hand,rest,sign});
  }
  rounded(person,0,.757,.055,.21*(.82+chest*.35),.08,.197,style===1?accent:0xe7ded1,.027);
  if(style===1||style===3)for(const sign of [-1,1]){
   const seam=box(person,sign*.12,.624,.196,.031,.248,.011,style===3?0x805a3c:0x69372a);seam.rotation.z=sign*.13;
  }
  if(style===2){
   box(person,0,.686,.198,.012,.152,.011,0x1e352e);
   box(person,.012,.735,.205,.027,.031,.010,0x9fada1);
  }
  cyl(person,0,.809,.038,.102,.102,.143,skin,14);
  const head=group(person,0,style===3?1.039:1.017,.057);
  head.name="techshila-avatar-head";head.userData.batchBoundary=true;
  const lookPitch=-.25,lookYaw=[.06,.13,-.10,.12,-.13][i],lookTilt=i===4?-.065:.025;
  head.rotation.set(lookPitch,lookYaw,lookTilt);
  sphere(head,0,.001,0,lead?.212:.197,skin).scale.set(faceWidth,style===3?1.018:1.06,.88);
  for(const sign of [-1,1])sphere(head,sign*.177*faceWidth,-.016,-.001,.043,skin).scale.set(.70,1,.83);
  sphere(head,0,.144,-.036,.174,hair).scale.set(1.06,style===2?.79:style===4?.51:.66,1);
  sphere(head,0,.065,-.137,.122,hair).scale.set(1.49,1.05,.58);
  const strands=style===1?[-.12,-.048,.036,.115]:style===2?[-.133,-.068,0,.072,.14]:[-.104,-.032,.042,.114];
  for(const [j,px] of strands.entries()){
   const wave=sphere(head,px,(style===4?.137:.157)+(style===1?.023:0)+(j%2)*.017,(style===4?.110:.092)+(j%2)*.018,.071,hair);
   wave.scale.set(style===0?1.22:.88,style===2?.88:.76,.83);wave.rotation.z=(j-1.5)*.29;
   if(style===3){
    const fringe=sphere(head,px-.014,.145+(3-j)*.013,.129+(j%2)*.011,.059,hair);
    fringe.scale.set(.98,.66,1.01);fringe.rotation.z=.34-j*.093;
   }
   if(style===2){
    const curl=sphere(head,px-.015,.201+(j%2)*.025,.066,.067,j%2?0x342f2d:hair);
    curl.scale.set(.88,.81,1.06);curl.rotation.z=(j-2)*.32;
   }
  }
  for(const sign of [-1,1]){
   sphere(head,sign*.075,.012,.155,.024,0x322c30).scale.set(.69,.65,.50);
   const brow=box(head,sign*.075,.058,.153,.050,.011,.012,hair);brow.rotation.z=sign*.09;
  }
  sphere(head,0,-.031,.167,.031,skin).scale.set(.84,.85,1.25);
  const mouth=box(head,0,-.086,style===3?.164:.148,.055,.012,.009,0x7c4c3e);mouth.rotation.z=.080;
  if(style===3){
   // Curved beard silhouette wraps the jaw, with the outline under the mouth.
   // Project the individual patches onto the face ellipsoid so they read
   // from the close camera without looking like floating strokes.
   const fitBeard=(shape,color)=>{
    const planar=new T.ShapeGeometry(shape,10),flat=planar.toNonIndexed(),points=flat.getAttribute("position"),vertices=[];
    const midway=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
    const round=(a,b,c,levels)=>{
     if(levels){
      const ab=midway(a,b),bc=midway(b,c),ca=midway(c,a),more=levels-1;
      round(a,ab,ca,more);round(ab,b,bc,more);round(ca,bc,c,more);round(ab,bc,ca,more);
     }else for(const [x,y] of [a,b,c]){
      const z=Math.sqrt(Math.max(.004,1-(x/(.197*faceWidth))**2-((y-.001)/(.197*1.018))**2))*(.197*.88)+.008;
      vertices.push(x,y,z);
     }
    };
    for(let j=0;j<points.count;j+=3){
     const read=k=>[points.getX(j+k),points.getY(j+k)];
     round(read(0),read(1),read(2),2);
    }
    planar.dispose();flat.dispose();
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geometry.computeVertexNormals();
    mesh(head,geometry,color,0,0,0);
   };
   const beard=new T.Shape();
   beard.moveTo(-.155,-.037);
   beard.bezierCurveTo(-.167,-.088,-.107,-.162,-.057,-.181);
   beard.quadraticCurveTo(0,-.204,.060,-.182);
   beard.bezierCurveTo(.116,-.158,.168,-.091,.155,-.037);
   beard.quadraticCurveTo(.129,-.062,.112,-.072);
   beard.quadraticCurveTo(.064,-.089,.061,-.103);
   beard.quadraticCurveTo(0,-.117,-.060,-.102);
   beard.quadraticCurveTo(-.068,-.086,-.113,-.071);
   beard.quadraticCurveTo(-.136,-.060,-.155,-.037);
   fitBeard(beard,0x493930);
   const stache=new T.Shape();
   stache.moveTo(-.064,-.083);
   stache.quadraticCurveTo(-.033,-.053,0,-.063);
   stache.quadraticCurveTo(.032,-.053,.064,-.083);
   stache.quadraticCurveTo(.030,-.070,0,-.076);
   stache.quadraticCurveTo(-.033,-.070,-.064,-.083);
   fitBeard(stache,0x4e3d33);
  }
  if(style===2){
   for(const side of [-1,1]){
    bough(head,[side*.102,-.106,.127],[side*.055,-.139,.133],.013,0x5e4939);
    bough(head,[side*.106,-.109,.126],[side*.124,-.070,.126],.011,0x5e4939);
   }
   bough(head,[-.049,-.138,.139],[.049,-.138,.139],.014,0x5e4939);
  }
  if(style===0||style===2){
   // Open lenses retain visible eyes. Pragun's softer rounded specs are
   // distinct from Manav's thinner rectangular pair and Lakshya's sunglasses.
   const frame=style===2?0x292930:0x34333b;
   for(const sign of [-1,1]){
    const x=sign*.076,z=.177,w=style===2?.057:.053,y=.011,h=style===2?.042:.037,r=style===2?.021:.010;
    const lens=[[x-w+r,y-h],[x+w-r,y-h],[x+w,y-h+r],[x+w,y+h-r],
     [x+w-r,y+h],[x-w+r,y+h],[x-w,y+h-r],[x-w,y-h+r]].map(([xx,yy])=>[xx,yy,z]);
    lens.forEach((p,j)=>bough(head,p,lens[(j+1)%lens.length],style===2?.010:.0065,frame));
    bough(head,[sign*(.076+w),y+.01,z],[sign*.173,y+.021,.029],style===2?.008:.0065,frame);
   }
   bough(head,[-.025,.022,.178],[.025,.022,.178],style===2?.010:.006,frame);
   if(style===0){
    const sweep=sphere(head,-.061,.179,.081,.075,hair);
    sweep.scale.set(1.93,.65,1.40);sweep.rotation.z=.29;
   }
  }
  const anchor=group(p,0,lead?1.272:1.151,-.055);
  const face=group(head,0,.012,.15);face.name="techshila-avatar-face";
  batchStatic(head);
  function work(t,reduced){
   // Each desk has its own rhythm and reading pauses. Fixed rest
   // coordinates make reduced-motion poses and close/reopen deterministic.
   const phase=t*(.81+i*.064)+i*1.791;
   const reading=.17+.83*T.MathUtils.smoothstep(Math.sin(phase*.98-.15),-.77,.38);
   const breathe=reduced?0:Math.sin(phase*1.67);
   head.rotation.set(lookPitch+(reduced?0:.059*Math.sin(phase*1.13)+.018*breathe),
    lookYaw+(reduced?0:laptopSide*.048*Math.sin(phase*.68+.65)),lookTilt+.019*breathe);
   for(const {elbow,sleeve,hand,rest,sign} of arms){
    const tap=reduced?0:reading*(.039*Math.pow(Math.max(0,Math.sin(phase*(sign<0?10.6:11.8)+sign*.76)),2));
    const stretch=reduced?0:.024*Math.sin(phase*4.23+sign*.91);
    hand.position.copy(rest);
    hand.position.x+=stretch;
    hand.position.y+=tap;
    hand.position.z+=reduced?0:.016*Math.cos(phase*3.41+sign*.55);
    hand.rotation.set(-.035+(tap/.039)*.15,sign*.10,sign*.055);
    aim.copy(hand.position).sub(elbow);
    sleeve.scale.y=aim.length();
    sleeve.quaternion.setFromUnitVectors(workspaceUp,aim.normalize());
   }
  }
  work(0,true);
  return {anchor,face,work,setHighlighted:on=>strip.material.color.setHex(on?0xffefd2:accent)};
 }
 function furnish(){
  if(room)return props;
  room=group(hall);room.name="techshila-open-workspace";room.visible=false;room.userData.batchBoundary=true;
  const floor=group(room,0,.235,0);
  // Raised maple floor, area rugs and a flexible team lounge. Keep the
  // sightlines between the center laptop and each face free of tall props.
  inkBox(floor,0,.165,.140,6.44,.19,3.02,0x92765f);
  inkBox(floor,0,.243,.140,6.36,.055,2.99,0xd9ba99);
  for(let k=0;k<11;k++){
   const z=-1.255+k*.265;
   box(floor,0,.273,z,6.33,.008,.013,0xaa8d74);
   for(const x of [-2.10,-.7,.7,2.10])box(floor,x+(k%2?.23:0),.273,z+.132,.013,.009,.242,0xc1a589);
  }
  rounded(floor,0,.285,.30,2.56,.029,3.17,0x658982,.16);
  for(const x of [-1.09,1.09]){
   box(floor,x,.302,.30,.020,.009,2.84,0xb8c6a6);
   box(floor,x*.92,.302,.30,.013,.009,2.84,0x9aae96);
  }
  for(let i=0;i<5;i++){
   const tile=mesh(floor,new T.CircleGeometry(.067,4),0xb8c6a6,0,.304,.12+i*.25);
   tile.rotation.x=-Math.PI/2;
  }
  function planter(parent,x,y,z,shade,scale=1){
   const pot=group(parent,x,y,z);pot.scale.setScalar(scale);
   cyl(pot,0,.119,0,.116,.088,.235,shade,12);
   cyl(pot,0,.230,0,.108,.108,.016,0x746459,12);
   for(let j=0;j<5;j++){
    const a=j*1.7;
    const leaf=sphere(pot,Math.sin(a)*.075,.30+(j%3)*.055,Math.cos(a)*.066,.086,j%2?0x69997b:0x477b65);
    leaf.scale.set(.55,1.51,.66);leaf.rotation.set(Math.cos(a)*.37,a,Math.sin(a)*.40);
   }
  }
  const back=group(floor,0,.275,-2.29);back.name="techshila-team-lounge";
  rounded(back,0,.017,.035,2.28,.035,1.10,0x78968d,.072);
  rounded(back,0,.219,-.136,1.69,.15,.47,0x527b80,.047);
  rounded(back,0,.406,-.333,1.69,.32,.111,0x537980,.049);
  for(const k of [-1,1]){
   const cushion=rounded(back,k*.51,.332,-.242,.31,.20,.147,k===1?0xc8846f:0xdbb485,.065);
   cushion.rotation.z=k*.13;
   rounded(back,k*.788,.299,-.097,.114,.176,.40,0x4c6a71,.032);
   rounded(back,k*.65,.101,-.138,.052,.138,.31,ink,.015);
   planter(back,k*1.19,.015,-.136,0xb07862,1.18);
  }
  for(const sign of [-1,1]){
   const rack=group(floor,sign*3.19,.275,-.84);
   rounded(rack,0,.182,0,.56,.36,.45,0x537d80,.027);
   rounded(rack,0,.370,0,.59,.041,.47,trim,.018);
   for(const x of [-.14,.14])rounded(rack,x,.20,.228,.23,.213,.014,0x73908f,.018);
   for(let j=0;j<3;j++)box(rack,(j-1)*.103,.419,.026,.091,.019,.194,[0xcb9671,0x5c7b93,0xd5be94][j]).rotation.y=j*.13;
   planter(rack,sign*.16,.394,-.056,0xcc9b78,.63);
   const plinth=group(floor,sign*3.02,.275,1.34);
   planter(plinth,0,0,0,0xcd9d78,1.02);
   rounded(plinth,-sign*.27,.04,.02,.255,.075,.24,0xd2b295,.025);
  }
  batchStatic(floor);
  const positions=[[0,-.80],[-1.96,-.80],[1.96,-.80],[-2.17,1.32],[2.17,1.32],[0,1.47]];
  for(const [i,[x,z]] of positions.entries()){
   const obj=group(room,x,.515,z);
   obj.name="techshila-"+["manav","praket","pragun","sarthak","lakshya","project-laptop"][i];
   obj.userData.exhibitIndex=i;obj.userData.batchBoundary=true;
   let anchor,face,work,setHighlighted;
   if(i<5){
    ({anchor,face,work,setHighlighted}=workbench(obj,i));
   }else{
    rounded(obj,0,.10,.033,1.56,.20,1.15,0x345e68,.095);
    rounded(obj,0,.242,.033,1.51,.068,1.09,trim,.034);
    const cue=box(obj,0,.156,.606,1.06,.031,.022,0xa6cfbc);
    cue.material=new T.MeshBasicMaterial({color:0xa6cfbc,toneMapped:false});cue.userData.batchBoundary=true;
    faceLaptop(obj,0,.298,.105,1.23,0x90c9bd,true);
    anchor=group(obj,0,.648,.047);
    setHighlighted=on=>cue.material.color.setHex(on?0xffedba:0xa6cfbc);
   }
   const corners=[];
   // A narrower custom footprint leaves space between desks for labels.
   if(face){
    // Exact, lifted face bounds keep labels off all character silhouettes.
    for(const fx of [-.245,.245])for(const fy of [-.24,.31])for(const fz of [-.38,.06]){
     const head=face.parent;const person=head.parent;
     const point=new T.Vector3(fx,fy,fz).add(face.position)
      .applyEuler(head.rotation).add(head.position).multiply(person.scale).add(person.position);
     corners.push(point);
    }
   }else for(const xx of [-.76,.76])for(const y of [.14,1.11])for(const zz of [-.44,.60])corners.push(new T.Vector3(xx,y,zz));
   batchStatic(obj);props.push({object:obj,anchor,face,corners,setHighlighted,work});
  }
  return props;
 }
 function prepare(){for(const wall of walls){batchStatic(wall.deckLining);batchStatic(wall);}batchStatic(roof);batchStatic(middle);batchStatic(hall);}
 function setOpen(u){
  active=u>.59;
  const shrink=ease(.015,.39,u);
  roof.visible=shrink<1;
  roof.scale.set(1-.28*shrink,1-.997*shrink,1-.28*shrink);roof.position.y=deck-.16*shrink;
  middle.visible=u<.22;middle.scale.y=1-.97*ease(.06,.22,u);
  for(const wall of walls){
   const {axis,dir,start}=wall.userData.fold;
   wall.rotation[axis]=dir*Math.PI/2*ease(start,.92,u);
   wall.deckLining.visible=u>start+.036;
  }
  if(room){
   room.visible=u>.19;
   const reveal=ease(.59,.95,u);
   for(const {object} of props){
    object.visible=reveal>.01;object.position.y=.515-.92*(1-reveal);
   }
  }
 }
 function updateInterior(time,reduced=false){
  if(!active||reduced&&!moving)return;
  for(const {work} of props)work?.(time,reduced);
  moving=!reduced;
 }
 return {walls,roof,focus,interiorPose,updateInterior,prepare,furnish,setOpen};
}

function furnishFrameSet(inside,w,d){
 const ink=0x242630,brass=0xe5a35f,cream=0xffdfb4,red=0x944154,wood=0x805b47,metal=0x77737c;
 inside.name="frame-interior-backlot";
 inkBox(inside,0,.075,0,w,.24,d,0x42333d);
 inkBox(inside,0,.208,0,w*.97,.071,d*.96,0xa77c5b);
 for(let j=1;j<8;j++)box(inside,0,.247,d*(j/8-.5),w*.95,.012,.018,wood);
 const back=group(inside,0,0,-d*.43);back.name="frame-cyclorama";
 inkBox(back,0,.70,0,w*.93,.91,.078,0x432739);
 for(let j=-10;j<=10;j++){
  if(Math.abs(j)<4)continue;
  const fold=box(back,j*.237,.70,.059,.136,.84,.115,j%2?red:0x6a334c);
  fold.rotation.y=j%2?.20:-.22;
 }
 box(back,0,1.18,.055,w*.92,.09,.16,0x553747);
 for(const x of [-1.09,1.09])luminous(box(back,x,.70,.067,.035,.77,.033,brass),0xfbc184);
 const screen=group(back,0,.70,.065);
 inkBox(screen,0,0,0,1.98,.83,.077,0x272736);
 box(screen,0,0,.043,1.80,.67,.02,0x506975);
 const sun=mesh(screen,new T.CircleGeometry(.181,24),0xf1bf79,.49,.074,.056);luminous(sun,0xf1bf79);
 for(const [x,y,width,h,c] of [[-.52,-.12,.59,.31,0x394852],[-.14,-.20,.63,.24,0x48555c],[.60,-.19,.54,.23,0x394852]]){
  const m=mesh(screen,new T.CircleGeometry(1,3),c,x,y,.058);m.scale.set(width,h,1);
 }
 for(const side of [-1,1]){
  const lamp=group(inside,side*w*.35,.249,-.14);lamp.name="frame-practical-spotlight";
  for(const [x,z] of [[-.18,.19],[.18,.19],[0,-.17]])bough(lamp,[0,.49,0],[x,.012,z],.021,ink);
  cyl(lamp,0,.445,0,.033,.033,.87,metal,8);
  const head=group(lamp,0,.905,0);head.rotation.y=-side*.48;head.rotation.x=.09;
  inkBox(head,0,0,0,.34,.25,.25,ink);
  luminous(box(head,0,0,.132,.245,.163,.018,cream),0xffd592);
  for(const sign of [-1,1]){const flap=box(head,sign*.177,0,.157,.074,.24,.032,ink);flap.rotation.y=-sign*.46;}
 }
 const chest=group(inside,-w*.375,.249,d*.34);chest.name="frame-flight-case";
 inkBox(chest,0,.155,0,.91,.30,.44,ink);
 for(const x of [-.39,.39])box(chest,x,.156,.228,.050,.28,.028,metal);
 for(const x of [-.21,.21])box(chest,x,.161,.235,.072,.099,.026,brass);
 const slate=group(chest,.09,.42,-.025);slate.rotation.x=-.28;slate.rotation.z=-.11;
 inkBox(slate,0,0,0,.50,.30,.053,ink);
 box(slate,0,.175,0,.51,.079,.060,cream);
 for(let j=0;j<4;j++){const stripe=box(slate,(j-1.5)*.104,.174,.034,.040,.073,.01,ink);stripe.rotation.z=-.45;}
 for(const y of [-.068,.013])box(slate,0,y,.029,.34,.014,.009,cream);
 const chair=group(inside,w*.383,.246,d*.31);chair.name="frame-directors-chair";chair.rotation.y=-.21;
 for(const side of [-1,1]){
  const x=side*.265;
  bough(chair,[x,.015,-.19],[x,.38,.17],.028,0xca8864);
  bough(chair,[x,.014,.22],[x,.66,-.18],.028,0xca8864);
  box(chair,x,.49,.009,.081,.039,.42,0xd6a07a);
 }
 box(chair,0,.368,.01,.52,.053,.39,red);box(chair,0,.615,-.177,.51,.19,.052,red);
 const obj=group(inside,0,.27,.32);obj.name="frame-vintage-film-camera";
 obj.userData.exhibitIndex=0;obj.userData.batchBoundary=true;
 cyl(obj,0,-.012,0,.90,.94,.038,0x684452,24);
 for(const [x,z] of [[-.62,.37],[.60,.40],[.04,-.52]]){
  bough(obj,[0,.58,0],[x,.07,z],.043,ink);
  bough(obj,[x*.54,.335,z*.54],[x,.093,z],.035,metal);
  box(obj,x,.043,z,.15,.061,.15,ink);
 }
 cyl(obj,0,.558,0,.205,.165,.16,brass,16);
 const head=group(obj,0,.806,0);head.rotation.y=-.19;
 rounded(head,0,0,0,.85,.43,.60,0x3d3b46,.058);
 rounded(head,.033,.004,.264,.74,.34,.107,ink,.040);
 for(const [x,y,r] of [[-.238,.343,.240],[.243,.319,.196]]){
  const reel=cyl(head,x,y,-.032,r,r,.190,ink,24);reel.rotation.x=Math.PI/2;
  const disk=cyl(head,x,y,.075,r*.87,r*.87,.058,metal,24);disk.rotation.x=Math.PI/2;
  for(let j=0;j<5;j++){
   const theta=j*Math.PI*.4;
   mesh(head,new T.CircleGeometry(r*.156,10),ink,x+Math.cos(theta)*r*.61,y+Math.sin(theta)*r*.61,.106);
  }
  mesh(head,new T.CircleGeometry(r*.18,12),brass,x,y,.110);
 }
 for(const [z,r,len,color] of [[.34,.177,.15,metal],[.46,.147,.15,ink],[.56,.201,.088,brass],[.63,.165,.059,ink]]){
  const barrel=cyl(head,-.03,0,z,r,r,len,color,24);barrel.rotation.x=Math.PI/2;
 }
 const glass=mesh(head,new T.CircleGeometry(.127,28),0x548294,-.03,0,.664);
 glass.material=new T.MeshBasicMaterial({color:0x548294,toneMapped:false});glass.userData.batchBoundary=true;
 mesh(head,new T.CircleGeometry(.025,12),0xe5f6e7,-.076,.047,.667);
 inkBox(head,.53,.003,-.126,.25,.122,.129,ink);
 const anchor=group(obj,0,1.18,.26);
 const corners=[];
 for(const x of [-.75,.75])for(const y of [.038,1.41])for(const z of [-.58,.73])corners.push(new T.Vector3(x,y,z));
 batchStatic(obj);batchStatic(inside);
 return {object:obj,anchor,corners,setHighlighted(on){glass.material.color.setHex(on?0x91e6eb:0x548294);}};
}

const awardsPaint={
 stone:0xe3cdaa,ivory:0xf2e3c4,brass:0xcfab6d,brassBright:0xeaca8d,
 dark:0x343e45,green:0x57726a,glass:0x627f84,glassDark:0x4d626a,
 wood:0x966e50,oak:0xbf9772,paper:0xf0e1bc,ink:0x4a4749,
};
function awardStar(p,x,y,z,r,color,rotation=0){
 const shape=new T.Shape(),points=10;
 for(let j=0;j<points;j++){
  const a=Math.PI/2+j*Math.PI/5,d=j%2?r*.465:r;
  if(j===0)shape.moveTo(Math.cos(a)*d,Math.sin(a)*d);
  else shape.lineTo(Math.cos(a)*d,Math.sin(a)*d);
 }
 shape.closePath();
 const star=mesh(p,new T.ExtrudeGeometry(shape,{depth:r*.14,bevelEnabled:true,bevelThickness:r*.037,bevelSize:r*.046,bevelSegments:1,steps:1}),color,x,y,z);
 star.rotation.z=rotation;
 return star;
}
function awardsPavilion(town){
 const a=awardsPaint,g=group(town,0,0,-.49);
 g.name="achievements-awards-pavilion";g.userData.facet="achievements";
 const deck=.265;
 inkBox(g,0,.076,0,5.76,.27,3.95,a.stone);
 rounded(g,0,.214,0,5.67,.084,3.87,a.ivory,.045);
 const roof=group(g,0,2.57,0);roof.name="awards-pavilion-roof";roof.userData.batchBoundary=true;
 for(const [y,w,d,h,color] of [[0,6.02,4.15,.143,a.dark],[.093,5.95,4.08,.059,a.brassBright],[.184,5.47,3.70,.141,a.green],[.304,4.91,3.28,.105,a.dark],[.370,4.78,3.17,.036,a.brass]]){
  inkBox(roof,0,y,0,w,h,d,color);
 }
 for(const z of [-1.79,1.79])box(roof,0,.191,z,4.91,.026,.054,a.brassBright);
 const walls=[];
 const specs=[[0,1.78,"x",1,.12,5.52],[0,-1.78,"x",-1,.27,5.52],[-2.74,0,"z",1,.19,3.50],[2.74,0,"z",-1,.23,3.50]];
 for(const [n,[x,z,axis,sign,delay,w]] of specs.entries()){
  const pivot=group(g,x,deck,z);pivot.name="awards-pavilion-wall-"+["front","back","west","east"][n];
  pivot.userData.batchBoundary=true;walls.push({pivot,axis,sign,delay});
  const wall=group(pivot);wall.rotation.y=axis==="x"?(sign<0?Math.PI:0):(-sign*Math.PI/2);
  const front=n===0||n===1;
  inkBox(wall,0,1.055,.023,w,2.11,.117,a.glassDark);
  const cells=front?7:5;
  for(let j=0;j<cells;j++){
   const px=(j-(cells-1)*.5)*w/cells;
   inkBox(wall,px,.884,.082,w/cells-.07,1.70,.056,j%2?a.glass:0x58747a);
   box(wall,px,.425,.116,w/cells-.11,.020,.012,a.brass);
   if(j===0||j===cells-1)for(const y of [.62,1.33])box(wall,px,y,.117,w/cells-.12,.028,.015,a.brass);
  }
  for(const px of [-w*.469,w*.469,...(front?[-1.18,1.18]:[0])]){
   inkBox(wall,px,1.063,.157,.246,2.14,.260,a.stone);
   rounded(wall,px,1.055,.289,.142,1.86,.048,a.ivory,.015);
   for(const y of [.133,1.994])inkBox(wall,px,y,.188,.307,.101,.313,a.brass);
  }
  for(const [y,height,col] of [[.135,.16,a.dark],[1.850,.084,a.stone],[2.094,.113,a.ivory]]){
   inkBox(wall,0,y,.092,w+.105,height,.247,col);
  }
  if(front){
   rounded(wall,0,.890,.134,1.31,1.52,.097,a.dark,.034);
   for(const dx of [-1,1]){
    rounded(wall,dx*.302,.893,.181,.55,1.44,.032,a.glass,.014);
    bough(wall,[dx*.084,.68,.206],[dx*.084,.95,.206],.022,a.brass);
   }
   const marquee=group(wall,0,1.827,.209);
   for(const [r,col,depth] of [[.338,a.dark,.071],[.277,a.brass,.036],[.235,a.green,.032]]){
    const ring=cyl(marquee,0,0,.095+(.338-r)*.6,r,r,depth,col,22);ring.rotation.x=Math.PI/2;
   }
   awardStar(marquee,0,0,.191,.150,a.brassBright);
   for(const sign of [-1,1])for(let j=0;j<3;j++){
    const px=sign*(.42+j*.163);
    const tail=box(marquee,px,.013,.112,.126,.023,.019,a.brassBright);tail.rotation.z=sign*.22;
   }
  }
  const lining=group(wall);lining.translateZ(-.173);lining.userData.batchBoundary=true;
  wallLining(lining,0,0,w-.025,2.075,a.wood);
  lining.visible=false;walls.at(-1).lining=lining;
 }
 g.userData.awards={deck,roof,walls};
 return g;
}
function awardForecourt(island){
 const a=awardsPaint,court=group(island,0,0,0);court.name="island-theme-achievements";court.userData.facet=court.name;
 for(const sign of [-1,1]){
  const plinth=group(court,sign*3.81,.730,2.365);
  rounded(plinth,0,.065,0,.92,.13,.74,a.stone,.06);
  rounded(plinth,0,.293,0,.76,.343,.59,a.dark,.039);
  rounded(plinth,0,.478,0,.82,.068,.63,a.ivory,.025);
  const badge=group(plinth,0,.746,0);badge.rotation.y=-sign*.20;
  const disk=cyl(badge,0,0,0,.295,.295,.08,a.green,24);disk.rotation.x=Math.PI/2;
  const rim=mesh(badge,new T.TorusGeometry(.278,.026,7,30),a.brass,0,0,.052);
  awardStar(badge,0,0,.056,.183,a.brassBright);
  for(const dx of [-1,1]){
   const planter=group(court,sign*4.10+dx*.49,.742,-2.31);
   cyl(planter,0,.173,0,.28,.217,.34,a.stone);
   for(let j=0;j<4;j++){
    const shrub=sphere(planter,(j%2-.5)*.25,.38+(j%3)*.10,(j-1.5)*.115,.25,j%2?0x698373:0x78947a);
    shrub.scale.set(.89,.65,1.05);
   }
  }
 }
}
function awardsFoldout(hall){
 const a=awardsPaint,{roof,walls}=hall.userData.awards;
 const focus=group(hall,0,1.04,.31);
 const stagedEye=new T.Vector3(),stagedLook=new T.Vector3();
 let room,props=[];
 const show=(u,a,b)=>T.MathUtils.smoothstep(u,a,b);
 function interiorPose(eye,look,progress,portrait,aspect){
  const blend=show(progress,.065,1),fit=Math.max(1,.63/Math.max(.30,aspect));
  hall.localToWorld(stagedEye.set(portrait?.18:.39,1.48+(portrait?7.04:6.75)*fit,.37+(portrait?9.15:8.38)*fit));
  focus.getWorldPosition(stagedLook);
  eye.lerp(stagedEye,blend);look.lerp(stagedLook,blend);
 }
 function furnishingCup(parent,metal,bright,silver=false){
  const stem=.45+(silver?.045:0),r=silver?.265:.303;
  cyl(parent,0,.074,0,.286,.337,.111,a.dark,18);
  cyl(parent,0,.143,0,.224,.248,.049,bright,22);
  cyl(parent,0,.189,0,.094,.112,.075,metal,22);
  cyl(parent,0,.289,0,.055,.089,.170,bright,20);
  cyl(parent,0,.374,0,.123,.065,.051,metal,20);
  const profile=[[.04,0],[.12,0],[.173,.060],[r*.84,.172],[r,.313],[r,.367],[r-.034,.369],[r-.039,.329],[r*.72,.194],[.115,.113],[.04,.109]];
  const bowl=mesh(parent,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),28),metal,0,stem,0);
  const lip=mesh(parent,new T.TorusGeometry(r-.011,.018,7,30),bright,0,stem+.357,0);lip.rotation.x=Math.PI/2;
  for(const sign of [-1,1]){
   const x=sign*r;
   const line=new T.CubicBezierCurve3(new T.Vector3(x,stem+.330,0),new T.Vector3(sign*(r+.34),stem+.395,.023),new T.Vector3(sign*(r+.20),stem+.069,.01),new T.Vector3(sign*.150,stem+.055,0));
   mesh(parent,new T.TubeGeometry(line,15,.035,8,false),bright,0,0,0);
  }
  if(!silver)awardStar(parent,0,stem+.197,.273,.104,a.brassBright);
 }
 function bronzeMedal(parent){
  rounded(parent,0,.087,.027,.62,.134,.56,a.dark,.033);
  const panel=group(parent,0,.136,0);panel.rotation.x=-.165;
  const plaque=rounded(panel,0,.428,-.025,.61,.803,.076,a.green,.052);
  for(const sign of [-1,1]){
   bough(panel,[sign*.154,.730,.037],[sign*.048,.435,.049],.051,sign===1?0xb2735b:0x7c6268);
  }
  const disc=cyl(panel,0,.344,.063,.193,.193,.073,0x9a624a,27);disc.rotation.x=Math.PI/2;
  const rim=mesh(panel,new T.TorusGeometry(.155,.019,7,28),0xd4a17a,0,.344,.108);
  awardStar(panel,0,.343,.112,.110,0xcd9670);
 }
 function certificates(parent){
  rounded(parent,0,.098,0,1.12,.145,.69,a.dark,.046);
  const frames=[[-.299,.39,-.08,-.17,.49],[.300,.39,-.077,.17,.49],[0,.517,.057,-.045,.67]];
  for(const [x,y,z,lean,w] of frames){
   const p=group(parent,x,y,z);p.rotation.set(-.29,0,lean);
   const h=w*1.16;
   rounded(p,0,0,0,w,h,.091,a.wood,.035);
   rounded(p,0,0,.049,w*.87,h*.873,.023,a.brassBright,.018);
   rounded(p,0,0,.062,w*.80,h*.79,.021,a.paper,.016);
   box(p,0,h*.205,.076,w*.48,.027,.013,a.ink);
   for(let j=0;j<3;j++)box(p,0,h*(.101-j*.084),.076,w*(j===1?.40:.56),.012,.009,0x9c8776);
   const seal=cyl(p,.13,-h*.259,.082,w*.076,w*.076,.009,0xbc806a,12);seal.rotation.x=Math.PI/2;
  }
 }
 function mSharpTerminal(parent){
  // A little working-space terminal, not a fifth trophy. The M# glyph is
  // modeled rather than a size-sensitive texture on the illuminated screen.
  const caseColor=0x4a6068,bezel=0x344047,screenDark=0x243f43,light=0x9de6cb;
  const terminal=group(parent);terminal.name="awards-m-sharp-terminal";
  rounded(terminal,0,.093,-.021,.87,.148,.65,a.dark,.049);
  rounded(terminal,0,.173,-.106,.75,.076,.48,caseColor,.031);
  const monitor=group(terminal,0,.296,-.137);monitor.rotation.x=-.145;
  rounded(monitor,0,.272,-.007,1.013,.560,.429,caseColor,.065);
  rounded(monitor,0,.271,.217,.976,.516,.069,bezel,.045);
  rounded(monitor,0,.280,.254,.839,.414,.026,screenDark,.031);
  // Cyan scan strokes and a single glyph give the exhibit its silhouette
  // without relying on the tour overlay to tell it apart.
  for(let j=0;j<7;j++)box(monitor,0,.131+j*.047,.271,.747,.006,.005,0x345459);
  const mark=group(monitor,0,.27,.279);mark.name="awards-terminal-m-sharp-mark";
  const stroke=(x1,y1,x2,y2,width=.025)=>{
   const ink=box(mark,(x1+x2)*.5,(y1+y2)*.5,0,Math.hypot(x2-x1,y2-y1)+.015,width,.012,light);
   ink.rotation.z=Math.atan2(y2-y1,x2-x1);
   luminous(ink,light);
  };
  for(const [x1,y1,x2,y2] of [
   [-.244,-.091,-.244,.105],[-.244,.105,-.146,-.017],[-.146,-.017,-.050,.105],[-.050,.105,-.050,-.091],
   [.052,-.101,.107,.096],[.136,-.101,.191,.096],[.040,-.030,.204,-.030],[.063,.039,.222,.039]
  ])stroke(x1,y1,x2,y2);
  luminous(box(monitor,.335,.096,.275,.062,.010,.009,0x78ac9f),0x78ac9f);
  for(let j=0;j<5;j++)box(monitor,0,.124+j*.045,-.233,.594,.013,.011,0x3a4e55);
  const keyboard=group(terminal,0,.146,.264);keyboard.rotation.x=-.205;
  rounded(keyboard,0,0,0,.728,.075,.284,caseColor,.027);
  for(let row=0;row<3;row++)for(let col=0;col<9;col++){
   rounded(keyboard,(col-4)*.071,.040,(row-1)*.064,.055,.013,.044,
    (row===2&&col>1&&col<7)?0xb7d0c8:0x9caaa1,.006);
  }
  rounded(keyboard,.209,.04,.087,.106,.013,.049,0xd7a479,.007);
  for(const x of [-.338,.338])box(keyboard,x,-.010,.071,.028,.013,.119,bezel);
 }
 function vaultOneLockbox(parent){
  // A miniature bank vault: graphite steel, inset door, brass bolts and
  // a real modeled three-spoke handwheel. This is a display prop only.
  const navy=0x40515f,steel=0x657d8a,alloy=0x9caeb0,light=0xe5c07b;
  const vault=group(parent);vault.name="awards-vaultone-lockbox";
  vault.rotation.y=.085;
  for(const x of [-.35,.35])rounded(vault,x,.066,-.016,.190,.128,.56,a.dark,.026);
  rounded(vault,0,.394,-.043,.982,.668,.650,navy,.063);
  rounded(vault,0,.396,.285,.903,.593,.099,a.dark,.050);
  rounded(vault,0,.395,.348,.796,.508,.071,steel,.037);
  rounded(vault,0,.395,.390,.681,.411,.034,navy,.029);
  for(const x of [-.289,.289])for(const y of [.236,.554]){
   const bolt=cyl(vault,x,y,.413,.023,.023,.025,alloy,8);bolt.rotation.x=Math.PI/2;
  }
  for(const y of [.257,.531]){
   rounded(vault,.404,y,.363,.076,.093,.093,alloy,.019);
   cyl(vault,.411,y,.401,.029,.029,.11,a.dark,8);
  }
  const wheel=group(vault,-.082,.395,.430);wheel.name="awards-vaultone-handwheel";
  const rim=mesh(wheel,new T.TorusGeometry(.152,.027,8,24),light,0,0,.035);
  const hub=cyl(wheel,0,0,.035,.050,.050,.085,alloy,12);hub.rotation.x=Math.PI/2;
  for(let i=0;i<3;i++){
   const t=i*Math.PI*2/3+.39;
   bough(wheel,[0,0,.038],[Math.sin(t)*.137,Math.cos(t)*.137,.034],.021,light);
  }
  rounded(vault,.202,.397,.418,.133,.082,.024,a.dark,.014);
  luminous(box(vault,.203,.414,.435,.078,.013,.006,0x9fd6c4),0x9fd6c4);
  for(let i=0;i<3;i++)box(vault,.178+i*.024,.383,.435,.012,.014,.006,alloy);
 }
 function freshlineBasket(parent){
  const sage=0x729184,deep=0x46685f,cream=0xe2ca9a;
  const basket=group(parent);basket.name="awards-freshline-basket";basket.rotation.y=-.084;
  const lowX=.424,lowZ=.252,topX=.485,topZ=.307;
  rounded(basket,0,.070,.017,.913,.120,.586,deep,.058);
  for(const sign of [-1,1]){
   for(const side of [-1,1]){
    bough(basket,[sign*lowX,.118,side*lowZ],[sign*topX,.390,side*topZ],.036,sage);
   }
   for(let i=-3;i<=3;i++)bough(basket,[i*.120,.110,sign*lowZ],[i*.132,.386,sign*topZ],.023,sage);
   for(let i=-1;i<=1;i++)bough(basket,[sign*lowX,.110,i*.116],[sign*topX,.386,i*.133],.026,sage);
   rounded(basket,0,.399,sign*topZ,.998,.062,.070,sage,.025);
   rounded(basket,sign*topX,.398,0,.074,.063,.593,sage,.029);
  }
  for(const side of [-1,1]){
   const curl=new T.CubicBezierCurve3(new T.Vector3(-.426,.402,0),new T.Vector3(-.369,.82,side*.043),new T.Vector3(.369,.82,side*.043),new T.Vector3(.426,.402,0));
   mesh(basket,new T.TubeGeometry(curl,16,.029,8,false),cream,0,0,0);
   const grip=rounded(basket,.01,.704,side*.031,.228,.076,.048,a.wood,.023);
  }
  const bottle=group(basket,-.237,.160,-.09);bottle.rotation.z=.22;
  const glass=0xb3ccc4;
  rounded(bottle,0,.166,0,.204,.246,.183,glass,.043);
  cyl(bottle,0,.310,0,.054,.101,.080,glass,12);
  cyl(bottle,0,.361,0,.053,.053,.054,0xd3b17d,12);
  rounded(bottle,0,.172,.092,.119,.087,.023,cream,.012);
  for(const [x,y,z,r,col] of [[.192,.258,.068,.107,0xc87f63],[.305,.279,-.052,.105,0xd3a66d],[.063,.291,-.084,.097,0xa2ae70]]){
   sphere(basket,x,y,z,r,col);
   const leaf=sphere(basket,x+.028,y+r*.80,z,.068,deep);leaf.scale.set(.90,.254,.52);leaf.rotation.z=.33;
  }
  const tag=group(basket,0,.281,.331);tag.name="awards-freshline-produce-tag";
  rounded(tag,0,0,0,.333,.185,.035,cream,.026);
  const seed=sphere(tag,0,.011,.023,.066,deep);seed.scale.set(.57,.95,.14);seed.rotation.z=-.52;
  bough(tag,[-.044,-.045,.032],[.029,.058,.033],.010,0xb8c29a);
 }
 function furnish(){
  if(room)return props;
  room=group(hall);room.name="awards-open-gallery";room.visible=false;room.userData.batchBoundary=true;
  const floor=group(room);
  inkBox(floor,0,.281,.06,5.48,.07,3.50,a.ivory);
  for(let j=-4;j<=4;j++)box(floor,j*.574,.321,.07,.009,.009,3.45,0xc8b18d);
  for(let j=-3;j<=3;j++)box(floor,0,.321,j*.46,5.42,.009,.010,0xc8b18d);
  rounded(floor,0,.328,.458,1.78,.023,2.76,a.green,.143);
  for(const sign of [-1,1]){
   box(floor,sign*.75,.345,.482,.022,.009,2.53,a.brass);
   const bench=group(floor,sign*2.98,.328,-.64);bench.rotation.y=sign*1.43;
   for(const side of [-1,1])inkBox(bench,side*.233,.090,0,.082,.18,.27,a.dark);
   rounded(bench,0,.203,0,.68,.095,.39,a.oak,.027);
  }
  batchStatic(floor);
  // Three stepped rows preserve the cup/medal positions and separate the
  // models and their click targets even at the phone's portrait angle.
  const exhibits=[
   [0,-1.23,.14,"gold"],[-1.68,.14,.06,"silver"],[1.68,.14,.06,"bronze"],
   [-.87,1.48,.015,"certificates"],[.87,1.48,.015,"m-sharp"],
   [-1.87,-1.45,.104,"vaultone"],[1.87,-1.45,.104,"freshline"],
  ];
  for(const [i,[x,z,step,key]] of exhibits.entries()){
   const object=group(room,x,.34,z);object.name="awards-exhibit-"+key;
   object.userData.exhibitIndex=i;object.userData.batchBoundary=true;
   const tone=[a.brassBright,0xc0d9dd,0xd8a080,0xcabd9a,0x96dcc9,0xa9bbd4,0xb8ca95][i];
   const wide=i===3||i===4;
   const base=cyl(object,0,.077+step*.5,0,wide?.639:.56,wide?.66:.59,.154+step,a.dark,20);
   const wood=rounded(object,0,.165+step,0,wide?1.21:1.05,.058,wide?.82:.963,a.oak,.045);
   const accent=cyl(object,0,.125+step,0,wide?.645:.571,wide?.647:.575,.022,tone,20);
   accent.material=new T.MeshBasicMaterial({color:tone,toneMapped:false});accent.userData.batchBoundary=true;
   const item=group(object,0,.187+step,0);item.name="awards-item-"+key;
   if(i<2)furnishingCup(item,i?0x9caeb7:0xc9a156,tone,!!i);
   else if(i===2)bronzeMedal(item);
   else if(i===3)certificates(item);
   else if(i===4)mSharpTerminal(item);
   else if(i===5)vaultOneLockbox(item);
   else freshlineBasket(item);
   const anchor=group(object,0,[.96,.88,.75,.80,.67,.595,.630][i]+step,.106);
   const corners=[];
   for(const px of (wide?[-.63,.63]:[-.55,.55]))for(const yy of [.14,[1.11,1.08,.98,1.12,1.08,.961,.960][i]+step])for(const pz of [-.39,.51])corners.push(new T.Vector3(px,yy,pz));
   batchStatic(object);props.push({object,anchor,corners,setHighlighted:on=>accent.material.color.setHex(on?0xffefd3:tone)});
  }
  return props;
 }
 function prepare(){for(const {pivot,lining} of walls){batchStatic(lining);batchStatic(pivot);}batchStatic(roof);batchStatic(hall);}
 function setOpen(u){
  const hidden=show(u,.036,.42);
  roof.scale.set(1-.33*hidden,1-.98*hidden,1-.33*hidden);
  roof.position.y=2.57-.75*hidden;roof.visible=hidden<1;
  for(const {pivot,lining,axis,sign,delay} of walls){
   pivot.rotation[axis]=sign*Math.PI/2*show(u,delay,.94);
   lining.visible=u>delay+.07;
  }
  if(room){
   room.visible=u>.22;const appear=show(u,.55,.95);
   for(const {object} of props){object.visible=appear>.012;object.position.y=.34-.52*(1-appear);}
  }
 }
 return {focus,interiorPose,prepare,setOpen,furnish,walls: walls.map(({pivot})=>pivot),roof};
}

function openingBuilding(town,shell,i){
 if(i===2)return bitePayServiceCourt(shell);
 if(i===7)return deccanFoldout(town,shell);
 if(i===8)return oviyaLotusFoldout(shell);
 if(i===5)return skyClubFoldout(shell);
 if(i===6)return keeperFoldout(shell);
 if(i===4)return caseLabFoldout(shell);
 if(i===0)return casinoFoldout(town,shell);
 if(i===3)return studioFoldout(town,shell);
 if(i===9)return scDevFoldout(shell);
 if(i===10)return awardsFoldout(shell);
 if(i===1)town=shell.parent; // Keep the hinged shell aligned with its forecourt.
 const [w,d]=[[5.95,3.38],[5.53,2.79],[5.82,2.52],[4.43,2.59],[3.15,2.54],[3.74,2.09],[2.17,1.98],[5.76,3.04],null,[6.52,3.02]][i];
 const x=shell.position.x,z=shell.position.z;
 const focus=group(town,x,.72,z);
 const hinge=group(town,x,.10,z-d*.52);hinge.userData.batchBoundary=true;
 hinge.add(shell);shell.position.set(0,-.10,d*.52);
 let inside, props=[];
 function furnish(count){
  if(inside)return props;
  inside=group(town,x,.09,z);inside.visible=false;
  if(i===1){props=[furnishFrameSet(inside,w,d)];return props;}
  const accent=[0x895244,0x567583,0x4e8478,0xa9686d,0x65618a,0x567965,0xa45d47,0x477baa,0,0x9a6550][i],frame=i===7?0x354754:i===9?0x605550:0x594456;
  inkBox(inside,0,.07,0,w,.22,d,frame);
  inkBox(inside,0,.205,0,w*.97,.08,d*.96,i===7?0xa6bac4:0xd4ae7d);
  for(let row=1;row<8;row++)box(inside,0,.249,d*(row/8-.5),w*.95,.012,.018,i===7?0x7792a3:0x9a704f);
  inkBox(inside,0,.53,-d*.45,w*.98,.60,.12,accent);
  inkBox(inside,0,.854,-d*.45,w,.085,.16,0xe5c09a);
  for(const side of [-1,1]){
   inkBox(inside,side*w*.48,.385,-d*.083,.13,.40,d*.76,frame);
   inkBox(inside,side*w*.48,.607,-d*.083,.16,.07,d*.79,0xe5c09a);
  }
  box(inside,0,.255,d*.27,w*.70,.015,d*.25,accent);
  for(let j=0;j<count;j++){
   const px=(j-(count-1)*.5)*w/(count+1),obj=group(inside,px,.27,(j%2?-.15:.12)*d);
   obj.scale.setScalar(Math.min(1.18,w/(count*1.24)));
   obj.userData.exhibitIndex=j;
   inkBox(obj,0,.14,0,i===7?1.44:.82,.29,.71,i===7?0x354957:0x94664d);
   inkBox(obj,0,.32,0,i===7?1.59:.93,.09,.82,i===7?0xc2d6db:0xe4bf89);
   addExhibit(obj,i,j,accent);
   const anchor=group(obj,0,i===0?.69:1.04,0);
   batchStatic(obj);props.push({object:obj,anchor});
  }
  return props;
 }
 function prepare(){batchStatic(hinge);}
 function setOpen(amount){
  const u=Math.max(0,Math.min(1,amount)),turn=u*u*(3-2*u);
  hinge.rotation.x=-1.23*turn;
  if(inside){
   inside.visible=u>.08;
   const reveal=Math.min(1,Math.max(.01,(u-.09)/.48));
   for(const {object} of props)object.position.y=.27-.41*(1-reveal)**2;
  }
 }
 return {hinge,focus,prepare,furnish,setOpen};
}
function addExhibit(p,i,j,accent){
 const bone=0xffe6bb,mint=0xace0ae,ink=0x302a46;
 const book=(x,color,rot=0)=>{
  const cover=group(p,x,.60,0);cover.rotation.z=rot;
  luminous(box(cover,0,0,0,.43,.49,.12,color),color);
  box(cover,.016,-.02,.072,.35,.41,.036,bone);
  box(cover,-.18,0,.093,.07,.46,.019,color);
  for(let row=0;row<3;row++)box(cover,.033,.11-row*.09,.094,.20-row*.025,.018,.018,ink);
 };
 if(i===0&&j===0){
  // Fan three oversize cards, with colored suit marks, toward the dock.
  const fan=group(p,0,.63,.03);fan.rotation.x=-.32;
  for(let k=0;k<3;k++){
   const card=group(fan,(k-1)*.25,0,k*.062);
   card.rotation.z=(1-k)*.25;
   inkBox(card,0,0,0,.37,.53,.047,0x615461);
   luminous(box(card,0,0,.027,.335,.488,.012,bone),bone);
   const suit=k===1?0xbb3952:ink;
   luminous(mesh(card,new T.CircleGeometry(.10,4),suit,.015,0,.036),suit);
   luminous(box(card,-.099,.145,.038,.044,.058,.013,suit),suit);
  }
 }else if(i===0&&j===1){
  for(const [x,c,rook] of [[-.20,0x534664,true],[.22,0xe6ca9a,false]]){
   cyl(p,x,.432,0,.146,.188,.13,c,12);
   cyl(p,x,.57,0,.09,.132,.21,c,12);
   if(rook){
    cyl(p,x,.705,0,.14,.105,.115,c,12);
    for(let k=0;k<4;k++)box(p,x+Math.sin(k*Math.PI/2)*.102,.78,Math.cos(k*Math.PI/2)*.102,.085,.07,.085,c);
   }else{
    cyl(p,x,.70,0,.117,.079,.05,c,12);sphere(p,x,.79,0,.103,c);
   }
  }
 }else if(i===0&&j===2){
  // One red player pawn, not a miniature board.
  const vermilion=0xd84c57,lightRed=0xff847b,foot=0x8d313f;
  cyl(p,0,.428,0,.192,.211,.059,foot,24);
  cyl(p,0,.471,0,.178,.189,.048,vermilion,24);
  cyl(p,0,.595,0,.095,.166,.211,vermilion,24);
  cyl(p,0,.707,0,.112,.085,.049,lightRed,24);
  const head=sphere(p,0,.819,0,.133,vermilion);
  head.scale.set(.97,1.05,.97);
  const spot=sphere(p,-.048,.856,.112,.036,lightRed);spot.scale.set(.77,1,.40);
 }else if(i===0&&j===3){
  // A freestanding disc rack. Recessed cells read at the zoomed-out camera angle.
  const rack=group(p,0,.728,.045);rack.rotation.x=-.23;
  inkBox(rack,0,0,0,.80,.60,.102,0x3a536f);
  box(rack,0,-.28,.020,.83,.065,.165,0x2c394d);
  for(let r=0;r<4;r++)for(let k=0;k<5;k++){
   const x=(k-2)*.143,y=(r-1.5)*.123;
   const cell=mesh(rack,new T.CircleGeometry(.052,12),ink,x,y,.055);
   luminous(cell,0x283045);
   if(r===0||r===1&&k>0&&k<4||r===2&&k===2){
    const disc=mesh(rack,new T.CircleGeometry(.043,12),(k+r)%2?0xe08a5c:0xb64d61,x,y,.06);
    luminous(disc,(k+r)%2?0xe08a5c:0xb64d61);
   }
  }
 }else if(i===0&&j===4){
  // Two properties and a silver coin stack on a tilted street tile.
  const tile=group(p,.02,.445,0);
  inkBox(tile,0,0,0,.73,.094,.66,0x425760);
  box(tile,0,.051,0,.65,.014,.59,0x9db09d);
  box(tile,0,.061,.098,.64,.009,.09,0x6b787c);
  for(const [x,z,w,h,c] of [[-.17,-.08,.23,.28,0xb05f62],[.155,-.121,.23,.45,0x547989]]){
   inkBox(tile,x,h/2+.053,z,w,h,.23,c);
   inkBox(tile,x,h+.054,z,w+.026,.05,.26,ink);
   for(let r=0;r<Math.floor(h/.095);r++)box(tile,x,.124+r*.095,z+.121,.133,.036,.012,bone);
  }
  for(let k=0;k<4;k++)cyl(tile,.225,.065+k*.022,.185,.087,.087,.019,0xc3c9cf,16);
 }else if(i===0&&j===5){
  // A toy grid, a few colored pegs, and a ship-shaped playing token.
  const grid=group(p,0,.615,.015);grid.rotation.x=-.62;
  inkBox(grid,0,0,0,.75,.65,.090,0x374e67);
  box(grid,0,0,.049,.685,.579,.016,0x6889a4);
  for(let k=-2;k<=2;k++){
   box(grid,k*.13,0,.059,.012,.57,.009,0x485f7b);
   box(grid,0,k*.105,.059,.67,.012,.009,0x485f7b);
  }
  inkBox(grid,-.080,-.075,.082,.32,.094,.052,0x313c54);
  inkBox(grid,-.10,-.075,.115,.14,.06,.036,0xa5b5bb);
  for(const [x,y,c] of [[-.21,.18,0xf1e8dc],[.077,.027,0xd95762],[.21,.178,0xf1e8dc],[.207,-.180,0xd95762]]){
   const peg=sphere(grid,x,y,.082,.037,c);peg.scale.z=.63;
  }
 }
 else if(i===1){
  inkBox(p,0,.56,0,.68,.34,.15,ink);
  luminous(box(p,0,.755,.007,.68,.091,.17,bone),bone);
  for(let k=0;k<4;k++){const q=box(p,(k-1.5)*.147,.77,.100,.06,.07,.018,ink);q.rotation.z=-.49;}
  box(p,0,.57,.09,.42,.036,.04,bone);
 }else if(i===2){
  inkBox(p,0,.63,0,.37,.56,.10,ink);
  luminous(box(p,0,.637,.057,.31,.47,.028,0x81c4ac),0x81c4ac);
  inkBox(p,0,.532,.075,.16,.08,.025,ink);
 }else if(i===9){
  p.name="scdev-maker-desk";
  const c=group(p,0,.365,0),screen=group(c,0,.449,-.095);screen.rotation.x=-.19;
  rounded(screen,0,0,0,.91,.539,.079,0x293d48,.033);
  luminous(box(screen,0,0,.044,.826,.453,.018,0x273d45),0x263c46);
  const line=(x,y,w,col)=>luminous(box(screen,x,y,.058,w,.029,.009,col),col);
  line(-.132,.151,.401,0x92c9b0);line(.002,.071,.49,0xe3b890);
  line(-.066,-.005,.31,0x9abbd4);line(.008,-.086,.542,0xe3b890);
  rounded(c,0,.028,.114,.895,.047,.485,0xa5aead,.019);
  for(let k=0;k<3;k++)box(c,0,.056,.064+k*.053,.711,.013,.031,0x555c5d);
  box(c,0,.057,.240,.256,.012,.120,0x7a858a);
  const book=group(c,.35,.080,.255);book.rotation.y=.29;
  inkBox(book,0,0,0,.240,.076,.279,0xb47961);
  box(book,0,.007,.138,.208,.043,.020,0xeadbc2);
 }else if(i===7&&j===1){
  // A catalog screen beside two packed orders, with a storefront-green accent.
  p.name="deccan-ecommerce-exhibit";
  const screen=group(p,-.27,.757,-.075);screen.rotation.x=-.20;
  rounded(screen,0,0,0,.83,.74,.111,0x263b42,.038);
  luminous(box(screen,0,0,.065,.746,.641,.018,0xe0e9da),0xe0e9da);
  luminous(box(screen,0,.247,.078,.718,.117,.013,0x476f61),0x476f61);
  for(let row=0;row<2;row++)for(let col=0;col<2;col++){
   const x=(col-.5)*.337,y=.084-row*.242,colr=[0xb68564,0x7a9ba0,0xcaab72,0x839f79][row*2+col];
   box(screen,x,y,.083,.285,.178,.015,colr);
   box(screen,x-.047,y-.112,.083,.173,.019,.017,0x5c7165);
  }
  box(p,-.27,.447,-.09,.14,.154,.11,0x3c5558);
  rounded(p,-.27,.379,-.035,.48,.056,.225,0x415c60,.015);
  for(const [x,y,z,w,h,d] of [[.387,.50,.102,.41,.30,.39],[.487,.755,.078,.28,.22,.27]]){
   const parcel=inkBox(p,x,y,z,w,h,d,0xc59764);parcel.rotation.y=-.14;
   box(p,x,y+h/2+.007,z,w*.23,.015,d*.91,0xe4bd80).rotation.y=-.14;
   box(p,x+.047,y,z+d/2-.006,.102,.079,.027,0xe7d9ba).rotation.y=-.14;
  }
 }else if(i===7){
  p.name="deccan-dashboard-exhibit";
  const monitor=group(p,0,.812,-.056);monitor.rotation.x=-.18;
  rounded(monitor,0,0,0,1.38,.803,.117,0x23394a,.042);
  luminous(box(monitor,0,.005,.065,1.261,.684,.020,0x21394c),0x21394c);
  luminous(box(monitor,-.492,.003,.081,.266,.678,.011,0x2f5571),0x2f5571);
  for(let k=0;k<4;k++)luminous(box(monitor,-.486,.196-k*.12,.097,.151-k%2*.036,.023,.012,0x91b8d8),k===0?0xc4def2:0x91b8d8);
  for(let k=0;k<3;k++){
   const x=-.17+k*.273;
   luminous(box(monitor,x,.205,.088,.231,.169,.013,0x33536a),0x33536a);
   luminous(box(monitor,x-.032,.227,.102,.105,.023,.010,0x92b2c1),0x92b2c1);
   luminous(box(monitor,x-.024,.171,.103,.124,.028,.010,0xc6e1ec),0xc6e1ec);
  }
  for(let k=0;k<5;k++){
   const h=[.077,.113,.085,.17,.212][k];
   luminous(box(monitor,-.20+k*.142,-.224+h/2,.089,.076,h,.015,0x63b5f3),0x63b5f3);
  }
  box(p,0,.513,-.065,.130,.180,.094,0x506976);
  rounded(p,0,.395,-.020,.476,.055,.228,0x4a5e6a,.016);
  rounded(p,0,.386,.247,.616,.028,.148,0x3b515e,.011);
 }else if(i===3){book(-.15,0x6c91a6,.22);book(.13,0xc57e86,-.22);}
 else if(i===4){book(0,accent,-.16);}
 else if(i===5){
  const color=j?0xf1d9a3:0x6d5061;
  cyl(p,0,.43,0,.14,.20,.14,color,12);
  cyl(p,0,.58,0,.08,.13,.26,color,12);
  sphere(p,0,.75,0,.093,color);
 }else{book(0,[mint,0x8cb4d8,0xf1c888][j],(j-1)*.12);}
}

// Bake stationary props into material batches so the sailing camera does not
// submit hundreds of individual trees and blocks on mobile.
export function batchStatic(root){
 root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(), groups=new Map(), used=[], outlines=[], stamps=new Map();
 root.traverse(m=>{// Keep the animated shell out of the world batch.
  for(let node=m;node&&node!==root;node=node.parent)if(node.userData.batchBoundary)return;
  // Terrain ribbons and the summit are already batched, with per-vertex tints.
  if(m.userData.inkStamp){
   const color=m.material.color.getHex(), bucket=stamps.get(color)||[];
   const g=m.geometry.clone().applyMatrix4(inverse.clone().multiply(m.matrixWorld));
   bucket.push(g.getAttribute("position").array);g.dispose();stamps.set(color,bucket);used.push(m);return;
  }
  if(!m.isMesh||Array.isArray(m.material)||m.material.transparent||m.material.vertexColors||m.material.userData.islandInk)return;
  const baked=inverse.clone().multiply(m.matrixWorld);
  if(m.userData.draftedEdge){
   const edge=new T.EdgesGeometry(m.geometry,32);
   edge.applyMatrix4(baked);outlines.push(edge.getAttribute("position").array);
   edge.dispose();
  }
  const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
  geo.applyMatrix4(baked);
  const bucket=groups.get(m.material)||{pos:[],norm:[],size:0};
  const p=geo.getAttribute("position").array,n=geo.getAttribute("normal").array;
  bucket.pos.push(p);bucket.norm.push(n);bucket.size+=p.length;groups.set(m.material,bucket);geo.dispose();used.push(m)
 });
 used.forEach(m=>{m.removeFromParent();m.geometry.dispose()});
 for(const [color,parts] of stamps){
  const buffer=new Float32Array(parts.reduce((n,a)=>n+a.length,0));let start=0;
  for(const a of parts){buffer.set(a,start);start+=a.length;}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(buffer,3));g.computeBoundingSphere();
  root.add(new T.LineSegments(g,new T.LineBasicMaterial({color,toneMapped:false})));
 }
 if(outlines.length){
  const buffer=new Float32Array(outlines.reduce((n,a)=>n+a.length,0));let start=0;
  for(const a of outlines){buffer.set(a,start);start+=a.length;}
  const lines=new T.BufferGeometry();lines.setAttribute("position",new T.BufferAttribute(buffer,3));lines.computeBoundingSphere();
  root.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:0x624653,transparent:true,opacity:.42,depthWrite:false})));
 }
 for(const [material,b] of groups){
  const p=new Float32Array(b.size),n=new Float32Array(b.size);let offset=0;
  b.pos.forEach((a,i)=>{p.set(a,offset);n.set(b.norm[i],offset);offset+=a.length});
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("normal",new T.BufferAttribute(n,3));g.computeBoundingSphere();root.add(new T.Mesh(g,material));
 }
}
