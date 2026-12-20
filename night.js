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
export const waterShader=`
 varying vec3 p;uniform float t;uniform float mapMode;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){
  vec2 q=p.xz;float wave=sin(q.x*.254+q.y*.219+t*.82)+sin(q.y*.34-q.x*.17-t*.59);
  float w2=sin(q.x*.31-q.y*.48+t*.62)+sin(q.x*.81+q.y*.75-t*.42);
  float lines=1.-smoothstep(.013,.086,abs(fract((wave+w2*.23)*.61)-.49));
  float foam=pow(max(0.,sin(q.x*.51+q.y*.43+sin(q.y*.34)+t*.77)*sin(q.y*.89+sin(q.x*.58)-t*.33)),16.);
  vec3 ocean=mix(vec3(.069,.139,.264),vec3(.117,.257,.414),.51+.145*wave);
  ocean+=vec3(.052,.087,.127)*lines+vec3(.089,.124,.132)*foam*.62;
  float viewDist=length(q-cameraPosition.xz);
  float moonPath=exp(-abs(q.x-(33.+q.y*.262))*mix(.155,.048,min(1.,viewDist/80.)));
  float ripple=sin(q.y*2.94+sin(q.x*.74+q.y*.23)*1.6+t*.93)+sin(q.y*5.38-q.x*.87-t*.46)*.52;
  float spec=smoothstep(.93,1.48,ripple)*moonPath;
  ocean+=vec3(.80,.64,.47)*spec*.90;
  ocean+=vec3(.39,.14,.24)*smoothstep(.61,1.0,ripple)*moonPath*.52;
  float shops=exp(-abs(q.x+.32*q.y+16.)*.14)*exp(-abs(q.y-13.)*.06);
  ocean+=vec3(.52,.27,.10)*shops*pow(.5+.5*sin(q.y*4.09+q.x*.77+t),10.)*.57;
  float grid=1.-smoothstep(0.,.043,min(abs(fract(q.x*.1+.5)-.5),abs(fract(q.y*.1+.5)-.5)));
  vec3 chart=vec3(.105,.164,.297)-grid*.035+lines*.078;
  vec3 col=mix(ocean,chart,mapMode);
  col=mix(col,vec3(.19,.235,.354),smoothstep(94.,190.,viewDist)*(1.-mapMode)*.68);
  gl_FragColor=vec4(col,1.);
 }`;
