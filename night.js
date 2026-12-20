import * as T from "three";
// Azimuth and direction Y in the sky shader's angular chart. Both shaders
// use the same positions so the light path remains under the visible disk.
const moonAz=-.64,moonY=.185,sunAz=-.66,sunY=.177;
const moonUV=`vec2(${moonAz},${moonY})`,sunUV=`vec2(${sunAz},${sunY})`;
// Original night-sky illustration in view direction: stays distant while sailing.
export function nightSky(scene){
 const geo=new T.PlaneGeometry(2,2), clipToWorld={value:new T.Matrix4()}, eye={value:new T.Vector3()};
 const sky=new T.Mesh(geo,new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{daylight:{value:0},driftTime:{value:0},clipToWorld,eye},
 vertexShader:`varying vec3 vP;uniform mat4 clipToWorld;uniform vec3 eye;
 void main(){
  vec4 p=clipToWorld*vec4(position.xy,1.,1.);
  vP=p.xyz/p.w-eye;
  gl_Position=vec4(position.xy,.999,1.);
 }`,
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
 float paintNoise(vec2 q){
  vec2 i=floor(q),f=fract(q);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
 }
 vec4 cloudStroke(vec2 uv,float t,float glow){
  // Broken, flat color masses build the clouds like layered brushstrokes.
  vec2 w=uv*vec2(9.1,13.2)+vec2(t*.021,-t*.004);
  float low=paintNoise(w*.86);
  float body=.58*low+.28*paintNoise(w*2.13+3.0)+.14*paintNoise(w*4.5-5.);
  float torn=body+.085*(paintNoise(w*10.9)-.49);
  float gap=smoothstep(.018,.14,uv.y)*(1.-smoothstep(.70,.96,uv.y));
  float mask=smoothstep(.50,.553,torn)*gap;
  float rim=(1.-smoothstep(.012,.064,torn-.523))*mask;
  float slab=smoothstep(.55,.67,body)*mask;
  float edge=mask*(1.-smoothstep(.015,.031,abs(torn-.545)));
  // Fine ink strokes carved into the silhouettes, not a grain overlay.
  float curve=uv.y*63.+.31*sin(uv.x*16.8)+.18*sin(uv.x*39.0+uv.y*10.);
  float hatch=(1.-smoothstep(.040,.17,abs(fract(curve+.5)-.5)))*rim*.32;
  return vec4(mask,rim*(.30+.70*glow),slab,max(edge*.65,hatch));
 }
 vec3 skyPaint(vec3 base,vec4 cloud,vec3 shade,vec3 sunlit,vec3 silver){
  vec3 top=mix(shade,sunlit,.33+.66*cloud.y);
  top=mix(top,shade,smoothstep(.25,.60,cloud.z)*.52);
  top=mix(top,silver,cloud.y*.63);
  top=mix(top,shade*.57,cloud.w*.76);
  return mix(base,top,cloud.x*.94);
 }
 void main(){
  vec3 d=normalize(vP);
  vec2 uv=vec2(atan(d.x,-d.z),d.y);
  float h=clamp(d.y,0.,1.);
  vec2 sun=uv-${sunUV},m=uv-${moonUV};
  float solarGlow=exp(-length(sun*vec2(1.03,1.95))*3.4);
  float halo=exp(-length(sun*vec2(1.,1.30))*8.);
  vec3 zenith=vec3(.337,.565,.659),horizon=vec3(.938,.811,.596);
  vec3 day=mix(horizon,zenith,smoothstep(.015,.43,h));
  day=mix(day,vec3(.970,.635,.412),solarGlow*.63);
  day=mix(day,vec3(1.,.79,.54),halo*.52);
  vec3 night=mix(vec3(.365,.328,.460),vec3(.098,.123,.268),smoothstep(.02,.58,h));
  night+=vec3(.68,.67,.83)*star(uv*27.)*smoothstep(.09,.36,d.y)*.58;
  vec4 clouds=cloudStroke(uv,driftTime,solarGlow);
  day=skyPaint(day,clouds,mix(vec3(.427,.482,.510),vec3(.700,.467,.391),solarGlow*.90),vec3(.930,.811,.615),vec3(.993,.887,.701));
  night=skyPaint(night,clouds,vec3(.17,.20,.348),vec3(.40,.356,.48),vec3(.56,.55,.65));
  float moon=disk(m,.036)*(1.-disk(m-vec2(.015,.016),.034));
  night+=vec3(.17,.125,.17)*exp(-length(m)*13.);
  night=mix(night,vec3(.94,.893,.771),moon);
  day=mix(day,vec3(.975,.599,.396),disk(sun,.052)*(1.-.33*clouds.x));
  gl_FragColor=vec4(mix(night,day,daylight),1.);
 }`}));
 sky.frustumCulled=false;sky.renderOrder=-100;
 sky.userData.sync=view=>{
  view.updateMatrixWorld();clipToWorld.value.multiplyMatrices(view.matrixWorld,view.projectionMatrixInverse);
  eye.value.setFromMatrixPosition(view.matrixWorld);
 };
 scene.add(sky);return sky;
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
 // Short, ivory breaker marks cut by hand into the color block. A
 // second curl inside the lip leaves a pocket of Prussian blue.
 vec2 breakerPrint(vec2 q,float time){
  // Each mark is a wide, tapered stroke with an offset indigo keyline.
  // Nearby marks use rolled wave heads and a few distinct spray droplets.
  vec2 p=vec2(q.x*.96+q.y*.29,q.y-q.x*.29);
  vec2 id=floor(p/vec2(7.8,5.7));
  float rand=hash(id+13.7);
  vec2 local=fract(p/vec2(7.8,5.7))-.5;
  local-=vec2((hash(id+2.8)-.5)*.28,(hash(id+6.1)-.5)*.17);
  local.x*=rand>.56?-1.:1.;
  float x=local.x+.035*sin(time*.61+rand*16.);
  float y=local.y+.022*cos(time*.76+rand*21.);
  float crest=(x-.046)*7.7;
  float curve=.244*exp(-crest*crest)-.12*x;
  float spine=y-curve;
  float arc=smoothstep(-.37,-.19,x)*(1.-smoothstep(.14,.28,x));
  float taper=.014+.032*smoothstep(-.17,.13,x);
  float lip=arc*(1.-smoothstep(taper*.54,taper,abs(spine)));
  float block=arc*(1.-smoothstep(taper,taper+.018,abs(spine+.013)));
  vec2 coil=vec2((x-.097)*1.13,(y-.188)*.93);
  float a=atan(coil.y,coil.x),r=length(coil);
  float spiral=abs(r-.068-.012*a);
  float curl=(1.-smoothstep(.013,.027,spiral))*smoothstep(-.91,-.57,a)*(1.-smoothstep(2.24,2.81,a));
  float spray=1.-smoothstep(.012,.023,length(vec2(x-.164,(y-.29)*1.18)));
  spray=max(spray,(1.-smoothstep(.007,.015,length(vec2(x-.224,(y-.335)*1.18))))*.87);
  spray=max(spray,(1.-smoothstep(.008,.016,length(vec2(x-.107,(y-.36)*1.14))))*.76);
  float stable=smoothstep(.52,.78,rand)*(.73+.27*sin(time*.41+rand*27.));
  return vec2(max(lip,max(curl*.86,spray)),max(block,curl))*stable;
 }
 vec3 skyRay(vec2 disk){
  float xz=sqrt(1.-disk.y*disk.y);
  return vec3(sin(disk.x)*xz,disk.y,-cos(disk.x)*xz);
 }
 float diskReflection(vec3 eye,vec3 normal,vec3 light,float roughness){
  float spec=max(0.,dot(reflect(-light,normal),eye));
  float glint=pow(spec,174.);
  return smoothstep(.29,.49,glint)*(.21+.12*roughness)+smoothstep(.70,.86,glint)*.38;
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
  vec3 night=mix(vec3(.080,.107,.189),vec3(.193,.253,.353),seaDepth);
  night=mix(night,vec3(.256,.316,.418),fresnel*.39);
  vec3 day=mix(vec3(.118,.278,.402),vec3(.317,.527,.552),tone);
  day=mix(day,vec3(.721,.748,.660),fresnel*.49);
  vec3 ocean=mix(night,day,daylight);
  float paint=smoothstep(.22,.36,broad)+.54*smoothstep(.58,.67,broad);
  ocean+=mix(vec3(.013,.009,.020),vec3(.031,.014,.016),daylight)*(paint-.64);
  float moonshine=diskReflection(eye,reflectiveNormal,skyRay(${moonUV}),rough);
  vec3 sunAngle=skyRay(${sunUV});
  float sunshine=diskReflection(eye,reflectiveNormal,sunAngle,rough);
  vec2 horizon=normalize(sunAngle.xz),rayXZ=normalize(q-cameraPosition.xz+vec2(.0007));
  float towardSun=max(0.,dot(horizon,rayXZ));
  float path=pow(towardSun,12.)*smoothstep(2.,22.,dist);
  ocean+=vec3(.36,.203,.083)*path*fresnel*daylight;
  ocean+=mix(vec3(.82,.83,.65)*moonshine*.73,vec3(1.,.79,.484)*sunshine*1.23,daylight);


  float shore=pow(abs(q.x)/56.3,4.)+pow(abs(q.y-4.)/61.7,4.);
  float shelf=smoothstep(.70,1.01,shore)*(1.-smoothstep(1.055,1.27,shore));
  float wash=contourStroke(shore*12.+.17*noise2(w*1.92)+clock*.37);
  ocean+=mix(vec3(.067,.125,.146),vec3(.18,.235,.186),daylight)*shelf*.77;
  float nightLines=max(current.x*(1.-smoothstep(29.,84.,dist)),wash*shelf*.30);
  float dayLines=max(detail,wash*shelf*.72);
  vec3 ink=mix(vec3(.82,.831,.711),vec3(.986,.923,.746),daylight);
  ocean=mix(ocean,ink,mix(nightLines*.24,dayLines*.27,daylight));
  vec2 marks=breakerPrint(q,clock*.69)*(1.-smoothstep(28.,64.,dist));
  ocean=mix(ocean,vec3(.095,.176,.294),marks.y*.56);
  ocean=mix(ocean,ink,marks.x*(.58+.21*daylight));
  vec2 beam=q-beaconOrigin;float along=dot(beam,beaconDir);
  float cross=abs(beam.x*beaconDir.y-beam.y*beaconDir.x);
  float beamWash=smoothstep(3.,7.,along)*(1.-smoothstep(14.,26.,along))*(1.-smoothstep(.22,max(.8,along*.22),cross));
  ocean+=vec3(.23,.16,.067)*beamWash*(.66+.34*rough)*(1.-daylight);

  float grid=1.-smoothstep(0.,.043,min(abs(fract(q.x*.1+.5)-.5),abs(fract(q.y*.1+.5)-.5)));
  vec3 chart=mix(vec3(.105,.164,.297),vec3(.650,.790,.740),daylight)-grid*.035+detail*.10;
  vec3 col=mix(ocean,chart,mapMode);
  col=mix(col,mix(vec3(.216,.211,.339),vec3(.62,.681,.644),daylight),smoothstep(94.,190.,dist)*(1.-mapMode)*.59);
  gl_FragColor=vec4(col,1.);
 }`;
