import * as T from "three";
// Azimuth and direction Y in the sky shader's angular chart. Both shaders
// use the same positions so the light path remains under the visible disk.
const moonAz=.25,moonY=.194,sunAz=.25,sunY=.205;
const moonUV=`vec2(${moonAz},${moonY})`,sunUV=`vec2(${sunAz},${sunY})`;
// Original night-sky illustration in view direction: stays distant while sailing.
export function nightSky(scene){
 const geo=new T.SphereGeometry(232,28,16);
 const sky=new T.Mesh(geo,new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{daylight:{value:0},driftTime:{value:0}},
 vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 vP;uniform float daylight;uniform float driftTime;
 float hash(vec2 p){return fract(sin(dot(p,vec2(132.71,257.11)))*43758.54);}
 float star(vec2 uv){
  vec2 cell=floor(uv),g=fract(uv)-.5;
  g-=vec2(hash(cell+4.)-.5,hash(cell+9.)-.5)*.74;
  float r=hash(cell+1.);
  float dotStar=(1.-smoothstep(.018,.072,length(g)))*step(.74,r);
  float flare=exp(-(abs(g.x)+abs(g.y))*24.)*step(.963,r);
  return dotStar*.62+flare;
 }
 float disk(vec2 q,float r){return 1.-smoothstep(r-.002,r+.002,length(q));}
 float lobe(vec2 p,vec2 center,vec2 scale){
  return (length((p-center)/scale)-1.)*min(scale.x,scale.y);
 }
 float inkPuff(vec2 p){
  float body=lobe(p,vec2(.0,-.15),vec2(1.04,.38));
  body=min(body,lobe(p,vec2(-.65,-.025),vec2(.37,.31)));
  body=min(body,lobe(p,vec2(-.36,.15),vec2(.43,.43)));
  body=min(body,lobe(p,vec2(-.04,.34),vec2(.46,.54)));
  body=min(body,lobe(p,vec2(.38,.11),vec2(.44,.40)));
  body=min(body,lobe(p,vec2(.70,-.08),vec2(.37,.28)));
  return max(body,-.42+.044*sin(5.4*p.x)+.024*cos(13.2*p.x)-p.y);
 }
 vec4 cloud(vec2 uv,vec2 at,vec2 span,float style){
  vec2 off=uv-at;
  off.x=mod(off.x+3.141593,6.283185)-3.141593;
  vec2 p=off/span;p.x*=style;
  p.x+=.024*sin(8.0*p.y)+.012*cos(16.2*p.y+4.*p.x);
  p.y+=.023*cos(7.2*p.x)+.011*sin(17.7*p.x);
  float shape=inkPuff(p);
  float aa=max(.007,min(.038,fwidth(shape)*.68));
  float weight=.026+.010*sin(p.x*8.1+p.y*3.);
  float mask=1.-smoothstep(-aa,aa,shape);
  float edge=smoothstep(-weight-aa,-weight+aa,shape);
  float fold=p.y+.058*cos(5.*p.x)-.08*sin(2.1*p.x);
  float shade=1.-smoothstep(-.18,-.148,fold);
  float hatch=1.-smoothstep(.055,.22,abs(fract(8.*p.y+5.7*p.x+.21*sin(p.x*3.8)+.5)-.5));
  hatch*=shade*smoothstep(-.40,-.26,p.y)*smoothstep(.20,.66,abs(p.x));
  float curl=abs(lobe(p,vec2(-.05,.24),vec2(.37,.40)));
  float scallop=(1.-smoothstep(.011,.032,curl))*smoothstep(-.04,.10,p.x)*smoothstep(-.02,.18,p.y)*(1.-smoothstep(.21,.46,p.y));
  return vec4(mask,mask*shade,mask*edge,mask*max(hatch,scallop));
 }
 vec3 brushCloud(vec3 sky,vec4 lines,vec3 lit,vec3 shade,vec3 ink,float opacity){
  float coverage=max(.001,lines.x);
  vec3 pigment=mix(lit,shade,lines.y/coverage);
  pigment=mix(pigment,ink,max(lines.z,.54*lines.w)/coverage);
  return mix(sky,pigment,lines.x*opacity);
 }
 void main(){
  vec3 d=normalize(vP);
  vec2 uv=vec2(atan(d.x,-d.z),d.y);
  float h=clamp(d.y*2.5,0.,1.);
  float wash=h+.019*sin(uv.x*6.1+h*6.5)+.009*cos(uv.x*17.2-h*12.);
  vec3 base=mix(vec3(.36,.309,.47),vec3(.060,.09,.21),clamp(wash,0.,1.));
  float band=floor(h*7.)/7.;
  base=mix(base,vec3(.11,.154,.32),band*.45);
  base+=vec3(.97,.87,.60)*star(uv*27.)*smoothstep(-.02,.22,d.y);
  vec2 q=uv-vec2(.42,.47);
  vec2 r=mat2(.95,.31,-.31,.95)*q;
  float ball=disk(q,.296);
  float ring=1.-smoothstep(.010,.014,abs(length(vec2(r.x,r.y*4.75))-.382));
  float outer=1.-smoothstep(.006,.011,abs(length(vec2(r.x,r.y*4.75))-.442));
  base=mix(base,vec3(.60,.50,.48),max(ring*.7,outer*.43)*(1.-ball));
  float v=q.y+.091*q.x+.013*sin(q.x*26.)+.005*sin(q.x*69.+q.y*20.);
  float b=floor((v+.3)*26.)/26.;
  vec3 gas=mix(vec3(.33,.245,.49),vec3(.69,.36,.38),.53+.4*sin(b*42.)+.11*cos(b*95.));
  gas+=vec3(.25,.145,.081)*smoothstep(.26,.29,length(q))*.6;
  gas*=.65+.35*sqrt(max(0.,1.-length(q)/.296));
  base=mix(base,gas,ball);
  base=mix(base,vec3(.78,.66,.57),ring*.50*step(r.y,0.)*smoothstep(.13,.33,length(q)));
  // Flat cel-painted silhouettes: clean puffs and a single shadow band.
  float drift=driftTime*.0038;
  vec4 clouds=vec4(0.);
  clouds=max(clouds,cloud(uv,vec2(-.90+drift,.196),vec2(.23,.058),1.));
  clouds=max(clouds,cloud(uv,vec2(-.37+drift,.169),vec2(.19,.062),-1.));
  clouds=max(clouds,cloud(uv,vec2(.74+drift,.128),vec2(.21,.05),1.));
  clouds=max(clouds,cloud(uv,vec2(1.45+drift,.22),vec2(.28,.064),-1.));
  clouds=max(clouds,cloud(uv,vec2(2.28+drift,.147),vec2(.22,.048),1.));
  clouds=max(clouds,cloud(uv,vec2(-2.27+drift,.208),vec2(.26,.065),-1.));
  base=brushCloud(base,clouds,vec3(.53,.49,.62),vec3(.36,.345,.51),vec3(.173,.148,.302),.94);
  vec2 m=uv-${moonUV};
  float moon=disk(m,.044);
  vec3 luna=vec3(.99,.91,.69)-vec3(.13,.15,.17)*(disk(m+vec2(.012,-.008),.012)+.68*disk(m-vec2(.014,-.014),.008));
  base+=vec3(.22,.20,.12)*exp(-length(m)*19.)*(1.-moon);
  base=mix(base,luna,moon);
  // An original daylight sky with soft, broad cloud banks and a warm sun.
  vec3 blue=mix(vec3(.69,.82,.89),vec3(.223,.532,.742),smoothstep(0.,.78,d.y));
  blue=brushCloud(blue,clouds,vec3(.99,.965,.88),vec3(.75,.81,.83),vec3(.37,.44,.53),.98);
  vec2 sun=uv-${sunUV};
  blue=mix(blue,vec3(1.,.91,.66),.42*exp(-length(sun)*10.));
  blue=mix(blue,vec3(1.,.978,.815),disk(sun,.038));
  gl_FragColor=vec4(mix(base,blue,daylight),1.);
 }`}));
 sky.renderOrder=-100;scene.add(sky);return sky;
}
// One wave field drives the visible surface, floating objects and the wake.
const swells=[[.153,.211,.354,.78],[.082,-.526,.171,-1.06],[.027,.782,.594,1.73],[.012,-.923,.737,-2.11]];
export function waterHeight(x,z,t){
 return swells.reduce((h,[a,kx,kz,w])=>h+a*Math.sin(kx*x+kz*z+w*t),0);
}
export const waveGLSL="float seaHeight(vec2 q,float time){return "+swells.map(([a,kx,kz,w])=>
 `${a}*sin(dot(q,vec2(${kx},${kz}))+${w}*time)`).join("+")+";}";
const waveSlopeGLSL="vec2 seaSlope(vec2 q,float time){return "+swells.map(([a,kx,kz,w])=>
 `${a}*vec2(${kx},${kz})*cos(dot(q,vec2(${kx},${kz}))+${w}*time)`).join("+")+";}";
export const seaVertexShader=`
 varying vec3 p;
 uniform float t;
 uniform float mapMode;
 ${waveGLSL}
 void main(){
  p=(modelMatrix*vec4(position,1.)).xyz;
  p.y+=seaHeight(p.xz,t)*(1.-mapMode);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
export const waterShader=`
 varying vec3 p;uniform float t;uniform float mapMode;uniform float daylight;uniform vec2 beaconOrigin;uniform vec2 beaconDir;
 ${waveSlopeGLSL}
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise2(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 float contourStroke(float v){
   // Keep contour strokes about one screen pixel wide, even close to the
   // camera; do not turn low-gradient patches into thick bands of white.
   float slope=fwidth(v);
   float px=abs(fract(v+.5)-.5)/max(slope,.00003);
   return (1.-smoothstep(.24,.73,px))*(1.-smoothstep(.16,.32,slope));
 }
 // Night currents are a scalar wave field, not rigid line meshes. Phase
 // interference changes the topology: crests join, split and dissolve.
 vec2 nightCurrent(vec2 q,float t){
  t*=.46;
  vec2 uv=mat2(.95,-.31,.31,.95)*q;
  float bend=sin(.104*uv.x+.082*uv.y+t*.51)+.55*cos(.147*uv.x-.047*uv.y-t*.82);
  float x=uv.x+1.37*sin(.21*uv.y-t*.70);
  float y=uv.y+1.95*bend;
  float a=.49*y-t*1.24+.40*sin(.22*x+t*.60);
  float b=.29*x+.20*y+t*1.03;
  float c=.38*x-.36*y-t*.89;
  float phase=1.66*(1.02*sin(a)+.79*sin(b)+.51*sin(c)+.29*cos(.51*b-.82*a+t*.74));
  float px=abs(fract(phase+.5)-.5)/max(fwidth(phase),.00004);
  float stroke=(1.-smoothstep(.11,.89,px))*(1.-smoothstep(.13,.31,fwidth(phase)));
  // Let some crests melt away first. Fade across a short arc so the
  // ends look drawn rather than clipped or dotted.
  float strength=.54+.32*sin(.11*uv.x+.24*uv.y+t*.70)+.21*cos(.21*uv.x-.11*uv.y-t*.78);
  return vec2(stroke*(.08+.92*smoothstep(.21,.59,strength)),.5+.5*sin(a+.22*cos(b)));
 }
 vec3 skyRay(vec2 disk){
  float xz=sqrt(1.-disk.y*disk.y);
  return vec3(sin(disk.x)*xz,disk.y,-cos(disk.x)*xz);
 }
 float diskReflection(vec3 eye,vec3 normal,vec3 light,float roughness){
  float spec=max(0.,dot(reflect(-light,normal),eye));
  return pow(spec,118.)*.24+pow(spec,460.)*(.52+.22*roughness);
 }
 void main(){
  vec2 q=p.xz;
  // Animate both the current and the isolines themselves. Flow in world
  // space so the surface keeps moving even when the boat and camera stop.
  float clock=t*(1.-mapMode);
  vec2 flow=mat2(.93,-.36,.36,.93)*(q*.070+vec2(-.138,.075)*clock);
  float broad=noise2(flow*.59+vec2(3.1,8.3));
  vec2 eddy=vec2(sin(flow.y*.46+clock*.39),cos(flow.x*.38-clock*.34));
  vec2 bend=vec2(noise2(flow*.68+vec2(5.2,-1.6)+.32*eddy),noise2(flow*.71+vec2(-4.7,3.6)-.31*eddy))-.5;
  vec2 w=flow+1.30*bend+.31*eddy;
  float field=.63*noise2(w)+.16*noise2(w*1.69+3.2)+.21*broad;
  float dist=length(q-cameraPosition.xz);
  float phase=.34*sin(clock*.99+flow.x*.88-flow.y*.42);
  float detail=contourStroke(field*13.7+phase)*(1.-smoothstep(43.,108.,dist));

  vec2 slope=seaSlope(q,t);
  vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
  vec3 eye=normalize(cameraPosition-p);
  // Fast, shallow cross-ripples break the reflection into moving glints
  // without bringing back the large vertical swell.
  float rough=pow(.5+.5*sin(q.y*4.25+q.x*.42+noise2(w*2.2)*3.7+t*1.31),6.);
  vec2 ripple=vec2(
   .012*cos(q.x*2.9+q.y*1.38-t*1.6)+.006*sin(q.y*4.40+t*2.5),
   .021*cos(q.y*4.25+q.x*.42+noise2(w*2.2)*3.7+t*1.31)+.009*sin(q.x*2.9+q.y*1.38-t*1.6)
  );
  vec3 reflectiveNormal=normalize(vec3(-slope.x-ripple.x,1.,-slope.y-ripple.y));
  float fresnel=pow(1.-max(0.,dot(N,eye)),3.0);
  float crease=dot(N,normalize(vec3(.61,.25,-.71)));
  float tone=clamp(.38+.31*broad+.21*crease+.10*p.y,0.,1.);
  vec2 current=nightCurrent(q,clock);
  float seaDepth=clamp(.48+.31*broad+.17*crease+.06*current.y,0.,1.);
  vec3 night=mix(vec3(.035,.099,.170),vec3(.108,.281,.343),seaDepth);
  night=mix(night,vec3(.164,.264,.369),fresnel*.43);
  vec3 day=mix(vec3(.106,.395,.459),vec3(.331,.665,.644),tone);
  day=mix(day,vec3(.55,.76,.81),fresnel*.48);
  vec3 ocean=mix(night,day,daylight);
  float moonshine=diskReflection(eye,reflectiveNormal,skyRay(${moonUV}),rough);
  float sunshine=diskReflection(eye,reflectiveNormal,skyRay(${sunUV}),rough);
  ocean+=mix(vec3(.82,.83,.65)*moonshine*.73,vec3(1.,.88,.61)*sunshine*.94,daylight);


  float shore=pow(abs(q.x)/56.3,4.)+pow(abs(q.y-4.)/61.7,4.);
  float shelf=smoothstep(.70,1.01,shore)*(1.-smoothstep(1.055,1.27,shore));
  float wash=contourStroke(shore*12.+.17*noise2(w*1.92)+clock*.37);
  ocean+=mix(vec3(.067,.125,.146),vec3(.18,.235,.186),daylight)*shelf*.77;
  float nightLines=max(current.x*(1.-smoothstep(29.,84.,dist)),wash*shelf*.30);
  float dayLines=max(detail,wash*shelf*.72);
  vec3 ink=mix(vec3(.89,.95,.99),vec3(1.),daylight);
  ocean=mix(ocean,ink,mix(nightLines*.38,dayLines*.88,daylight));
  vec2 beam=q-beaconOrigin;float along=dot(beam,beaconDir);
  float cross=abs(beam.x*beaconDir.y-beam.y*beaconDir.x);
  float beamWash=smoothstep(3.,7.,along)*(1.-smoothstep(14.,26.,along))*(1.-smoothstep(.22,max(.8,along*.22),cross));
  ocean+=vec3(.23,.16,.067)*beamWash*(.66+.34*rough)*(1.-daylight);

  float grid=1.-smoothstep(0.,.043,min(abs(fract(q.x*.1+.5)-.5),abs(fract(q.y*.1+.5)-.5)));
  vec3 chart=mix(vec3(.105,.164,.297),vec3(.650,.790,.740),daylight)-grid*.035+detail*.10;
  vec3 col=mix(ocean,chart,mapMode);
  col=mix(col,mix(vec3(.145,.230,.333),vec3(.68,.82,.87),daylight),smoothstep(94.,190.,dist)*(1.-mapMode)*.59);
  gl_FragColor=vec4(col,1.);
 }`;
