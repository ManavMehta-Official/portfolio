import * as T from "three";
// Original night-sky illustration in view direction: stays distant while sailing.
export function nightSky(scene){
 const geo=new T.SphereGeometry(232,28,16);
 const sky=new T.Mesh(geo,new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 vP;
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
  gl_FragColor=vec4(base,1.);
 }`}));
 sky.renderOrder=-100;scene.add(sky);return sky;
}
// One wave field drives the visible surface, floating objects and the wake.
const swells=[[.37,.211,.354,1.08],[.228,-.526,.171,-1.37],[.102,.782,.594,2.07],[.052,-.923,.737,-2.51]];
export function waterHeight(x,z,t){
 return swells.reduce((h,[a,kx,kz,w])=>h+a*Math.sin(kx*x+kz*z+w*t),0);
}
export const waveGLSL="float seaHeight(vec2 q,float time){return "+swells.map(([a,kx,kz,w])=>
 `${a}*sin(dot(q,vec2(${kx},${kz}))+${w}*time)`).join("+")+";}";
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
 varying vec3 p;uniform float t;uniform float mapMode;uniform vec2 beaconOrigin;uniform vec2 beaconDir;
 ${waveGLSL}
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise2(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){
  vec2 q=p.xz;
  vec2 swell=vec2(q.x*.045+q.y*.013,q.y*.054-q.x*.011);
  float drift=t*.075;
  float n=noise2(swell+vec2(drift,-drift*.24));
  float m=noise2(swell*1.72+vec2(n*.48,drift*.63));
  // Broad bands of indigo with thin contour lines carried by the swells.
  float field=q.y*.015+q.x*.004+(.62*n+.38*m)*1.08;
  float bands=floor(field*5.)/5.;
  float tone=clamp(.49+.21*sin(bands*5.0),.16,.85);
  vec3 ocean=mix(vec3(.103,.144,.289),vec3(.235,.300,.477),tone);
  float levels=field*19.+.28*noise2(swell*2.4)+p.y*.84*(1.-mapMode);
  float ring=abs(fract(levels+.5)-.5);
  float sharp=clamp(fwidth(levels),.005,.15);
  float thin=(1.-smoothstep(.021,.021+sharp,ring))*(1.-smoothstep(.10,.33,fwidth(levels)));
  float dist=length(q-cameraPosition.xz);
  ocean+=vec3(.083,.097,.136)*thin*(1.-smoothstep(49.,125.,dist));
  // Analytic slopes and reflected light reveal crests instead of painted-flat water.
  vec2 dx=vec2(.12,0.),dz=vec2(0.,.12);
  float gx=(seaHeight(q+dx,t)-seaHeight(q-dx,t))/.24;
  float gz=(seaHeight(q+dz,t)-seaHeight(q-dz,t))/.24;
  vec3 N=normalize(vec3(-gx,1.,-gz));
  vec3 eye=normalize(cameraPosition-p),moonlight=normalize(vec3(.57,.55,-.61));
  float reflectMoon=pow(max(0.,dot(reflect(-moonlight,N),eye)),28.);
  float rise=smoothstep(.13,.61,p.y), fall=smoothstep(.10,.54,-p.y);
  float bevel=dot(N,normalize(vec3(.7,.23,-.67)));
  ocean+=vec3(.097,.118,.160)*(rise*.64+bevel*.83);
  ocean*=1.-fall*.26;
  ocean+=vec3(.67,.72,.78)*reflectMoon*.48;
  float shore = pow(abs(q.x)/56.3,4.)+pow(abs(q.y-4.)/61.7,4.);
  float shorewash=smoothstep(.69,1.02,shore)*(1.-smoothstep(1.06,1.24,shore));
  ocean+=vec3(.127,.175,.264)*shorewash*(.68+.31*thin);
  // Distant moon glints and the rotating light reflected over the water.
  float moon=exp(-abs(q.x-(33.+q.y*.25))*.095);
  float glint=smoothstep(1.04,1.34,sin(q.y*2.8+q.x*.61+t*.82)+sin(q.y*4.2-q.x*.71)*.43);
  ocean+=vec3(.20,.17,.12)*moon*glint*.49;
  vec2 beam=q-beaconOrigin;float along=dot(beam,beaconDir);
  float cross=abs(beam.x*beaconDir.y-beam.y*beaconDir.x);
  float beamWash=smoothstep(3.,7.,along)*(1.-smoothstep(14.,26.,along))*(1.-smoothstep(.22,max(.8,along*.22),cross));
  ocean+=vec3(.23,.16,.067)*beamWash*(.67+.33*glint);
  float grid=1.-smoothstep(0.,.043,min(abs(fract(q.x*.1+.5)-.5),abs(fract(q.y*.1+.5)-.5)));
  vec3 chart=vec3(.105,.164,.297)-grid*.035+thin*.06;
  vec3 col=mix(ocean,chart,mapMode);
  col=mix(col,vec3(.19,.235,.354),smoothstep(100.,194.,dist)*(1.-mapMode)*.62);
  gl_FragColor=vec4(col,1.);
 }`;
