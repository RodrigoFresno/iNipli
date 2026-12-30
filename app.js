'use strict';
/* iNipli — recriação fiel do Nipple Play With Me 1.0.5 (ShiVa3D) para iPhone.
   Constantes lidas dos scripts Lua originais (ver ../ANALYSIS.md).
   Sem anúncio (ordem do Rodrigo). Uma teta só, close-up original. */
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
/* Padrão = variante adulta/sem censura (ordem do Rodrigo 2026-12-25).
   A coberta só abre se pedida explicitamente: ?covered=1 */
const VARIANT=params.get('covered')==='1'?'covered':'adult';
localStorage.removeItem('nippleMode');localStorage.removeItem('nippleVariant');
let state='splash'; // splash | title | game
let score=parseInt(localStorage.getItem('nippleScore')||'0',10)||0;

/* ---------- sons reais (5 Ogg originais -> MP3), um por vez ---------- */
const SOUND_FILES=['sounds/groan-01.mp3','sounds/groan-02.mp3','sounds/groan-05.mp3','sounds/moan-mmm-hmm-01.mp3','sounds/moan-pleasure-01.mp3'];
const sounds=SOUND_FILES.map(src=>{const a=new Audio(src);a.preload='auto';return a;});
let currentSound=-1; // índice original 3..7
function soundPlaying(){return currentSound>=3&&!sounds[currentSound-3].paused&&!sounds[currentSound-3].ended;}
function playRandomSound(){
  if(soundPlaying())return;
  // round(random(3,7)) -> 3..7
  currentSound=Math.min(7,Math.max(3,Math.round(3+Math.random()*4)));
  const a=sounds[currentSound-3]; a.currentTime=0;
  const p=a.play(); if(p)p.catch(()=>{});
}
function unlockAudio(){sounds.forEach(a=>{a.load();});}

/* ---------- WebGL ---------- */
const canvas=$('gl'), gl=canvas.getContext('webgl',{antialias:true,alpha:false});
if(!gl){document.body.textContent='WebGL indisponível';throw new Error('no webgl');}
const VS=`
attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv; attribute vec4 aSkin;
uniform mat4 uMvp; uniform vec3 uCenter; uniform vec3 uTitTrans;
uniform vec2 uTitRot; uniform vec2 uNipRot; uniform float uSkinOn;
varying vec2 vUv; varying vec3 vNor; varying vec3 vWorld;
mat3 rotXY(vec2 a){
  float cx=cos(a.x),sx=sin(a.x),cy=cos(a.y),sy=sin(a.y);
  mat3 rx=mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx);
  mat3 ry=mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy);
  return ry*rx;
}
void main(){
  vUv=aUv;
  vec3 p=aPos; vec3 n=aNor;
  if(uSkinOn>0.5){
    vec3 local=p-uCenter;
    /* Pivôs REAIS do skeleton original (Titte_final_Skeleton000.ske):
       joint1 z=-0.2438, joint2 local x=0.5665 -> mundo z=0.3227,
       joint3 local x=0.6622 -> mundo z=0.9849 (logo abaixo da base da
       capinha do mamilo, z=1.04..1.151, raio<=0.087). O pivô antigo do
       joint3 em z=0.45 dava alavanca de 0.70 pra ponta (4,2x a original
       de 0.166) e era isso que fazia o movimento elástico/escroto. */
    vec3 pivot2=vec3(0.,0.,0.3227);
    vec3 pivot3=vec3(0.,0.,0.9849);
    mat3 rt=rotXY(uTitRot); mat3 rn=rotXY(uNipRot);
    vec3 p2=uCenter+uTitTrans+rt*(local-pivot2)+pivot2;
    vec3 n2=rt*n;
    if(aSkin.z<0.5){ /* joint1: base fixa */ }
    else if(aSkin.z<1.5){ p=p2; n=n2; }
    else{
      vec3 inner=rn*(local-pivot3)+pivot3;
      vec3 p3=uCenter+uTitTrans+rt*(inner-pivot2)+pivot2;
      vec3 n3=rt*(rn*n);
      float w0=aSkin.x/255.0, w1=aSkin.y/255.0;
      p=(p3*w0+p2*w1)/max(w0+w1,0.001);
      n=normalize((n3*w0+n2*w1)/max(w0+w1,0.001));
    }
  }
  vNor=n; vWorld=p;
  gl_Position=uMvp*vec4(p,1.0);
}`;
const FS=`
precision highp float;
uniform sampler2D uTex; uniform vec3 uLight; uniform vec3 uCam; uniform float uFlat; uniform float uShade;
varying vec2 vUv; varying vec3 vNor; varying vec3 vWorld;
void main(){
  vec4 c=texture2D(uTex,vUv);
  vec3 n=normalize(vNor);
  vec3 l=normalize(uLight-vWorld);
  float dif=max(dot(n,l),0.0);
  vec3 v=normalize(uCam-vWorld);
  vec3 h=normalize(l+v);
  float spec=pow(max(dot(n,h),0.0),42.0)*0.07*(1.0-uFlat*0.9);
  float light=mix(0.80+0.36*dif,1.0,uFlat);
  gl_FragColor=vec4((c.rgb*light+spec)*uShade,1.0);
}`;
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
const prog=gl.createProgram();
gl.attachShader(prog,shader(gl.VERTEX_SHADER,VS));
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,FS));
gl.linkProgram(prog);gl.useProgram(prog);
const LOC={};['aPos','aNor','aUv','aSkin'].forEach(n=>LOC[n]=gl.getAttribLocation(prog,n));
['uMvp','uCenter','uTitTrans','uTitRot','uNipRot','uSkinOn','uTex','uLight','uCam','uFlat','uShade']
  .forEach(n=>LOC[n]=gl.getUniformLocation(prog,n));

function loadTex(src){
  const t=gl.createTexture();const img=new Image();
  gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([220,177,145,255]));
  img.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);};
  img.src=src;return t;
}
const texMain=loadTex('assets/tex-'+VARIANT+'.jpg');

/* geometria: vértices [pos3,nor3,uv2,w0,w1,j0,j1] */
function makeBuffer(verts,indices){
  const data=new Float32Array(verts.length*12);
  verts.forEach((v,i)=>data.set(v,i*12));
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  return{vb,ib,count:indices.length};
}
const SRC=window.NIPPLE_MESH[VARIANT];
/* malha original inteira (close-up de uma teta só) */
const meshOne=makeBuffer(SRC.verts,SRC.indices);
/* matrizes */
function perspective(fovY,aspect,near,far){
  const f=1/Math.tan(fovY/2),m=new Float32Array(16);
  m[0]=f/aspect;m[5]=f;m[10]=(far+near)/(near-far);m[11]=-1;m[14]=2*far*near/(near-far);return m;
}
function lookAt(e,c){
  let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2];let l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;
  let xx=zz*0-1*zy,xy=1*zx-0*zz,xz=0*zy-0*zx; // up x z approx via cross(up,z)
  xx=1*zz-0*zy;xy=0*zx-0*zz;xz=0*zy-1*zx;l=Math.hypot(xx,xy,xz)||1;xx/=l;xy/=l;xz/=l;
  const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  const m=new Float32Array(16);
  m[0]=xx;m[1]=yx;m[2]=zx;m[4]=xy;m[5]=yy;m[6]=zy;m[8]=xz;m[9]=yz;m[10]=zz;
  m[12]=-(xx*e[0]+xy*e[1]+xz*e[2]);m[13]=-(yx*e[0]+yy*e[1]+yz*e[2]);m[14]=-(zx*e[0]+zy*e[1]+zz*e[2]);m[15]=1;
  return m;
}
function mul(a,b){const m=new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];m[c*4+r]=s;}return m;}
const FOV=2*Math.atan(0.384); // câmera original (tan(fov/2)=0.384 lido da cena)
function camera(){
  const aspect=canvas.clientWidth/Math.max(canvas.clientHeight,1);
  const dist=1.42/(2*0.384*aspect); // largura visível original ~1.42
  const eye=[-0.197*(dist/3.042),0.373*(dist/3.042),dist];
  return{eye,mvp:mul(perspective(FOV,aspect,0.1,100),lookAt(eye,[0,0,0])),aspect,dist,target:[0,0,0]};
}
function project(p,cam){
  const m=cam.mvp;
  const x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12];
  const y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13];
  const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];
  return[x/w,y/w]; // NDC ShiVa: x e y em [-1,1] (projectPoint original)
}

/* ---------- física original ---------- */
const sinDeg=d=>Math.sin(d*Math.PI/180);
function newBreast(center){return{center,dragging:false,dragX:0,dragY:0,
  swingPower:0.75,swingDuration:0,remaining:0,ampX:0,ampY:0,nipRot:[0,0]};}
let breasts=[newBreast([0,0,0])];
function setupBreasts(){breasts=[newBreast([0,0,0])];}
/* acelerômetro: média de 5 amostras, a_old/a_current como no original */
let sensorValues=[],aOld=[0,0,0],aCur=[0,0,0],shakeTime=0;
function accelerationChanged(x,y,z){
  sensorValues.push(x,y,z);
  while(sensorValues.length>15)sensorValues.splice(0,3);
  const n=sensorValues.length/3,avg=[0,0,0];
  for(let i=0;i<sensorValues.length;i++)avg[i%3]+=sensorValues[i]/n;
  aOld=aCur;aCur=avg;
}
let titTrans=[0,0,0],titRot=[0,0];
function updateTit(dt){
  const px=sinDeg(aCur[0]*90)*0.3, py=sinDeg(aCur[1]*90)*0.3; // maxMoveRadius=0.3
  titTrans=[px*0.6,py*0.6,0];
  titRot=[-sinDeg(py)*180/Math.PI*50*Math.PI/180, sinDeg(px)*180/Math.PI*50*Math.PI/180];
  if(Math.abs(aOld[0]-aCur[0])>0.02||Math.abs(aOld[1]-aCur[1])>0.02)shakeTime+=dt;
  else shakeTime=0;
  if(shakeTime>2)playRandomSound(); // chacoalhar >2s
}
function updateBreast(b,dt,cam){
  if(b.remaining>0){
    b.remaining=Math.max(0,b.remaining-dt);
    if(!b.dragging&&b.remaining>0){
      const f=sinDeg(b.remaining*b.swingPower*1500)/180*Math.PI*(b.remaining/b.swingDuration);
      b.nipRot=[f*b.ampY*Math.PI/180,-f*b.ampX*Math.PI/180];
      addScore(Math.round(b.swingDuration*5)); // por frame, como no original
      return;
    }
  }
  if(b.dragging){
    /* Original (onEnterFrame): delta = toque - tradução MUNDIAL do joint3
       (x/y ~0 + translação do monte), nao o ponto projetado na tela. */
    const rx=-sinDeg(b.dragY-titTrans[1])*180/Math.PI*60;
    const ry= sinDeg(b.dragX-titTrans[0])*180/Math.PI*60;
    b.nipRot=[rx*Math.PI/180,ry*Math.PI/180];
  }else if(b.remaining<=0)b.nipRot=[0,0];
}
function startDrag(b,x,y,cam){
  const proj=project([b.center[0]+titTrans[0],b.center[1]+titTrans[1],b.center[2]+0.9849],cam);
  if(Math.abs(x-proj[0])<0.3/cam.aspect&&Math.abs(y-proj[1])<0.3){
    b.dragging=true;b.dragX=x;b.dragY=y;return true;
  }
  return false;
}
function stopDrag(b,x,y,cam){
  if(!b.dragging)return;b.dragging=false;
  const proj=project([b.center[0]+titTrans[0],b.center[1]+titTrans[1],b.center[2]+0.9849],cam);
  const dx=x-proj[0],dy=y-proj[1];
  b.swingPower=0.75;
  b.swingDuration=1+Math.sqrt(dx*dx+dy*dy);
  b.remaining=b.swingDuration;
  const l=Math.hypot(dx,dy)||1;
  b.ampX=dx/l*3500;b.ampY=dy/l*3500;
  if(Math.random()*100<=10)playRandomSound(); // mFrrSoundProbability=10
}
function addScore(n){
  score+=n;
  $('score').textContent=' Score: '+score;
  localStorage.setItem('nippleScore',String(score));
}

/* ---------- render ---------- */
/* Standalone iOS com status bar translucida entrega viewport mais curta
   que a tela (licao do iBeer): estende pela diferenca exata pra arte
   encostar no fundo real, sem barra embaixo. */
function fitHeight(){
  const ext=(navigator.standalone&&window.screen.height>window.innerHeight)
    ?window.screen.height-window.innerHeight:0;
  document.documentElement.style.setProperty('--ext',ext+'px');
}
fitHeight();
function resize(){
  const dpr=Math.min(window.devicePixelRatio||1,3); // HD no iPhone, liso
  const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
}
window.addEventListener('resize',()=>{fitHeight();resize();});
function drawMesh(mesh,tex,center,nipRot,skinOn,flat,shade){
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vb);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.ib);
  const stride=12*4;
  gl.enableVertexAttribArray(LOC.aPos);gl.vertexAttribPointer(LOC.aPos,3,gl.FLOAT,false,stride,0);
  gl.enableVertexAttribArray(LOC.aNor);gl.vertexAttribPointer(LOC.aNor,3,gl.FLOAT,false,stride,12);
  gl.enableVertexAttribArray(LOC.aUv);gl.vertexAttribPointer(LOC.aUv,2,gl.FLOAT,false,stride,24);
  gl.enableVertexAttribArray(LOC.aSkin);gl.vertexAttribPointer(LOC.aSkin,4,gl.FLOAT,false,stride,32);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.uniform1i(LOC.uTex,0);
  gl.uniform3fv(LOC.uCenter,center);
  gl.uniform2fv(LOC.uNipRot,nipRot);
  gl.uniform1f(LOC.uSkinOn,skinOn);
  gl.uniform1f(LOC.uFlat,flat||0);gl.uniform1f(LOC.uShade,shade||1);
  gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
}
let lastT=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min((now-lastT)/1000,0.05);lastT=now;
  if(state!=='game')return;
  resize();
  const cam=camera();
  updateTit(dt);
  breasts.forEach(b=>updateBreast(b,dt,cam));
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  gl.clearColor(0.86,0.69,0.57,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(LOC.uMvp,false,cam.mvp);
  gl.uniform3fv(LOC.uLight,[-0.572,1.171,2.515]); // Light1 da cena original
  gl.uniform3fv(LOC.uCam,cam.eye);
  gl.uniform3fv(LOC.uTitTrans,titTrans);
  gl.uniform2fv(LOC.uTitRot,titRot);
  drawMesh(meshOne,texMain,[0,0,0],breasts[0].nipRot,1);
}
requestAnimationFrame(frame);

/* ---------- toque ---------- */
const pointers=new Map();
let edgeSwipe=null; // deslizar da borda esquerda volta ao titulo (sem botao MENU)
function touchCoords(e){
  /* Toque ShiVa: x e y em [-1,1] (sem multiplicar pelo aspect; o aspect
     so entra no limiar de inicio do drag, 0.3/aspect, como no original). */
  return[e.clientX/canvas.clientWidth*2-1,-(e.clientY/canvas.clientHeight*2-1)];
}
canvas.addEventListener('pointerdown',e=>{
  if(state!=='game')return;
  canvas.setPointerCapture(e.pointerId);
  if(!edgeSwipe&&e.clientX<=24)edgeSwipe={id:e.pointerId,x0:e.clientX,y0:e.clientY};
  const[x,y]=touchCoords(e),cam=camera();
  const order=breasts.map((b,i)=>[Math.hypot(x-project([b.center[0],b.center[1],0.9849],cam)[0],
                                             y-project([b.center[0],b.center[1],0.9849],cam)[1]),i])
                     .sort((a,b)=>a[0]-b[0]);
  for(const[,i]of order){
    if(!breasts[i].dragging&&startDrag(breasts[i],x,y,cam)){pointers.set(e.pointerId,i);break;}
  }
});
canvas.addEventListener('pointermove',e=>{
  if(edgeSwipe&&e.pointerId===edgeSwipe.id){
    const dx=e.clientX-edgeSwipe.x0,dy=e.clientY-edgeSwipe.y0;
    if(dx>=70&&dx>Math.abs(dy)*1.5){
      edgeSwipe=null;
      if(pointers.has(e.pointerId)){ // cancela o drag da teta, sem swing/som
        const b=breasts[pointers.get(e.pointerId)];
        pointers.delete(e.pointerId);b.dragging=false;b.remaining=0;b.nipRot=[0,0];
      }
      backToTitle();return;
    }
  }
  if(!pointers.has(e.pointerId))return;
  const[x,y]=touchCoords(e),b=breasts[pointers.get(e.pointerId)];
  b.dragX=x;b.dragY=y;
});
function endPointer(e){
  if(edgeSwipe&&e.pointerId===edgeSwipe.id)edgeSwipe=null;
  if(!pointers.has(e.pointerId))return;
  const[x,y]=touchCoords(e),b=breasts[pointers.get(e.pointerId)];
  pointers.delete(e.pointerId);
  stopDrag(b,x,y,camera());
}
canvas.addEventListener('pointerup',endPointer);
canvas.addEventListener('pointercancel',endPointer);
canvas.addEventListener('contextmenu',e=>e.preventDefault());

/* acelerômetro / giroscópio */
function onMotion(e){
  const g=e.accelerationIncludingGravity;if(!g||g.x===null)return;
  // iPhone em pé = repouso (0,0); inclinar/chacoalhar move, em unidades de g
  accelerationChanged(g.x/9.81,(g.y+9.81)/9.81,g.z/9.81);
}
async function requestMotion(){
  try{
    if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)
      await DeviceMotionEvent.requestPermission();
  }catch(_){}
  window.addEventListener('devicemotion',onMotion);
}

/* ---------- fluxo de telas ---------- */
function show(id){
  ['splash','title','hud'].forEach(x=>$(x).classList.toggle('on',x===id));
}
$('title').style.setProperty('--title-img','url(assets/title-'+VARIANT+'.jpg)');
$('score').textContent=' Score: '+score;
setupBreasts();resize();
setTimeout(()=>{state='title';show('title');},1400); // splash loading
$('btnStart').addEventListener('click',async()=>{
  unlockAudio();requestMotion();
  const bar=$('progress');bar.style.display='block';
  const t0=performance.now();
  (function step(){
    const p=Math.min((performance.now()-t0)/650,1);
    bar.style.width=(p*100)+'%'; // Progressbar1 original
    if(p<1)requestAnimationFrame(step);
    else{bar.style.display='none';bar.style.width='0';state='game';show('hud');setupBreasts();}
  })();
});
$('btnExit').addEventListener('click',()=>{
  state='splash';show('splash');
  setTimeout(()=>{state='title';show('title');},1400);
});
function backToTitle(){
  state='title';show('title');pointers.clear();edgeSwipe=null;
  localStorage.setItem('nippleScore',String(score));
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)localStorage.setItem('nippleScore',String(score));
});
/* gancho de teste (não é UI) */
window.__inippli=window.__nipple={get state(){return state},get score(){return score},get variant(){return VARIANT},
  breasts:()=>breasts.map(b=>({dragging:b.dragging,remaining:b.remaining,nipRot:b.nipRot,nipRotDeg:b.nipRot.map(r=>r*180/Math.PI),dragX:b.dragX,dragY:b.dragY,swingDuration:b.swingDuration,ampX:b.ampX,ampY:b.ampY})),
  shake:()=>{for(let i=0;i<40;i++)accelerationChanged(Math.sin(i)*0.4,Math.cos(i)*0.4,0);shakeTime=2.1;}};

if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
