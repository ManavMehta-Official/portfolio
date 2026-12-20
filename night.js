import * as T from "three";
// Original night-sky illustration in view direction: stays distant while sailing.
export function nightSky(scene){
 const geo=new T.SphereGeometry(232,28,16);
 const sky=new T.Mesh(geo,new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{daylight:{value:0}},
 vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 vP;uniform float daylight;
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
 void main(){
  vec3 d=normalize(vP);
  vec2 uv=vec2(atan(d.x,-d.z),d.y);
  float h=clamp(d.y*2.5,0.,1.);
  vec3 base=mix(vec3(.28,.346,.53),vec3(.075,.12,.265),h);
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
  vec2 m=uv-vec2(.25,.194);
  float moon=disk(m,.044);
  vec3 luna=vec3(.99,.91,.69)-vec3(.13,.15,.17)*(disk(m+vec2(.012,-.008),.012)+.68*disk(m-vec2(.014,-.014),.008));
  base+=vec3(.22,.20,.12)*exp(-length(m)*19.)*(1.-moon);
  base=mix(base,luna,moon);
  // An original daylight sky with soft, broad cloud banks and a warm sun.
  vec3 blue=mix(vec3(.69,.82,.89),vec3(.223,.532,.742),smoothstep(0.,.78,d.y));
  float cloud=sin(uv.x*5.1+sin(uv.y*15.)*.72)*.43+sin(uv.x*11.+uv.y*12.)*.21+sin(uv.x*25.-uv.y*8.)*.1;
  float wisps=smoothstep(.19,.61,cloud)*exp(-pow((d.y-.21)*8.2,2.));
  blue=mix(blue,vec3(.93,.95,.94),wisps*.77);
  vec2 sun=uv-vec2(.25,.205);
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
 float lineAt(float v,float width){
   float blur=clamp(fwidth(v),.008,.17);
   return (1.-smoothstep(width,width+blur,abs(fract(v+.5)-.5)))*(1.-smoothstep(.105,.31,fwidth(v)));
 }
 void main(){
  vec2 q=p.xz;
  // Animate both the current and the isolines themselves. Flow in world
  // space so the surface keeps moving even when the boat and camera stop.
  float clock=t*(1.-mapMode);
  vec2 flow=mat2(.93,-.36,.36,.93)*(q*.070+vec2(-.109,.059)*clock);
  float broad=noise2(flow*.59+vec2(3.1,8.3));
  vec2 eddy=vec2(sin(flow.y*.46+clock*.32),cos(flow.x*.38-clock*.28));
  vec2 bend=vec2(noise2(flow*.68+vec2(5.2,-1.6)+.32*eddy),noise2(flow*.71+vec2(-4.7,3.6)-.31*eddy))-.5;
  vec2 w=flow+1.30*bend+.31*eddy;
  float field=.63*noise2(w)+.16*noise2(w*1.69+3.2)+.21*broad;
  float dist=length(q-cameraPosition.xz);
  float phase=.28*sin(clock*.84+flow.x*.88-flow.y*.42);
  float detail=lineAt(field*13.7+phase,.021)*(1.-smoothstep(43.,108.,dist));

  vec2 slope=seaSlope(q,t);
  vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
  vec3 eye=normalize(cameraPosition-p),light=normalize(vec3(.60,.51,-.61));
  float glint=pow(max(0.,dot(reflect(-light,N),eye)),38.);
  float rough=pow(.5+.5*sin(q.y*3.9+q.x*.87+noise2(w*2.2)*3.7+t*.75),7.);
  float fresnel=pow(1.-max(0.,dot(N,eye)),3.0);
  float crease=dot(N,normalize(vec3(.61,.25,-.71)));
  float tone=clamp(.38+.31*broad+.21*crease+.10*p.y,0.,1.);
  vec3 night=mix(vec3(.081,.139,.281),vec3(.187,.269,.412),tone);
  night+=vec3(.071,.103,.158)*detail*(.75+.25*field);
  night=mix(night,vec3(.186,.233,.382),fresnel*.39);
  vec3 day=mix(vec3(.106,.395,.459),vec3(.331,.665,.644),tone);
  day+=vec3(.101,.149,.145)*detail*(.67+.33*field);
  day=mix(day,vec3(.55,.76,.81),fresnel*.48);
  vec3 ocean=mix(night,day,daylight);
  float path=exp(-abs(q.x-(31.+q.y*.23))*.077);
  float sweep=path*glint*(.31+.69*rough);
  ocean+=mix(vec3(.82,.56,.44),vec3(.92,.91,.73),daylight)*sweep*.78;
  ocean+=mix(vec3(.32,.114,.245),vec3(.30,.35,.27),daylight)*path*glint*.17;

  float shore=pow(abs(q.x)/56.3,4.)+pow(abs(q.y-4.)/61.7,4.);
  float shelf=smoothstep(.70,1.01,shore)*(1.-smoothstep(1.055,1.27,shore));
  float wash=lineAt(shore*12.+.17*noise2(w*1.92)+clock*.37,.025);
  ocean+=mix(vec3(.080,.112,.195),vec3(.18,.235,.186),daylight)*shelf*(.77+.35*wash);
  vec2 beam=q-beaconOrigin;float along=dot(beam,beaconDir);
  float cross=abs(beam.x*beaconDir.y-beam.y*beaconDir.x);
  float beamWash=smoothstep(3.,7.,along)*(1.-smoothstep(14.,26.,along))*(1.-smoothstep(.22,max(.8,along*.22),cross));
  ocean+=vec3(.23,.16,.067)*beamWash*(.66+.34*rough)*(1.-daylight);

  float grid=1.-smoothstep(0.,.043,min(abs(fract(q.x*.1+.5)-.5),abs(fract(q.y*.1+.5)-.5)));
  vec3 chart=mix(vec3(.105,.164,.297),vec3(.650,.790,.740),daylight)-grid*.035+detail*.04;
  vec3 col=mix(ocean,chart,mapMode);
  col=mix(col,mix(vec3(.19,.235,.354),vec3(.68,.82,.87),daylight),smoothstep(94.,190.,dist)*(1.-mapMode)*.59);
  gl_FragColor=vec4(col,1.);
 }`;
