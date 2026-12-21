// /embers: ring tunnel background (as in the EMBERS 001 flythrough reel), HEAT counter. Markup in tools/gen_pages.py, styles in embers.css.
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
uniform vec2 R;uniform float cam,t,bp,kick,F,glow;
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
  gl_FragColor=vec4(c*mix(.55,1.,v)*(.55+.45*glow),1.);   // a bit calmer once you scroll into the text
}`;
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const U={};['R','cam','t','bp','kick','F','glow'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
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
  gl.uniform1f(U.F,(portrait?.83:.62)/(1+Math.min(Math.abs(camV),40)*.004));gl.uniform1f(U.glow,1-.3*Math.min(1,Math.max(0,(scrollF-.02)/.1)));   // a little wider when you fly fast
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
