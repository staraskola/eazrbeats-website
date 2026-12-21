// /embers: WebGL magma background (soft heartbeat pulse, no audio) and HEAT counter. Markup in tools/gen_pages.py, styles in embers.css.
(()=>{
/* Background: the real ember texture from the poster as slowly flowing magma (WebGL).
   It breathes, flows, heat waves wander through it, it flares on every kick and flashes on the drop. */
const cv=document.getElementById('world');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let scrollF=0,px=.5,tx=.5;
addEventListener('pointermove',e=>{tx=e.clientX/innerWidth},{passive:true});
const G={g0:null,b0:null,gx:0,gy:0};let GX=0,GY=0;
function onTilt(e){if(e.gamma==null||e.beta==null)return;if(G.g0===null){G.g0=e.gamma;G.b0=e.beta}
  G.g0+=(e.gamma-G.g0)*.006;G.b0+=(e.beta-G.b0)*.006;G.gx=Math.tanh((e.gamma-G.g0)/32);G.gy=Math.tanh((e.beta-G.b0)/32)}
// no phone tilt on EMBERS (Noah 07.11.): the magma drifts on its own, it does not sway with the phone
const gl=cv.getContext('webgl',{antialias:false,alpha:false});
if(!gl){cv.style.background='#050403 url(embers-glut.jpg) center/cover';cv.style.opacity=.5;return}
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`precision mediump float;
uniform sampler2D T;uniform vec2 R,off;uniform float t,k,fl,br,ht,ph,kk,bd,bu,rr,rs;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/R;vec2 p=uv-.5;p.x*=R.x/R.y;
  float z=.78-.035*sin(t*.42)-.06*k+.05*bd*bd-.08*bu;   // breathing; punches in on the kick, gets sucked back in the build, slams on the drop
  vec2 q=p*z+off;
  vec2 w=vec2(fbm(q*2.2+vec2(0.,t*.05)),fbm(q*2.2+vec2(5.2,1.3-t*.04)));
  q+= (w-.5)*.045;                                 // magma flow / heat shimmer
  q.y-=t*.006;                                     // slow drift
  vec3 c=texture2D(T,q+.5).rgb;
  float L=dot(c,vec3(.45,.45,.1));
  float wave=fbm(p*1.4+vec2(t*.03,-t*.11));        // heat wave wandering through the cracks
  float d=length(p);
  float ring=exp(-pow((d-ph*1.25)*6.,2.))*(1.-ph)*kk;   // shock wave: every kick sends a ring of heat from the centre across the whole bed
  float I=L*(.38+ .9*wave*wave + 1.1*k + 1.7*ring + .9*fl)*br*ht;
  // FIRE RING around the centre: a band of flame with tongues licking outwards, pulsing on every kick.
  // It tightens and heats up in the build-ups and blasts open on the drop.
  float R0=rr*(1.+.08*k-.22*bd+.7*bu*bu);
  float dd=d-R0;
  vec2 fq=p*3.2;fq=vec2(fq.x*cos(rs)-fq.y*sin(rs),fq.x*sin(rs)+fq.y*cos(rs));   // the flames slowly turn (faster in the build)
  float fn=fbm(fq+vec2(0.,-t*.9)+w*2.);                                     // flame noise, rising
  float fn2=fbm(p*7.+vec2(t*.2,-t*1.6));
  float th=.013+.012*k+.01*bd;
  float band=exp(-pow(dd/th,2.));                                            // the hot core of the ring
  float tongue=smoothstep(-.01,.02,dd)*exp(-max(dd,0.)/(.025+.06*fn*fn*(1.+1.2*k+1.2*bd+bu)))*smoothstep(.25,.75,fn+.25*fn2); // tongues
  float inner=dd<0.?exp(-pow(dd/(.05+.04*bd),2.))*.35:0.;                    // soft glow on the inside edge
  float fire=(band*(.9+.6*fn2)+tongue*1.4+inner)*(.5+.95*k+.7*bd+1.2*bu+.4*fl)*br;fire=fire*1.6/(1.+fire);   // soft cap: white-hot only in the thin core
  I+=fire*(.85+.3*L)*mix(1.,.62,smoothstep(.15,.6,ht-.85));                // stays a bit calmer once you scroll into the text
  vec3 col=mix(vec3(.10,.012,0.),vec3(.95,.25,.03),smoothstep(.02,.42,I));
  col=mix(col,vec3(1.,.62,.22),smoothstep(.42,.85,I));
  col=mix(col,vec3(1.,.9,.7),smoothstep(.85,1.3,I));
  col*=smoothstep(0.,.12,I)*.9+.1*L;
  float v=mix(smoothstep(1.15,.25,length(p*vec2(.9,1.))),1.,.45*k+.3*fl); // the dark edges open up on the kick
  gl_FragColor=vec4(col*v,1.);
}`;
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s}
const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const U={};['T','R','off','t','k','fl','br','ht','ph','kk','bd','bu','rr','rs'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([10,2,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
let ready=false;const img=new Image();img.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);ready=true};img.crossOrigin='anonymous';img.src='embers-glut.jpg';
function size(){const d=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);gl.viewport(0,0,cv.width,cv.height)}
size();addEventListener('resize',size);
const root=document.documentElement.style;const BPM=126.41,beat=60/BPM;let t0=performance.now(),flash=0,lastBrk=false,brN=1,kf=1,bdS=0,rot=0,lastT=0;
function frame(now){
  const t=(now-t0)/1000;px+=(tx-px)*.03;GX+=(G.gx-GX)*.04;GY+=(G.gy-GY)*.04;
  const ap=window.__emAudio&&window.__emAudio();const ph=ap?ap.ph:(t%beat)/beat,brk=!!(ap&&ap.brk);
  {const v=ap&&ap.voc;kf+=((v?0:1)-kf)*(v?.05:.3)}                      // the vocal part: pulse fades out, the magma just flows
  const kick=ap?Math.pow(1-ph,4)*Math.max(.3,Math.min(1,ap.k*1.15))*kf:Math.pow(1-ph,4)*.35; // kicks + claps; soft heartbeat in breaks   // without sound: a soft heartbeat
  if(lastBrk&&!brk)flash=1;lastBrk=brk;flash*=.94;brN+=((brk?.75:1)-brN)*.02;
  const bd0=ap?ap.bd:0,da=ap?ap.da:9;bdS+=(bd0-bdS)*.08;               // build-up 0..1 and seconds since the last drop
  const bu=da<2.5?Math.exp(-da*1.6):0;if(da<.05)flash=1;               // the drop: the ring blasts open + warm flash
  const dt=Math.min(.05,t-lastT);lastT=t;rot+=dt*(.05+bdS*.9+kick*.15);
  gl.uniform1i(U.T,0);gl.uniform2f(U.R,cv.width,cv.height);
  gl.uniform2f(U.off,(px-.5)*.05-GX*.035,-GY*.022);
  gl.uniform1f(U.t,reduce?0:t);gl.uniform1f(U.k,kick);gl.uniform1f(U.fl,flash);gl.uniform1f(U.br,ready?brN:0);gl.uniform1f(U.ht,.85+scrollF*.45);
  gl.uniform1f(U.ph,ph);gl.uniform1f(U.bd,reduce?0:bdS);gl.uniform1f(U.bu,reduce?0:bu);gl.uniform1f(U.rs,reduce?0:rot);
  gl.uniform1f(U.rr,Math.min(.36,.42*cv.width/cv.height));gl.uniform1f(U.kk,ap?Math.min(1,ap.k*1.15)*kf:.35);
  gl.drawArrays(gl.TRIANGLES,0,3);
  root.setProperty('--k',(kick+flash*.6).toFixed(3));
  if(!reduce||!ready)requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const tEl=document.getElementById('temp'),foot=document.getElementById('foot');
function onScroll(){const max=document.documentElement.scrollHeight-innerHeight;scrollF=max>0?scrollY/max:0;
  tEl.textContent=String(Math.round(600+scrollF*600)).padStart(4,'0');foot.classList.toggle('on',scrollF>.97);}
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
