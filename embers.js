// /embers: ring tunnel background with crowd silhouettes (as in the EMBERS 001 flythrough reel), HEAT counter. Markup in tools/gen_pages.py, styles in embers.css.
(()=>{
/* Background: the ring tunnel from the flythrough reel (v9, no floor). Scrolling flies you forward through the rings,
   every 8th ring is a gate with turning segments. A soft 126 BPM heartbeat sends a light wave through the tunnel.
   Rings are drawn analytically in one fullscreen shader (no 3D library). */
const cv=document.getElementById('world');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let scrollF=0,camS=0,camV=0;
const gl=cv.getContext('webgl',{antialias:false,alpha:false});
if(!gl){cv.style.background='radial-gradient(circle at 50% 45%,#3a1204,#050302 60%)';return}
const NR=26,SP=4.25,GATE=8;
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;
uniform vec2 R;uniform float cam,t,bp,kick,F,glow,cOn;uniform sampler2D C;
#define NR ${NR}
const float SP=${SP.toFixed(2)};const float RR=3.0;
vec2 P(float s){return vec2(sin(s*.035)*1.3+sin(s*.011)*.6,sin(s*.045)*.35);}   // the tunnel winds gently left/right
float line(float d,float w,float aa){return 1.-smoothstep(w-aa,w+aa,d);}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
  vec2 pc=P(cam),look=(P(cam+10.)-pc)/10.;
  vec3 ORANGE=vec3(1.,.478,.122),AMBER=vec3(1.,.69,.44);
  vec3 c=vec3(.02,.012,.008);
  // dim glow at the vanishing point
  vec2 vp=-F*look;float g=length((p-vp)*vec2(1.,.9));
  c+=vec3(.55,.16,.04)*exp(-g*3.2)*.22*(1.+kick*.18);
  float aaPx=1.3/R.y;
  float first=floor(cam/SP)+1.;
  for(int i=0;i<NR;i++){
    float k=first+float(i);float s=k*SP;float dz=s-cam;
    if(dz<.6)continue;
    float gate=mod(k,${GATE}.)<.5?1.:0.;
    vec2 ctr=F*(P(s)-pc)/dz-F*look;
    vec2 q=p-ctr;float rs=length(q);
    float sc=dz/F;                      // screen -> world at this depth
    float r=RR*(gate>0.?1.08:1.);
    float d=abs(rs*sc-r);
    float aa=aaPx*sc;
    float w=gate>0.?.04:.02;
    float core=line(d,w,aa);
    float halo=exp(-d*16.)*.6+exp(-d*4.)*.07;
    vec3 rc=AMBER*core*1.25+ORANGE*halo;
    float d2=abs(rs*sc-(r-.22));rc+=ORANGE*line(d2,w*.35,aa)*.55*(.4+gate);
    if(gate>0.){
      float a=atan(q.y,q.x)/6.2831853+.5;
      float rot=t*.18*(mod(k,16.)<.5?1.:-1.);
      float seg=step(.42,fract(a*6.+rot));
      float d3=abs(rs*sc-(r+.32));rc+=ORANGE*(line(d3,.035,aa)*1.1+exp(-d3*10.)*.25)*seg;
      float tick=step(.92,fract(a*72.))*line(abs(rs*sc-(r-.45)),.09,aa);rc+=AMBER*tick*.6;
    }
    float wave=bp*46.;
    float pulse=exp(-abs(dz-wave)*.35)*(1.-bp);
    float I=(gate>0.?.85:.3)+pulse*(gate>0.?.8:.75)+gate*kick*.3;
    float fog=exp(-max(0.,dz-4.)*.022);
    float near=smoothstep(.6,2.2,dz);
    c+=rc*I*fog*near;
  }
  // ACES-ish tone map, keeps the orange saturated
  c*=.92;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  float v=smoothstep(1.25,.2,length(p*vec2(.85,1.)));
  c*=mix(.55,1.,v)*(.55+.45*glow);   // a bit calmer once you scroll into the text
  // CROWD (as in the flythrough reel v10): blurred backlit silhouettes in 3 rows along the bottom edge,
  // black with a thin orange rim, only a soft bob on the beat. Texture channels r/g/b = back/middle/front row.
  float hc=min(.34*R.y,R.x/1.125*.75);vec2 tc=vec2(gl_FragCoord.x/(hc*1.125),gl_FragCoord.y/hc);
  if(cOn>0.&&tc.y<1.){
    tc.x=abs(fract(tc.x*.5)*2.-1.);                                   // mirrored, so wide screens get a seamless row
    vec3 lc=vec3(1.,.42,.08);
    c+=lc*exp(-pow((tc.y-.62)*3.,2.))*.16*(1.+kick*.5)*cOn;           // haze behind the heads
    float env=.5-.5*cos(6.2831853*bp);
    for(int k=0;k<3;k++){float fk=float(k)+1.;
      float hgt=clamp((tc.y-(k==0?.473:k==1?.355:.199))/.16,0.,1.);
      float jp=.5+.5*sin(tc.x*(23.+fk*5.)+fk*1.7);
      vec2 q=vec2(tc.x,tc.y+env*(.004+fk*.002)*(.35+kick*.9)*jp*(.3+.7*hgt));vec2 q2=q+vec2(0.,.0016+fk*.0008);
      vec4 A=texture2D(C,q),B=texture2D(C,q2);
      float m=k==0?A.r:k==1?A.g:A.b,mu=k==0?B.r:k==1?B.g:B.b;
      float rim=clamp((m-mu)*2.5,0.,1.)*(fk>1.5?1.:.4);
      vec3 sil=lc*(.035-fk*.008)+vec3(.012,.005,.002)*(3.-fk);
      c=mix(c,sil+lc*rim*.55*(.8+kick*.4),m*cOn);}
  }
  gl_FragColor=vec4(c,1.);
}`;
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const U={};['R','cam','t','bp','kick','F','glow','cOn','C'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
let cOn=0;{const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0]));
  for(const [p,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,p,v);
  const im=new Image();im.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,tx);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);cOn=1;if(reduce)requestAnimationFrame(frame)};im.src='embers-crowd.jpg';
  gl.uniform1i(U.C,0);}
function size(){const d=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);gl.viewport(0,0,cv.width,cv.height)}
size();addEventListener('resize',size);
const root=document.documentElement.style;const BEAT=60/126;const DEPTH=SP*GATE*6;   // whole page = 6 gates deep
const t0=performance.now();let lastT=0;
function frame(now){
  const t=reduce?0:(now-t0)/1000,dt=Math.min(.05,t-lastT);lastT=t;
  const target=scrollF*DEPTH+(reduce?0:t*.9);                 // slow drift forward, scrolling flies you through the gates
  const prev=camS;camS+=(target-camS)*(reduce?1:.06);camV=(camS-prev)/Math.max(dt,.001);
  const bp=reduce?.5:(t%BEAT)/BEAT,kick=reduce?0:Math.pow(1-bp,4)*.6;
  const portrait=cv.height>cv.width;
  gl.uniform2f(U.R,cv.width,cv.height);gl.uniform1f(U.cam,camS);gl.uniform1f(U.t,t);gl.uniform1f(U.bp,bp);gl.uniform1f(U.kick,kick);
  gl.uniform1f(U.F,(portrait?.83:.62)/(1+Math.min(Math.abs(camV),40)*.004));gl.uniform1f(U.cOn,cOn);gl.uniform1f(U.glow,1-.3*Math.min(1,Math.max(0,(scrollF-.02)/.1)));   // a little wider when you fly fast
  gl.drawArrays(gl.TRIANGLES,0,3);
  root.setProperty('--k',kick.toFixed(3));
  if(!reduce)requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const tEl=document.getElementById('temp'),foot=document.getElementById('foot');
function onScroll(){const max=document.documentElement.scrollHeight-innerHeight;scrollF=max>0?scrollY/max:0;
  tEl.textContent=String(Math.round(600+scrollF*600)).padStart(4,'0');foot.classList.toggle('on',scrollF>.97);
  if(reduce)requestAnimationFrame(frame);}
addEventListener('scroll',onScroll,{passive:true});onScroll();
})();

// SOUNDCHECK reel: muted loop (picture only), plays only while on screen. Sound only via YouTube,
// and YouTube loads only after a click on the play button (click-to-load, DSGVO).
(()=>{
  const vid=document.querySelector('.sc-video');if(!vid)return;
  const fr=vid.closest('.sc-frame'),play=fr.querySelector('.sc-play');
  play.addEventListener('click',e=>{e.stopPropagation();
    const f=document.createElement('iframe');
    f.src='https://www.youtube-nocookie.com/embed/'+fr.dataset.yt+'?autoplay=1&playsinline=1&rel=0&loop=1&playlist='+fr.dataset.yt;
    f.title='EMBERS 001 Soundcheck';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;
    vid.pause();fr.replaceChildren(f);});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return; // poster only
  if(!('IntersectionObserver' in window)){vid.autoplay=true;vid.play().catch(()=>{});return;}
  new IntersectionObserver(es=>{for(const e of es){
    if(e.isIntersecting){vid.preload='auto';vid.play().catch(()=>{});}else if(vid.isConnected)vid.pause();
  }},{threshold:.25}).observe(vid);
})();

// Floating tickets pill: shows once the hero ticket button has scrolled out of view
(()=>{const fab=document.getElementById('tixfab'),hero=document.querySelector('#ignite .tix');if(!fab||!hero||!('IntersectionObserver' in window)){if(fab)fab.classList.add('on');return}
new IntersectionObserver(([e])=>fab.classList.toggle('on',!e.isIntersecting&&e.boundingClientRect.top<0),{threshold:0}).observe(hero)})();
