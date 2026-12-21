import * as THREE from 'three';
import {GLTFLoader} from './lib/loaders/GLTFLoader.js';
import {RoomEnvironment} from './lib/environments/RoomEnvironment.js';
import * as SU from './lib/utils/SkeletonUtils.js';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const save=JSON.parse(localStorage.na3||'{"xp":0,"w":0,"sens":100,"auto":true,"mute":false,"flash":2,"best":0}');
if(!save.v4){save.auto=false;save.v4=1}
const persist=()=>localStorage.na3=JSON.stringify(save);
// ================= audio (procedural)
let ac;const initAudio=()=>{if(!ac)ac=new(window.AudioContext||window.webkitAudioContext)()};
const tone=(f0,f1,d,t='square',v=.15)=>{if(!ac||save.mute)return;const o=ac.createOscillator(),n=ac.createGain(),T=ac.currentTime;o.type=t;o.frequency.setValueAtTime(f0,T);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),T+d);n.gain.setValueAtTime(v,T);n.gain.exponentialRampToValueAtTime(.001,T+d);o.connect(n).connect(ac.destination);o.start();o.stop(T+d)};
let nbuf;const noise=(d,v,fq)=>{if(!ac||save.mute)return;if(!nbuf){nbuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nbuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}const s=ac.createBufferSource(),f=ac.createBiquadFilter(),n=ac.createGain(),T=ac.currentTime;s.buffer=nbuf;f.type='lowpass';f.frequency.value=fq;n.gain.setValueAtTime(v,T);n.gain.exponentialRampToValueAtTime(.001,T+d);s.connect(f).connect(n).connect(ac.destination);s.start();s.stop(T+d)};
const vib=p=>navigator.vibrate&&navigator.vibrate(p);
// ================= renderer / scenes
const vid=$('v'),cvs=$('gl'),R=new THREE.WebGLRenderer({canvas:cvs,antialias:true,alpha:true,powerPreference:'high-performance'});R.setClearColor(0x000000,0);
R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.autoClear=false;
const MPS={on:false,role:null,code:'',peer:null,id:'h',idx:0,seq:0,name:'',conns:{},remotes:{},lastSeen:{},mqMap:{},mq:null,mqIv:null,alSet:{},alWait:0,sims:null,simIv:null,connected:false,aligned:false,rAligned:false,goSent:false,origin:{x:0,z:0,yaw:0},pend:{},hitId:0,sendT:0};
const toS=(x,z)=>{const dx=x-MPS.origin.x,dz=z-MPS.origin.z,c=Math.cos(MPS.origin.yaw),s=Math.sin(MPS.origin.yaw);return [dx*c-dz*s,dx*s+dz*c]};
const fromS=(sx,sz)=>{const c=Math.cos(MPS.origin.yaw),s=Math.sin(MPS.origin.yaw);return [sx*c+sz*s+MPS.origin.x,-sx*s+sz*c+MPS.origin.z]};
let skyTex,fogObj,AR=null,xrSession=null,probesOn=false,frameNo=0,BOUND=22;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(72,1,.05,120);cam.rotation.order='YXZ';
const vscene=new THREE.Scene(),vcam=new THREE.PerspectiveCamera(58,1,.01,10);
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=vcam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();vcam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
{const c=document.createElement('canvas');c.width=2;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#04061a');g.addColorStop(.55,'#1a1f5c');g.addColorStop(1,'#5b2a8f');x.fillStyle=g;x.fillRect(0,0,2,256);scene.background=skyTex=new THREE.CanvasTexture(c);scene.fog=fogObj=new THREE.Fog(0x1a1f5c,28,70)}
scene.add(new THREE.HemisphereLight(0xa8b8ff,0x3a2266,1.25));const sun=new THREE.DirectionalLight(0xffffff,1.1);sun.position.set(8,20,6);scene.add(sun);
vscene.add(new THREE.HemisphereLight(0xffffff,0x6a5aa0,1.7));{const d=new THREE.DirectionalLight(0xffffff,1.4);d.position.set(1,2,2);vscene.add(d)}
// ================= arena
const WALL=22,AABB=[],arenaG=new THREE.Group();scene.add(arenaG);
function box(cx,cz,w,d,h,col,edge=0x00f0ff){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:col}));m.position.set(cx,h/2,cz);arenaG.add(m);
 const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:edge}));e.position.copy(m.position);arenaG.add(e);
 const top=new THREE.Mesh(new THREE.PlaneGeometry(w*.8,d*.8),new THREE.MeshBasicMaterial({color:edge,transparent:true,opacity:.35}));top.rotation.x=-Math.PI/2;top.position.set(cx,h+.01,cz);arenaG.add(top);
 AABB.push({x0:cx-w/2,x1:cx+w/2,z0:cz-d/2,z1:cz+d/2,h})}
{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#101a3e';x.fillRect(0,0,256,256);x.strokeStyle='#2c6bff';x.lineWidth=3;x.strokeRect(0,0,256,256);x.strokeStyle='#1b3a8a';x.lineWidth=1;for(let i=1;i<4;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,256);x.moveTo(0,i*64);x.lineTo(256,i*64);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(WALL,WALL);t.anisotropy=4;
 const f=new THREE.Mesh(new THREE.PlaneGeometry(WALL*2+2,WALL*2+2),new THREE.MeshLambertMaterial({map:t}));f.rotation.x=-Math.PI/2;arenaG.add(f)}
for(const [cx,cz,w,d] of [[0,-WALL-.5,WALL*2+2,1],[0,WALL+.5,WALL*2+2,1],[-WALL-.5,0,1,WALL*2+2],[WALL+.5,0,1,WALL*2+2]]){box(cx,cz,w,d,6,0x1a2766,0xff2e88);}
for(const [x,z,w,d,h,c,e] of [[0,0,6,6,2.4,0x28306e,0x00f0ff],[-10,-8,3,3,3.2,0x40256e,0xff2e88],[10,8,3,3,3.2,0x40256e,0xff2e88],[-10,9,4,2,1.1,0x1d4a7a,0x3cff9a],[10,-9,4,2,1.1,0x1d4a7a,0x3cff9a],[0,-13,9,1.5,2.6,0x28306e,0x00f0ff],[0,13,9,1.5,2.6,0x28306e,0x00f0ff],[-16,0,1.5,8,2.6,0x40256e,0xffd84a],[16,0,1.5,8,2.6,0x40256e,0xffd84a],[-5,6,2,2,1.1,0x1d4a7a,0x3cff9a],[5,-6,2,2,1.1,0x1d4a7a,0x3cff9a],[-6,-17,3,3,1.8,0x28306e,0xff2e88],[6,17,3,3,1.8,0x28306e,0xff2e88]])box(x,z,w,d,h,c,e);
for(const [x,z,c] of [[-WALL,-WALL,0x00f0ff],[WALL,-WALL,0xff2e88],[-WALL,WALL,0xff2e88],[WALL,WALL,0x00f0ff]]){const l=new THREE.PointLight(c,60,22);l.position.set(x*.8,4,z*.8);arenaG.add(l)}
const SPAWNS=[[-18,-18],[18,-18],[-18,18],[18,18],[0,-19],[0,19],[-19,0],[19,0]];
function pushOut(p,r){for(let i=0;i<2;i++)for(const b of AABB){const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1),dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;
 if(d2<r*r){if(d2>1e-6){const d=Math.sqrt(d2);p.x=cx+dx/d*r;p.z=cz+dz/d*r}else{p.x=b.x0-r}}}
 p.x=clamp(p.x,-BOUND+r,BOUND-r);p.z=clamp(p.z,-BOUND+r,BOUND-r)}
function segGrid(o,d,max){const m=Math.min(max,40);for(let t=.05;t<m;t+=.06){const y=o.y+d.y*t;if(y>.2&&y<1.9){const i=gidx(o.x+d.x*t,o.z+d.z*t);if(i>=0&&G.solid[i])return t}}return max}
function segAABB(o,d,max){if(AR==='xr'&&G.ready)return segGrid(o,d,max);let best=max;for(const b of AABB){let t0=0,t1=best;
 for(const [oo,dd,lo,hi] of [[o.x,d.x,b.x0,b.x1],[o.y,d.y,0,b.h],[o.z,d.z,b.z0,b.z1]]){if(Math.abs(dd)<1e-8){if(oo<lo||oo>hi){t0=1e9;break}}else{let a=(lo-oo)/dd,c=(hi-oo)/dd;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)break}}
 if(t0<=t1&&t0<best&&t0>=0)best=t0}return best}
function raySphere(o,d,c,r){const ox=o.x-c.x,oy=o.y-c.y,oz=o.z-c.z,b=ox*d.x+oy*d.y+oz*d.z,cc=ox*ox+oy*oy+oz*oz-r*r,h=b*b-cc;if(h<0)return -1;const t=-b-Math.sqrt(h);return t>0?t:-1}
const los=(a,b)=>{const d=b.clone().sub(a),L=d.length();d.divideScalar(L);return segAABB(a,d,L)>=L-.01};
// ================= assets
const WEAPONS=[
 {n:'VECTOR SMG',f:'wpn_smg',len:.5,mag:30,rate:.085,dmg:11,auto:true,sp:.014,pel:1,rel:2.3,col:0x00f0ff,pos:[.115,-.125,-.54],ry:.10,desc:'Fast auto fire',zoom:1.3,wave:1,sfx:'smg',lhR:[0,-.06,.10],magR:[0,-.20,.02]},
 {n:'PISTOL',f:'wpn_pistol',len:.24,mag:12,rate:.2,dmg:24,auto:false,sp:.004,pel:1,rel:1.7,col:0x00f0ff,pos:[.085,-.105,-.42],ry:.06,desc:'Accurate, 12 rounds',zoom:1.2,wave:1,sfx:'pistol',lhR:[0,-.07,.04],magR:[0,-.16,.02]},
 {n:'P90 PDW',f:'wpn_pdw',len:.5,mag:40,rate:.07,dmg:9,auto:true,sp:.016,pel:1,rel:2.5,col:0x00f0ff,pos:[.10,-.09,-.50],ry:.08,desc:'Bullpup, 40 rounds',zoom:1.3,wave:1,sfx:'pdw',lhR:[0,.10,-.02],magR:[0,.14,0]},
 {n:'M4 RIFLE',f:'wpn_rifle',len:.6,mag:30,rate:.1,dmg:14,auto:true,sp:.010,pel:1,rel:2.6,col:0x00f0ff,pos:[.115,-.125,-.54],ry:.10,desc:'Accurate auto rifle',zoom:1.8,wave:1,sfx:'rifle',lhR:[0,-.10,.25],magR:[0,-.2,0]},
 {n:'PUMP SHOTGUN',f:'wpn_shotgun',len:.6,mag:8,rate:.8,dmg:12,auto:false,sp:.07,pel:7,rel:3.0,col:0xffa040,pos:[.11,-.12,-.52],ry:.08,desc:'Close range, 7 pellets',zoom:1.15,wave:1,sfx:'shotgun',pump:1,chD:.09,lhR:[0,-.08,.12],magR:[0,0,0]},
 {n:'SNIPER',f:'wpn_sniper',len:.7,mag:5,rate:1.1,dmg:90,auto:false,sp:0,pel:1,rel:3.0,col:0xb58cff,scope:true,pos:[.11,-.16,-.68],ry:.08,desc:'One shot, scoped',wave:1,sfx:'sniper',bolt:1,chD:.06,lhR:[0,-.05,.10],magR:[0,-.12,0]}];
const models={};let robot=null,robotClips=[];

// ---- surface detail: object-space noise adds wear, grain and a fine bump to the weapon materials
const DETAIL_GLSL=`
varying vec3 vOP; uniform float uDS; uniform float uBump; uniform float uWear;
float h3(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return n3(p)*.5+n3(p*2.1)*.25+n3(p*4.3)*.125+n3(p*8.7)*.0625;}
vec3 perturbN(vec3 sp,vec3 sn,vec2 dH){vec3 sx=normalize(dFdx(sp)),sy=normalize(dFdy(sp));vec3 R1=cross(sy,sn),R2=cross(sn,sx);float fDet=dot(sx,R1);fDet*=(float(gl_FrontFacing)*2.0-1.0);vec3 g=sign(fDet)*(dH.x*R1+dH.y*R2);return normalize(abs(fDet)*sn-g);}
`;
function patchDetail(m,scale,bump,wear){if(!m||m.userData.dp)return;m.userData.dp=1;
 m.onBeforeCompile=sh=>{sh.uniforms.uDS={value:scale};sh.uniforms.uBump={value:bump};sh.uniforms.uWear={value:wear};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+DETAIL_GLSL)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n float nz=fbm(vOP*uDS);float scr=smoothstep(.62,.78,fbm(vOP*uDS*2.7+3.1));roughnessFactor=clamp(roughnessFactor+(nz-.5)*.42-scr*.18,.06,1.);diffuseColor.rgb*=(0.86+0.28*fbm(vOP*uDS*.5+7.))*(1.0+scr*uWear*.9);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n {float hh=fbm(vOP*uDS*6.);normal=perturbN(-vViewPosition,normal,vec2(dFdx(hh),dFdy(hh))*uBump);}')}}
const gltfL=new GLTFLoader(),LEDS=[];
function prepWeapon(w,root){const parts={mag:[],charge:[],lh:[],rh:[]},tmp=new THREE.Box3(),c=V3(),marks={};
 root.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const n=o.name;
  if(n=='Muzzle'||n=='EjectPort'||n=='Sight_Aim'){tmp.setFromObject(o).getCenter(c);marks[n]=c.clone();o.visible=false;return}
  o.userData.p0=o.position.clone();
  if(/^mag/.test(n))parts.mag.push(o);else if(n=='charge')parts.charge.push(o);else if(/^lh_/.test(n))parts.lh.push(o);else if(/^rh_/.test(n))parts.rh.push(o);
  const mt=o.material;if(mt&&mt.name=='led'){mt.color.setHex(w.col);mt.emissive.setHex(w.col);mt.emissiveIntensity=1.4}
  if(mt&&mt.name=='reddot'){mt.emissiveIntensity=2}
  if(mt){mt.envMapIntensity=1.1;const nm=mt.name;if(/glove|sleeve/.test(nm))patchDetail(mt,260,.5,0);else if(/polymer|magpoly|fde|tan/.test(nm))patchDetail(mt,160,.35,.3);else if(/steel|gunmetal|shroud|slide|brass/.test(nm))patchDetail(mt,120,.18,.6)}});
 const g=new THREE.Group();g.add(root);w.model=g;w.parts=parts;w.tip=marks.Muzzle||V3(0,0,-.4);w.eject=marks.EjectPort||V3(.02,0,0);w.sight=marks.Sight_Aim||V3(0,.1,0)}
const NADEM={},NADEW={};let nadeAnim=null;
function prepNade(kind,root){const parts={pin:[],hand:[]},world=new THREE.Group();
 root.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;o.userData.p0=o.position.clone();const n=o.name,mt=o.material;if(/^pin_/.test(n))parts.pin.push(o);else if(/^rh_/.test(n))parts.hand.push(o);
  if(mt){mt.envMapIntensity=1.1;if(/glove|sleeve/.test(mt.name))patchDetail(mt,260,.5,0);else if(/steel|fuse|flashbody|grenade|blackcap/.test(mt.name))patchDetail(mt,120,.2,.5)}});
 root.traverse(o=>{if(o.isMesh&&/^(g_)/.test(o.name)){const c=o.clone();c.position.copy(o.position);world.add(c)}});
 const g=new THREE.Group();g.add(root);g.userData.parts=parts;NADEM[kind]=g;NADEW[kind]=world}
async function loadAssets(){
 const prog=$('load');let n=0;const tot=WEAPONS.length,tick=()=>{prog.textContent='LOADING ARENA... '+(++n)+'/'+tot};
 const gs=await Promise.all(WEAPONS.map(w=>gltfL.loadAsync('assets/v2/'+w.f+'.glb').then(x=>{tick();return x})));
 WEAPONS.forEach((w,i)=>prepWeapon(w,gs[i].scene));
 {const ng=await Promise.all(['gren_frag','gren_flash'].map(n=>gltfL.loadAsync('assets/v2/'+n+'.glb')));prepNade('frag',ng[0].scene);prepNade('flash',ng[1].scene)}
 const pm=new THREE.PMREMGenerator(R),env=pm.fromScene(new RoomEnvironment(),.04).texture;vscene.environment=env;scene.environment=env;scene.environmentIntensity=vscene.environmentIntensity=.9;
}
function renderThumb(w,cv){const r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true}),sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(30,2.2,.01,10);
 sc.add(new THREE.HemisphereLight(0xffffff,0x887799,2.2));const d=new THREE.DirectionalLight(0xffffff,1.5);d.position.set(1,2,3);sc.add(d);
 const m=SU.clone(w.model);m.rotation.y=-Math.PI/2+.5;sc.add(m);c.position.set(0,.1,w.len*2.3);c.lookAt(0,0,-w.len*.35);r.setSize(cv.clientWidth||128,cv.clientHeight||56,false);r.render(sc,c);r.dispose()}
// ================= effects
const tracers=[],tracerGeo=new THREE.BoxGeometry(.03,.03,1);
function tracer(a,b,col,w=1){let t=tracers.find(x=>!x.m.visible);if(!t){const m=new THREE.Mesh(tracerGeo,new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(m);t={m,life:0};tracers.push(t)}
 const L=a.distanceTo(b);t.m.position.copy(a).lerp(b,.5);t.m.lookAt(b);t.m.scale.set(w,w,L);t.m.material.color.setHex(col);t.m.material.opacity=1;t.m.visible=true;t.life=.09}

// ---- reel-style feedback: damage numbers, ejected casings, tracking warning
function dmgNum(n,crit){const d=document.createElement('div');d.className='dnum'+(crit?' crit':'');d.textContent=Math.round(n);d.style.left=(50+rnd(-3,3))+'%';$('hud').appendChild(d);setTimeout(()=>d.remove(),750)}
const casings=[],casGeo=new THREE.BoxGeometry(.011,.011,.03),casMat=new THREE.MeshStandardMaterial({color:0xc9a24a,metalness:1,roughness:.35});
function ejectCasing(w){if(!w.eject||w.pel>1&&false)return;vm.updateMatrixWorld(true);const p=w.eject.clone();curModel.localToWorld(p);const wp=AR==='xr'?p:cam.localToWorld(p);
 let c=casings.find(x=>!x.m.visible);if(!c){const m=new THREE.Mesh(casGeo,casMat);scene.add(m);c={m,v:V3(),t:0,spin:V3()};casings.push(c)}
 const r=V3(1,0,0).applyQuaternion(cam.quaternion),u=V3(0,1,0).applyQuaternion(cam.quaternion),f=camDir();
 c.m.position.copy(wp);c.v.copy(r).multiplyScalar(rnd(1.4,2.2)).addScaledVector(u,rnd(1.2,2)).addScaledVector(f,rnd(-.4,.3));c.spin.set(rnd(-12,12),rnd(-12,12),rnd(-12,12));c.t=1.1;c.m.visible=true}
function stepCasings(dt){for(const c of casings){if(!c.m.visible)continue;c.t-=dt;c.v.y-=9*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=c.spin.x*dt;c.m.rotation.y+=c.spin.y*dt;if(c.m.position.y<.01){c.m.position.y=.01;c.v.multiplyScalar(.4);c.v.y*=-.3;c.spin.multiplyScalar(.5)}if(c.t<=0)c.m.visible=false}}
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const PN=300,pPos=new Float32Array(PN*3),pCol=new Float32Array(PN*3),pVel=new Float32Array(PN*3),pLife=new Float32Array(PN);let pi=0;
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const pts=new THREE.Points(pGeo,new THREE.PointsMaterial({size:.22,map:glowTex,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);
function burst(p,col,n=10,sp=3){const c=new THREE.Color(col);for(let k=0;k<n;k++){const i=pi++%PN;pPos.set([p.x,p.y,p.z],i*3);pVel.set([rnd(-sp,sp),rnd(0,sp),rnd(-sp,sp)],i*3);pCol.set([c.r,c.g,c.b],i*3);pLife[i]=rnd(.3,.7)}}
function stepFx(dt){stepCasings(dt);stepDecals(dt);stepFireballs(dt);for(const t of tracers)if(t.m.visible){t.life-=dt;t.m.material.opacity=Math.max(0,t.life*11);if(t.life<=0)t.m.visible=false}
 for(let i=0;i<PN;i++){if(pLife[i]>0){pLife[i]-=dt;pVel[i*3+1]-=7*dt;for(let k=0;k<3;k++)pPos[i*3+k]+=pVel[i*3+k]*dt;if(pLife[i]<=0)pPos[i*3+1]=-99}else pPos[i*3+1]=-99}pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true}
// ================= entities
const NAMES=['RAVEN','VIPER','GHOST','NOVA','BLAZE','ECHO','SHADE','ZEN'],COLS=[0xff2e88,0x3cff9a,0xffd84a,0xb58cff,0xff9a2e,0x00f0ff];
const P={name:'YOU',pos:V3(0,0,18),yaw:Math.PI,pitch:0,hp:100,tags:0,deaths:0,dead:false,rt:0,lastHit:99,vel:V3(),bob:0,col:0x00f0ff,isP:true,streak:0};
const bots=[],gl=R.getContext();
function mkBot(i){const o=SU.clone(robot),s=robot.userData.s;o.scale.setScalar(s);
 const col=COLS[i%COLS.length],mats=[];o.traverse(m=>{if(m.isMesh||m.isSkinnedMesh){m.frustumCulled=false;m.material=(Array.isArray(m.material)?m.material:[m.material]).map(x=>{const y=x.clone();mats.push(y);return y});if(m.material.length==1)m.material=m.material[0]}});
 const root=new THREE.Group();root.add(o);scene.add(root);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.62,24),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.9,side:2}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;root.add(ring);
 const vest=new THREE.Mesh(new THREE.BoxGeometry(.5,.38,.34),new THREE.MeshBasicMaterial({color:col}));vest.position.set(0,1.18,0);root.add(vest);
 const tc=document.createElement('canvas');tc.width=256;tc.height=64;const tx=tc.getContext('2d');tx.font='800 40px Segoe UI,sans-serif';tx.textAlign='center';tx.fillStyle='#'+col.toString(16).padStart(6,'0');tx.shadowColor='#000';tx.shadowBlur=8;tx.fillText(NAMES[i],128,46);
 const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(tc),depthTest:true,transparent:true}));tag.scale.set(1.5,.375,1);tag.position.y=2.3;tag.renderOrder=9;root.add(tag);
 const mx=new THREE.AnimationMixer(o),act={};robotClips.forEach(c=>{const k=c.name.split('_').pop().toLowerCase();act[k]=mx.clipAction(c)});
 if(act.death){act.death.setLoop(THREE.LoopOnce);act.death.clampWhenFinished=true}
 const b={i,name:NAMES[i],col,root,o,mats,mx,act,cur:null,pos:V3(),yaw:0,hp:100,tags:0,deaths:0,dead:true,rt:0,wp:V3(),tgt:null,fireT:0,seen:0,strafe:1,strafeT:0,stun:0,inv:0,acc:.38+i*.04,stuck:0,hitF:0,streak:0,isP:false};
 const probe=new THREE.Mesh(new THREE.SphereGeometry(.45,8,6),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));probe.position.y=1.0;root.add(probe);b.q=gl.createQuery();b.qAct=false;b.qPend=false;b.lastQ=0;b.vis=true;
 probe.onBeforeRender=()=>{if(probesOn&&!b.qPend&&!b.qAct){gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,b.q);b.qAct=true}};
 probe.onAfterRender=()=>{if(b.qAct){gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);b.qAct=false;b.qPend=true;b.lastQ=frameNo}};
 root.visible=false;bots.push(b);return b}
function pollVis(){for(const b of bots){if(!probesOn){b.vis=true;continue}if(b.qPend&&gl.getQueryParameter(b.q,gl.QUERY_RESULT_AVAILABLE)){b.vis=!!gl.getQueryParameter(b.q,gl.QUERY_RESULT);b.qPend=false}if(frameNo-b.lastQ>20)b.vis=true}}
function play(b,n,fade=.2){const a=b.act[n];if(!a||b.cur===a)return;if(b.cur)b.cur.fadeOut(fade);a.reset().fadeIn(fade).play();b.cur=a}
const farSpawn=()=>{if(AR){let x,z;for(let k=0;k<30;k++){const a=P.yaw+rnd(-1.1,1.1),r=rnd(3,6.5);x=P.pos.x-Math.sin(a)*r;z=P.pos.z-Math.cos(a)*r;if(!G.ready||AR!=='xr'){break}const i=gidx(x,z);if(i>=0&&!G.blk[i])break}return [x,z]}let best=null,bd=-1;for(const [x,z] of SPAWNS){let m=1e9;for(const e of allEnts())if(!e.dead)m=Math.min(m,Math.hypot(e.pos.x-x,e.pos.z-z));if(m>bd){bd=m;best=[x,z]}}return best};
function respawn(e){if(e.isP&&AR){e.hp=100;e.dead=false;e.inv=1.6;P.lastHit=99;$('respawn').style.display='none';setAmmoFull();return}const [x,z]=farSpawn();e.pos.set(x,0,z);e.hp=100;e.dead=false;e.inv=1.6;if(e.isP){P.yaw=Math.atan2(x,z);P.pitch=0;P.lastHit=99;$('respawn').style.display='none';setAmmoFull()}else{e.root.visible=true;e.root.rotation.set(0,0,0);e.tgt=null;e.stun=0;play(e,'idle');e.wp.copy(e.pos);pickWp(e)}}
const pickWp=b=>{if(AR)b.wp.set(P.pos.x+rnd(-5,5),0,P.pos.z+rnd(-5,5));else b.wp.set(rnd(-17,17),0,rnd(-17,17));b.stuck=0};
// ================= weapons / player state
if((save.w|0)>=WEAPONS.length)save.w=0;let wi=save.w||0,ammo=[],relT=0,coolT=0,ads=false,firing=false,flashN=save.flash||2,flashes=[],muzzle=0,kick=0,swapT=0,heat=0;
const setAmmoFull=()=>{ammo=WEAPONS.map(w=>w.mag);relT=0};
const vm=new THREE.Group();vscene.add(vm);let curModel=null;
const mflash=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffffff,blending:THREE.AdditiveBlending,transparent:true,depthTest:false}));mflash.visible=false;mflash.renderOrder=5;
function equip(i){if(nadeAnim)return;wi=i;save.w=i;persist();if(curModel)vm.remove(curModel);curModel=WEAPONS[i].model;curModel.rotation.set(0,WEAPONS[i].ry,0);vm.add(curModel);curModel.add(mflash);mflash.position.copy(WEAPONS[i].tip);mflash.position.z-=.02;adsK=0;swapT=.25;relT=0;ads=false;$('bAim').classList.remove('on');updHud()}
const curW=()=>WEAPONS[wi];let adsK=0;
const cRay=V3(0,0,-1);
function updCenterRay(){if(AR==='xr'&&R.xr.isPresenting){try{const xc=R.xr.getCamera().cameras[0];if(xc&&xc.projectionMatrixInverse){cRay.set(0,0,-1).applyMatrix4(xc.projectionMatrixInverse);if(cRay.z<-1e-4){cRay.multiplyScalar(1/-cRay.z)}else cRay.set(0,0,-1)}}catch(_){cRay.set(0,0,-1)}}else cRay.set(0,0,-1)}
function camDir(){return V3(cRay.x,cRay.y,cRay.z).normalize().applyQuaternion(cam.quaternion)}
function castRay(o,d,max,ignore){let t=segAABB(o,d,max);if(d.y<-1e-4){const tf=-o.y/d.y;if(tf>0&&tf<t)t=tf}if(AR==='xr'){const td=depthRayT(o,d,max);if(td<t)t=td}let hit={t,bot:null,head:false};
 for(const e of allEnts()){if(e===ignore||e.dead||(AR==='xr'&&!e.isP&&!e.isRemote&&e.vis===false))continue;const cx=e.pos.x,cz=e.pos.z,rm=e.isRemote;
  const th=raySphere(o,d,V3(cx,rm?e.eye-.05:(e.isP?1.62:1.5),cz),rm?.24:(e.isP?.26:.34));if(th>0&&th<hit.t){hit={t:th,bot:e,head:true};continue}
  for(const y of rm?[e.eye*.35,e.eye*.55,e.eye*.78]:(e.isP?[.55,1.0,1.4]:[.5,.9,1.2])){const tb=raySphere(o,d,V3(cx,y,cz),rm?.34:(e.isP?.36:.42));if(tb>0&&tb<hit.t){hit={t:tb,bot:e,head:false}}}}
 return hit}
function ent2eye(e){return V3(e.pos.x,e.isP?(AR?cam.position.y:1.6):1.2,e.pos.z)}
function damage(e,amt,att,head){if(e.dead||e.inv>0)return false;e.hp-=amt;
 if(e.isP){P.lastHit=0;$('dmg').style.opacity=Math.min(1,.5+(100-P.hp)/100);vib(60);if(att&&!att.isP)hitDir=Math.atan2(att.pos.x-P.pos.x,att.pos.z-P.pos.z);tone(140,60,.2,'sawtooth',.2)}else{e.hitF=.12;if(att&&att.isP&&!e.tgt)e.tgt=att}
 if(e.hp<=0){die(e,att,head);return true}return false}
let hitDir=0;
function die(e,att,head){e.dead=true;e.hp=0;e.deaths++;e.rt=3.2;e.streak=0;if(e.isP&&MPS.on)mpSend({t:'kill',by:att&&att.isRemote?att.id:null,name:MPS.name||'PLAYER'});
 if(att&&att!==e){att.tags++;att.streak++}
 if(e.isP){$('respawn').style.display='flex';firing=false;vib([100,50,100])}else{play(e,'death',.1);setTimeout(()=>{if(e.dead)e.root.visible=true},0);burst(V3(e.pos.x,1,e.pos.z),e.col,24,4);}
 feed(att?att.name:'?',e.name,att&&att.isP);if(att&&att.isP&&Math.random()<.3){ammo=WEAPONS.map(w=>w.mag);relT=0;say('+1 MAGAZINE','#00f0ff',1)}
 if(att&&att.isP){const n=att.streak;say(['','TARGET DOWN · '+e.name,'DOUBLE TAG','TRIPLE TAG','ON FIRE','UNSTOPPABLE'][Math.min(n,5)]||'TARGET DOWN',n>2?'#ffd84a':'#00f0ff',1.1);tone(300,40,.35,'sawtooth',.2);tone(900,200,.2,'square',.1);vib([20,30,20])}}
function feed(a,v,me){const d=document.createElement('div');d.textContent=a+'  ▸  '+v;if(me)d.className='me';$('feed').prepend(d);setTimeout(()=>d.remove(),3300);while($('feed').children.length>3)$('feed').lastChild.remove()}
let bannerT=0;function say(t,c='#fff',d=1.2){const b=$('banner');b.textContent=t;b.style.color=c;b.style.opacity=1;bannerT=d}
function fire(){if(state!='play'||P.dead||coolT>0||nadeAnim)return;if(relT>0){if(!fire.n||performance.now()-fire.n>700){say('RELOADING','#ffd84a',.6);fire.n=performance.now()}return}const w=curW();if(ammo[wi]<=0){reload();return}
 ammo[wi]--;coolT=w.rate;ejectCasing(w);muzzle=.06;kick=w.pel>1?1.3:w.auto?.45:.8;heat=Math.min(1,heat+.07);vib(w.pel>1?30:12);
 {const f=w.sfx;if(f=='smg'){tone(1100,160,.07,'sawtooth',.11);noise(.07,.2,4500);tone(90,50,.06,'sine',.2)}else if(f=='pistol'){tone(1300,120,.1,'sawtooth',.14);noise(.11,.3,3500);tone(110,45,.1,'sine',.3)}else if(f=='rifle'){tone(1000,140,.08,'sawtooth',.13);noise(.09,.26,4000);tone(80,40,.08,'sine',.26)}else if(f=='shotgun'){tone(180,40,.28,'sawtooth',.3);noise(.25,.4,2200);tone(70,30,.3,'sine',.35)}else if(f=='sniper'){tone(2200,50,.5,'sawtooth',.2);noise(.45,.5,1800);tone(60,28,.6,'sine',.4)}else{tone(1500,200,.05,'square',.08);noise(.05,.17,6500);tone(130,60,.05,'sine',.16)}}
 const o=cam.position.clone(),mv=P.vel.length()/6,spread=w.sp*(ads?.45:1)+mv*.012,fw=camDir(),right=V3(1,0,0).applyQuaternion(cam.quaternion),up=V3(0,1,0).applyQuaternion(cam.quaternion);
 vm.updateMatrixWorld(true);const mt=w.tip.clone();curModel.localToWorld(mt);const muz=AR==='xr'?mt:cam.localToWorld(mt),anyHit=[];
 for(let p=0;p<w.pel;p++){const a=rnd(0,6.28),s=Math.sqrt(Math.random())*spread,d=fw.clone().addScaledVector(right,Math.cos(a)*s).addScaledVector(up,Math.sin(a)*s).normalize();
  let h=castRay(o,d,80,P);
  if(!h.bot&&w.pel==1){let best=null,ba=(ads?.05:.09);for(const b of [...bots,...Object.values(MPS.remotes)]){if(b.dead||(AR==='xr'&&!b.isRemote&&b.vis===false))continue;const to=V3(b.pos.x,b.isRemote?b.eye*.6:1.0,b.pos.z).sub(o),L=to.length();to.divideScalar(L);const ang=Math.acos(clamp(to.dot(d),-1,1))*Math.min(1,L/10+.3);if(ang<ba&&segAABB(o,to,L)>=L-.1){ba=ang;best=b}}
   if(best){const L=V3(best.pos.x,best.isRemote?best.eye*.6:1.0,best.pos.z).distanceTo(o);h={t:L,bot:best,head:false}}}
  const end=o.clone().addScaledVector(d,Math.min(h.t,80));tracer(muz,end,w.col,w.pel>1?.5:1);
  if(h.bot){const dm=w.dmg*(h.head?1.6:1)*(w.pel>1?clamp(1.25-h.t/14,.35,1):1);if(h.bot.isRemote)hitRemote(h.bot,dm,h.head,o);else{damage(h.bot,dm,P,h.head);dmgNum(dm,h.head)}burst(end,h.head?0xffd84a:0xffffff,8,3);anyHit.push(h.head);
   if(!h.bot.isRemote){const hm=$('hm');hm.style.opacity=1;hm.style.borderColor=h.head?'#ffd84a':'#fff';setTimeout(()=>hm.style.opacity=0,120);tone(h.head?2600:1800,h.head?2000:1500,.05,'square',.07)}}
  else{burst(end,w.col,4,2);if(h.t<79){const n=surfNormal(end,d);decal(end,n)}}}
 if(MPS.on)mpSend({t:'shot',o:toS3(muz),d:toSd(fw),w:wi});
 for(const b of bots)if(!b.dead&&b.pos.distanceTo(P.pos)<25&&!b.tgt)b.tgt=P;
 if(ammo[wi]<=0)reload();updHud()}
function reload(){if(nadeAnim)return;const w=curW();if(ammo[wi]>=w.mag&&relT<=0&&!P.dead&&state=='play'){say('MAGAZINE FULL','#9fc9ff',.5)}if(relT>0||ammo[wi]>=w.mag||P.dead)return;relT=w.rel;ads=false;$('bAim').classList.remove('on');tone(300,500,.1,'triangle',.1);noise(.1,.1,800);vib(15);updHud()}
let flashFx=0,fragN=2;
const NADE={flash:{fuse:1.3,col:0xdddddd,r:.085},frag:{fuse:2.1,col:0x4d6a3a,r:.1}},fireballs=[];
function throwNade(kind){const cnt=kind=='flash'?flashN:fragN;if(cnt<=0||state!='play'||P.dead||nadeAnim)return;if(kind=='flash'){flashN--;save.flash=flashN;persist()}else fragN--;
 const m=NADEM[kind];if(!m)return;ads=false;relT=0;vm.remove(curModel);m.traverse(o=>{if(o.isMesh)o.visible=true});m.rotation.set(0,0,0);vm.add(m);nadeAnim={kind,t:0,rel:false,model:m};tone(900,1500,.05,'square',.07);updHud()}
function releaseNade(){const a=nadeAnim;a.rel=true;const d=camDir(),m=NADEW[a.kind].clone();scene.add(m);flashes.push({m,kind:a.kind,p:cam.position.clone().addScaledVector(d,.5).add(V3(0,-.12,0)),v:d.clone().multiplyScalar(12).add(V3(0,2.5,0)),t:NADE[a.kind].fuse});
 a.model.traverse(o=>{if(o.isMesh&&/^(g_|pin_)/.test(o.name))o.visible=false});tone(500,800,.1,'square',.1);vib(20)}
function animNade(dt){const a=nadeAnim,t=(a.t+=dt),m=a.model;let ox=0,oy=0,oz=0,rx=0;
 if(t<.18){oy=-.22*(1-sm(0,.18,t))}else if(t<.5){const b=sm(.32,.5,t);oz=.035*b;rx=.38*b;ox=-.01*sm(.18,.32,t)}else if(t<.8){const k=sm(.5,.72,t);oz=.035-.17*k;rx=.38-.8*k;oy=-.03*k}else{const k=sm(.8,.95,t);oz=-.13;rx=-.4;oy=-.03-.25*k}
 vm.position.set(.02+ox,-.05+oy,-.30+oz);vm.rotation.set(rx,0,0);
 const pk=sm(.18,.34,t);if(pk>0&&pk<.05)tone(1800,900,.06,'square',.08);for(const o of m.userData.parts.pin){if(!a.rel){o.position.set(o.userData.p0.x+.09*pk,o.userData.p0.y-.06*pk,o.userData.p0.z);o.visible=pk<1}}
 if(!a.rel&&t>=.5)releaseNade();
 if(t>=.95){vm.remove(m);vm.add(curModel);swapT=.3;nadeAnim=null}}
function depthBehind(p){if(!dV.ok)return false;_a.copy(p).applyMatrix4(dV.inv);const z=-_a.z;if(z<.2)return false;_c.copy(_a).applyMatrix4(dV.proj);if(_c.x<-1||_c.x>1||_c.y<-1||_c.y>1)return false;const dz=depthSample((_c.x+1)/2,(1-_c.y)/2);return dz>0&&z>dz+.08}
function stepFlash(dt){for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.t-=dt;f.v.y-=13*dt;
  const step=f.v.clone().multiplyScalar(dt),L=step.length();
  if(L>1e-5){const dir=step.clone().divideScalar(L),pn=f.p.clone().add(step);let t=segAABB(f.p,dir,L),n=null;
   if(t<L){f.p.addScaledVector(dir,Math.max(0,t-.03));n=surfNormal(f.p,dir)}else if(AR==='xr'&&depthBehind(pn)){n=depthNormal(pn,dir.clone().negate())}else f.p.copy(pn);
   if(n){f.v.addScaledVector(n,-2*f.v.dot(n)).multiplyScalar(.45);tone(320,200,.04,'square',.05)}}
  if(f.p.y<.1){f.p.y=.1;f.v.y*=-.4;f.v.x*=.6;f.v.z*=.6}
  f.m.position.copy(f.p);f.m.rotation.x+=9*dt;f.m.rotation.z+=5*dt;
  if(f.t<=0){scene.remove(f.m);flashes.splice(i,1);explode(f.p.clone(),f.kind,true)}}}
function fireball(p,size,col){let b=fireballs.find(x=>!x.s.visible);if(!b){const s2=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));scene.add(s2);b={s:s2,t:0,max:size};fireballs.push(b)}
 b.s.position.copy(p);b.s.material.color.setHex(col||0xffa040);b.t=.55;b.max=size;b.s.visible=true}
function stepFireballs(dt){for(const b of fireballs){if(!b.s.visible)continue;b.t-=dt;const k=1-b.t/.55;b.s.scale.setScalar(b.max*(.3+k*.9));b.s.material.opacity=Math.max(0,b.t/.55);if(b.t<=0)b.s.visible=false}}
// blast effects are decided by each phone for itself, so walls (map, depth) protect the right person
function blastMe(p,kind,att){if(P.dead)return;const R=kind=='frag'?6:13,eye=cam.position.clone(),dd=p.clone().sub(eye),dist=dd.length();if(dist>R)return;
 if(dist>.3){dd.divideScalar(dist);if(segAABB(eye,dd,dist)<dist-.1)return;if(AR==='xr'&&dV.ok&&depthRayT(eye,dd,dist)<dist-.25)return}
 if(kind=='frag'){let dmg=Math.round(110*(1-dist/R));if(!att)dmg=Math.round(dmg*.6);if(dmg<1)return;const killed=damage(P,dmg,att||P,false);vib([60,40,120]);if(att)mpSend({t:'blastAck',dmg,kill:killed?1:0});if(!att)dmgNum(dmg,false)}
 else{const face=camDir().dot(dd)>0?1:.35;flashFx=Math.max(flashFx,face*(1-.4*dist/R));vib(80)}}
function explode(p,kind,mine,att){
 if(kind=='frag'){tone(70,30,.9,'sawtooth',.5);noise(.9,.7,900);noise(.3,.5,5000);burst(p,0xffa030,60,9);burst(p,0x666666,30,4);fireball(p,3.4,0xff8a30)}
 else{tone(120,40,.5,'sawtooth',.35);noise(.5,.4,6000);burst(p,0xffffff,50,8);fireball(p,2.6,0xffffff)}
 for(const b of bots)if(!b.dead&&b.pos.distanceTo(p)<11&&los(p,V3(b.pos.x,1.4,b.pos.z)))b.stun=3.5;
 if(mine&&MPS.on)mpSend({t:'blast',k:kind,p:toS3(p)});
 blastMe(p,kind,att)}
// ================= bots AI
function botFire(b,t){const ey=V3(b.pos.x,1.5,b.pos.z),te=ent2eye(t),d=te.clone().sub(ey),L=d.length();d.divideScalar(L);
 const hitP=clamp((AR?.6:1)*b.acc*(1-L/60)*(t.isP&&P.vel.length()>1?.8:1)*(t.isP&&ads?.85:1)+.12,.1,.75),hit=Math.random()<hitP,ep=hit?te.clone():te.clone().add(V3(rnd(-1.2,1.2),rnd(-.8,.5),rnd(-1.2,1.2)));
 const muz=ey.clone().addScaledVector(d,.5);tracer(muz,ep,b.col,.8);
 if(t.isP){const dp=cam.position.distanceTo(ey);tone(900+Math.random()*200,200,.1,'sawtooth',clamp(.12-dp/300,.02,.1))}
 if(hit&&segAABB(ey,d,L)>=L-.1&&!(AR==='xr'&&t.isP&&b.vis===false))damage(t,t.isP?(AR?6:9):10,b)}

// ================= grid map, pathfinding, cover AI
const G={n:0,c:.25,ox:0,oz:0,s:null,solid:null,blk:null,h:null,ready:false,seenN:0,dirty:false,r:2};
const DX=[1,-1,0,0,1,1,-1,-1],DZ=[0,0,1,-1,1,-1,1,-1];
function gridInit(n,c,ox,oz,r){Object.assign(G,{n,c,ox,oz,r,s:new Float32Array(n*n),solid:new Uint8Array(n*n),blk:new Uint8Array(n*n),h:new Float32Array(n*n),g:new Float32Array(n*n),prev:new Int32Array(n*n),cl:new Uint8Array(n*n),ready:true,seenN:0,dirty:true})}
const gidx=(x,z)=>{const i=Math.floor((x-G.ox)/G.c),j=Math.floor((z-G.oz)/G.c);return(i<0||j<0||i>=G.n||j>=G.n)?-1:j*G.n+i};
const gcx=i=>G.ox+(i%G.n+.5)*G.c,gcz=i=>G.oz+(Math.floor(i/G.n)+.5)*G.c;
function gridBlk(){const {n,solid,blk,r}=G;blk.fill(0);for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(solid[j*n+i])for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<n&&b<n)blk[b*n+a]=1}G.dirty=false}
function gridFromAABB(){gridInit(180,.25,-22.5,-22.5,2);for(let j=0;j<G.n;j++)for(let i=0;i<G.n;i++){const x=G.ox+(i+.5)*G.c,z=G.oz+(j+.5)*G.c;let sol=Math.abs(x)>WALL-.1||Math.abs(z)>WALL-.1;if(!sol)for(const b of AABB)if(b.h>=.9&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1){sol=true;break}G.solid[j*G.n+i]=sol?1:0}gridBlk()}
function findPath(sx,sz,tx,tz,maxIt=6000){const st=gidx(sx,sz),t=gidx(tx,tz);if(st<0||t<0||G.blk[t])return null;const {n,g,prev,cl,blk}=G,s0x=st%n,s0z=(st/n)|0,rr=G.r+2;g.fill(1e9);cl.fill(0);
 const heap=[],push=(i,f)=>{heap.push([f,i]);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}},
 pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m==k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return top},
 tx0=t%n,tz0=(t/n)|0,h=i=>Math.hypot((i%n)-tx0,((i/n)|0)-tz0);
 g[st]=0;prev[st]=-1;push(st,h(st));let it=0;
 while(heap.length&&it++<maxIt){const u=pop()[1];if(cl[u])continue;cl[u]=1;if(u==t)break;const ux=u%n,uz=(u/n)|0;
  for(let d=0;d<8;d++){const dx=DX[d],dz=DZ[d],vx=ux+dx,vz=uz+dz;if(vx<0||vz<0||vx>=n||vz>=n)continue;const v=vz*n+vx;if(cl[v])continue;
   if(blk[v]&&!(Math.abs(vx-s0x)<=rr&&Math.abs(vz-s0z)<=rr))continue;if(dx&&dz&&(blk[uz*n+vx]||blk[vz*n+ux])&&!(Math.abs(vx-s0x)<=rr&&Math.abs(vz-s0z)<=rr))continue;
   const ng=g[u]+(dx&&dz?1.414:1);if(ng<g[v]){g[v]=ng;prev[v]=u;push(v,ng+h(v))}}}
 if(!cl[t])return null;const out=[];for(let u=t;u!=-1&&u!=st;u=prev[u])out.push([gcx(u),gcz(u)]);out.reverse();return out}
function findCover(b,tg){const eye=ent2eye(tg),px=tg.pos.x,pz=tg.pos.z;let best=null,bs=1e9;
 for(let k=0;k<70;k++){const a=rnd(0,6.283),r=rnd(1.5,AR?5:9),x=b.pos.x+Math.cos(a)*r,z=b.pos.z+Math.sin(a)*r,i=gidx(x,z);if(i<0||G.blk[i])continue;
  const dp=Math.hypot(x-px,z-pz);if(dp<(AR?2:3)||dp>(AR?8:14))continue;if(los(V3(x,1.2,z),eye))continue;
  let near=false;for(let q=0;q<8&&!near;q++){const j=gidx(x+Math.cos(q*.785)*(G.c*(G.r+2)),z+Math.sin(q*.785)*(G.c*(G.r+2)));if(j<0||G.solid[j])near=true}if(!near)continue;
  let rs=false;for(const o of bots)if(o!==b&&o.cover&&!o.dead&&Math.hypot(o.cover.x-x,o.cover.z-z)<1.3){rs=true;break}if(rs)continue;
  let pk=null;for(let q=0;q<8&&!pk;q++){const a2=q*.785+rnd(0,.3);for(const rr of [.55,.85,1.2]){const ax=x+Math.cos(a2)*rr,az=z+Math.sin(a2)*rr,j=gidx(ax,az);if(j>=0&&!G.blk[j]&&los(V3(ax,1.2,az),eye)){pk={x:ax,z:az};break}}}
  if(!pk)continue;
  let sc=Math.hypot(x-b.pos.x,z-b.pos.z)+Math.abs(dp-(AR?4:6))*.6;if(b.flank&&b.cover&&Math.hypot(x-b.cover.x,z-b.cover.z)<2)sc+=8;
  if(sc<bs){bs=sc;best={x,z,pk}}}
 return best}
const AGG=[.2,.45,.3,.65,.35];
function aiStep(b,t,dt,vis,d,to){const mv=V3(),res={mv,speed:0,face:to,shoot:true},sp=AR?1.9:3.9,hit=b.hitF>0;
 b.st=b.st||'hunt';b.stT=(b.stT||0)-dt;b.pa=b.pa||[];
 const follow=()=>{if(!b.path||b.pi>=b.path.length)return false;const w=b.path[b.pi],dx=w[0]-b.pos.x,dz=w[1]-b.pos.z,L=Math.hypot(dx,dz);if(L<G.c*1.5){b.pi++;return b.pi<b.path.length}mv.set(dx/L,0,dz/L);res.speed=sp;res.face=mv.clone();return true};
 const go=(x,z)=>{b.path=findPath(b.pos.x,b.pos.z,x,z);b.pi=0;return !!b.path};
 b.exp=vis?(b.exp||0)+dt:0;
 switch(b.st){
  case 'hunt':{b.repT=(b.repT||0)-dt;if((vis&&d<(AR?8:18))||d<(AR?5:10)){b.st='seek';break}
   if(!b.path||b.repT<=0||b.pi>=b.path.length){b.repT=1.0;go(t.pos.x,t.pos.z)}if(!follow()&&d>(AR?5:10)){mv.copy(to);res.speed=sp*.8}break}
  case 'seek':{const c=findCover(b,t);b.flank=false;if(c&&Math.random()>AGG[b.i%5]*.4&&go(c.x,c.z)){b.cover=c;b.st='cover'}else{b.cover=null;b.st='open';b.stT=c?rnd(2,3):rnd(.6,1.2)}break}
  case 'cover':{if(!follow()){b.st='hold';b.stT=rnd(1.3,3)*(b.hp<40?1.8:1);b.peeks=0}break}
  case 'hold':{res.shoot=false;if(b.exp>.6){b.st='seek';b.cover=null;break}
   if(b.stT<=0){if(b.cover&&b.cover.pk&&b.peeks<(b.hp<40?1:3)&&go(b.cover.pk.x,b.cover.pk.z)){b.st='peek';b.stT=rnd(1.1,1.7)}else{b.flank=true;b.st='seek'}}break}
  case 'peek':{follow();res.face=to;if(b.stT<=0||(hit&&b.stT<1.2)){b.peeks++;b.st='retreat';b.stT=4;go(b.cover.x,b.cover.z)}break}
  case 'retreat':{if(!follow()||b.stT<=0){b.st='hold';b.stT=rnd(1,2.6)}break}
  case 'open':{const perp=V3(to.z,0,-to.x).multiplyScalar(b.strafe);if(d>(AR?6:12))mv.copy(to).addScaledVector(perp,.4);else if(d<(AR?3:5))mv.copy(to).multiplyScalar(-.8).addScaledVector(perp,.8);else mv.copy(perp);res.speed=sp*.85;
   const j=gidx(b.pos.x+mv.x*.5,b.pos.z+mv.z*.5);if(j<0||G.blk[j]){mv.set(0,0,0);res.speed=0;b.strafe*=-1}
   if(b.stT<=0)b.st='seek';break}}
 if(hit&&b.st=='hold'){b.st='seek'}
 return res}
function patrolAI(b,dt){const mv=V3();let speed=0;b.repT=(b.repT||0)-dt;
 if((!b.path||b.pi>=b.path.length)&&b.repT<=0){pickWp(b);b.path=findPath(b.pos.x,b.pos.z,b.wp.x,b.wp.z)||[];b.pi=0;b.repT=b.path.length?0:.3}
 if(b.path.length&&b.pi<b.path.length){const w=b.path[b.pi],dx=w[0]-b.pos.x,dz=w[1]-b.pos.z,L=Math.hypot(dx,dz);if(L<G.c*1.5)b.pi++;else{mv.set(dx/L,0,dz/L);speed=AR?1.6:3.2}}
 return {mv,speed,face:speed?mv.clone():null}}
function stepBot(b,dt){
 b.hitF=Math.max(0,b.hitF-dt);b.inv=Math.max(0,b.inv-dt);b.stun=Math.max(0,b.stun-dt);
 const em=b.hitF>0?.9:b.stun>0?.4+.4*Math.sin(performance.now()/60):(b.inv>0&&Math.sin(performance.now()/70)>0)?.5:0;
 for(const m of b.mats)if(m.emissive)m.emissive.setScalar(em);
 b.mx.update(dt);
 if(b.dead){b.rt-=dt;if(b.rt<=0)respawn(b);return}
 b.thinkT=(b.thinkT||0)-dt;
 if(b.thinkT<=0){b.thinkT=.35;let best=null,bd=26;for(const e of (AR?[P]:[P,...bots])){if(e===b||e.dead||e.inv>0)continue;const d=e.pos.distanceTo(b.pos);if(d<bd&&los(V3(b.pos.x,1.5,b.pos.z),ent2eye(e))){bd=d;best=e}}
  if(best)b.tgt=best;else if(b.tgt&&(b.tgt.dead||!los(V3(b.pos.x,1.5,b.pos.z),ent2eye(b.tgt))))b.seen=0,b.tgt=b.tgt.dead?null:b.tgt}
 if(!b.tgt&&AR&&P.pos.distanceTo(b.pos)<10)b.tgt=P;
 const t=b.tgt&&!b.tgt.dead?b.tgt:null;let mv=V3(0,0,0),speed=0,face=null,vis=false;
 b.strafeT-=dt;if(b.strafeT<=0){b.strafeT=rnd(1,2.4);b.strafe=Math.random()<.5?-1:1}
 if(t){const to=V3(t.pos.x-b.pos.x,0,t.pos.z-b.pos.z),d=to.length();to.divideScalar(d||1);vis=los(V3(b.pos.x,1.5,b.pos.z),ent2eye(t));if(AR==='xr'&&t.isP)vis=vis&&b.vis!==false;face=to;
  if(G.ready){const r=aiStep(b,t,dt,vis,d,to);mv.copy(r.mv);speed=b.stun>0?0:r.speed;face=r.face||to;b.canShoot=r.shoot}
  else{b.canShoot=true;const perp=V3(to.z,0,-to.x).multiplyScalar(b.strafe);
  if(d>(AR?7:12))mv.copy(to).addScaledVector(perp,.4);else if(d<(AR?3:5))mv.copy(to).multiplyScalar(-.8).addScaledVector(perp,.8);else mv.copy(perp);
  if(!vis){if(AR)mv.copy(perp).multiplyScalar(.6);else mv.copy(to)}speed=b.stun>0?0:(AR?1.9:3.7)}}
 else if(G.ready){b.st='hunt';const r=patrolAI(b,dt);mv.copy(r.mv);speed=b.stun>0?0:r.speed;face=r.face;b.canShoot=true}
 else{const to=V3(b.wp.x-b.pos.x,0,b.wp.z-b.pos.z),d=to.length();if(d<1.5)pickWp(b);else{to.divideScalar(d);mv.copy(to);face=to;speed=b.stun>0?0:(AR?1.6:3.2)}}
 if(mv.lengthSq()>0)mv.normalize();
 const before=b.pos.clone();b.pos.addScaledVector(mv,speed*dt);pushOut(b.pos,.45);if(AR){const dx=b.pos.x-P.pos.x,dz=b.pos.z-P.pos.z,dd=Math.hypot(dx,dz);if(dd<2.2){b.pos.x=P.pos.x+dx/(dd||1)*2.2;b.pos.z=P.pos.z+dz/(dd||1)*2.2}}
 if(G.ready&&AR==='xr'){const gi=gidx(b.pos.x,b.pos.z);if(gi>=0&&G.solid[gi])b.pos.copy(before)}
 if(speed>0&&b.pos.distanceTo(before)<speed*dt*.3){b.stuck+=dt;if(b.stuck>.6){pickWp(b);b.strafe*=-1;b.stuck=0}}else b.stuck=Math.max(0,b.stuck-dt);
 if(face){let ty=Math.atan2(face.x,face.z),dy=ty-b.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));b.yaw+=clamp(dy,-6*dt,6*dt);b.faceErr=Math.abs(dy)}
 b.root.position.set(b.pos.x,0,b.pos.z);b.root.rotation.y=b.yaw;
 const moving=speed>0&&mv.lengthSq()>0;play(b,b.stun>0?'idle':moving?'running':'idle');
 if(t&&vis&&b.stun<=0){b.seen+=dt;b.fireT-=dt;if(b.canShoot!==false&&b.seen>.5&&b.fireT<=0&&(b.faceErr||0)<.35){botFire(b,t);b.fireT=AR?rnd(.7,1.3):rnd(.45,.9)}}else if(!vis)b.seen=0}
// ================= player
let jx=0,jy=0,lookDX=0,lookDY=0,slow=1,fov=72,joyId=null,lookId=null,fireId=null,joyO=[0,0],lastP=[0,0];const keys={};
function stepPlayer(dt){
 if(P.dead){P.rt-=dt;if(P.rt<=0)respawn(P)}
 else{P.inv=Math.max(0,P.inv-dt);P.lastHit+=dt;if(P.lastHit>4&&P.hp<100)P.hp=Math.min(100,P.hp+25*dt);
  let ix=jx+(keys.KeyD?1:0)-(keys.KeyA?1:0),iz=-jy+(keys.KeyW?1:0)-(keys.KeyS?1:0);const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l}
  const sp=5.6*(ads?.55:1),s=Math.sin(P.yaw),c=Math.cos(P.yaw),tv=V3((-s*iz+c*ix)*sp,0,(-c*iz-s*ix)*sp);
  if(AR==='xr'){const nx=cam.position.x,nz=cam.position.z;P.vel.set((nx-P.pos.x)/dt,0,(nz-P.pos.z)/dt);P.pos.x=nx;P.pos.z=nz}else{P.vel.lerp(tv,Math.min(1,dt*12));P.pos.addScaledVector(P.vel,dt);pushOut(P.pos,.4);P.bob+=P.vel.length()*dt*1.8}
  if(firing&&curW().auto)fire();if(save.auto&&!curW().scope&&autoTarget())fire();
  coolT=Math.max(0,coolT-dt);heat=Math.max(0,heat-dt*.5);
  if(relT>0&&(relT-=dt)<=0){relT=0;ammo[wi]=curW().mag;tone(700,900,.08,'square',.1);updHud()}}
 if(P.dead){coolT=0}}
function autoTarget(){if(P.dead||curW().scope&&!ads||relT>0)return false;const h=castRay(cam.position,camDir(),60,P);return !!h.bot}
function frictionCheck(){slow=1;const o=cam.position,fw=camDir();for(const b of bots){if(b.dead)continue;const to=V3(b.pos.x,1.1,b.pos.z).sub(o),L=to.length();to.divideScalar(L);if(Math.acos(clamp(to.dot(fw),-1,1))<.08&&segAABB(o,to,L)>=L-.1){slow=.5;break}}}
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function animParts(w){const p=w.parts;if(!p)return;let rp=relT>0?1-relT/w.rel:0,lh=0,mg=0,mgv=true,ch=0;
 if(rp>0){lh=sm(0,.2,rp)-sm(.62,.82,rp);mg=sm(.2,.4,rp);if(rp>.4){mg=1-sm(.5,.62,rp)}if(rp>.38&&rp<.5)mgv=false;if(rp>=.5&&rp<=.62)mgv=true;ch=Math.sin(Math.PI*sm(.84,.97,rp))}
 const L=w.lhR,M=w.magR,mv=rp>.4&&rp<.62?1-sm(.5,.62,rp):(rp>0?mg:0);
 for(const o of p.lh)o.position.set(o.userData.p0.x+L[0]*lh,o.userData.p0.y+L[1]*lh,o.userData.p0.z+L[2]*lh);
 for(const o of p.mag){const f=rp>.4?(1-sm(.5,.62,rp)):mg;o.position.set(o.userData.p0.x+M[0]*f,o.userData.p0.y+M[1]*f,o.userData.p0.z+M[2]*f);o.visible=!(rp>.3&&rp<.46)}
 const cyc=(w.pump||w.bolt)&&coolT>0?Math.sin(Math.PI*clamp(1-coolT/w.rate,0,1)):0,cd=w.chD||.035;
 if(w.pump&&cyc>0)for(const o of p.lh)o.position.z+=cd*cyc;
 for(const o of p.charge)o.position.set(o.userData.p0.x,o.userData.p0.y,o.userData.p0.z+cd*Math.max(ch,cyc))}
function camUpdate(dt){
 const w=curW();if(AR!=='xr'){const tf=ads?(w.scope?18:72/(w.zoom||1.25)):72;fov+=(tf-fov)*Math.min(1,dt*12);cam.fov=fov;cam.updateProjectionMatrix()}
 if(!AR)cam.position.set(P.pos.x,1.6+Math.sin(P.bob*2)*.025*Math.min(1,P.vel.length()/5)+(P.dead?-1:0),P.pos.z),cam.rotation.set(P.pitch,P.yaw,P.dead?.5:0);
 else if(AR==='lite'){cam.position.set(P.pos.x,1.5,P.pos.z);cam.quaternion.slerp(gQ,1-Math.exp(-dt*30))}
 const sc=w.scope&&(AR==='xr'?adsK>.8:ads&&fov<30);$('scope').style.display=sc?'block':'none';$('scope').classList.toggle('xr',AR==='xr');$('xh').style.display=sc?'none':'block';$('xh').style.opacity=ads?.4:1;
 // viewmodel
 adsK+=((ads?1:0)-adsK)*Math.min(1,dt*14);const hip=V3(...w.pos),adsP=V3(-w.sight.x+cRay.x*.27,-w.sight.y+cRay.y*.27,-.27-w.sight.z);vm.position.copy(hip).lerp(adsP,adsK);curModel.rotation.y=w.ry*(1-adsK);
 vm.position.x+=Math.sin(P.bob)*.006;vm.position.y+=Math.abs(Math.cos(P.bob))*.006;vm.position.z+=kick*.045;
 vm.rotation.set(kick*.07,.03-lookDX*.0006,0);
 if(relT>0){const p=1-relT/w.rel;vm.position.y-=Math.sin(p*Math.PI)*.05;vm.rotation.z=Math.sin(p*Math.PI)*.18;vm.rotation.x-=Math.sin(p*Math.PI)*.12}
 animParts(w);if(nadeAnim)animNade(dt)
 if(swapT>0){swapT-=dt;vm.position.y-=Math.max(0,swapT/.25)*.4}
 kick=Math.max(0,kick-dt*9);muzzle=Math.max(0,muzzle-dt);mflash.visible=muzzle>0;if(mflash.visible){mflash.scale.setScalar(rnd(.16,.26));mflash.material.color.setHex(w.col);mflash.material.rotation=rnd(0,6)}
 lookDX*=.85;lookDY*=.85;vm.visible=!(w.scope&&(AR==='xr'?adsK>.8:ads&&fov<30))&&!P.dead}
// ================= HUD
function updHud(){const w=curW();$('hpBar').style.height=Math.max(0,P.hp)+'%';$('hpNum').textContent=Math.max(0,Math.round(P.hp));$('hpBar').style.background=P.hp>35?'':'linear-gradient(#ff7a8a,#ff2e4a)';
 $('ammoNum').textContent=relT>0?'--':ammo[wi];$('ammoBar').style.height=(relT>0?0:ammo[wi]/w.mag*100)+'%';$('wname').textContent=w.n;$('fcount').textContent=flashN;$('gcount').textContent=fragN}
const rc=$('radar').getContext('2d');let hitT=0;
function radar(){const c=rc,S=192,r=90;c.clearRect(0,0,S,S);c.save();c.translate(S/2,S/2);c.fillStyle='rgba(5,12,40,.55)';c.beginPath();c.arc(0,0,r,0,7);c.fill();c.strokeStyle='#5d8cff88';c.lineWidth=3;c.stroke();
 c.fillStyle='#ffffff18';c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-Math.PI/2-.6,-Math.PI/2+.6);c.fill();
 const sc=r/(AR?10:26);for(const b of (MPS.on?[...bots,...Object.values(MPS.remotes)]:bots)){if(b.dead)continue;const dx=b.pos.x-P.pos.x,dz=b.pos.z-P.pos.z,s=Math.sin(P.yaw),co=Math.cos(P.yaw),rx=dx*co-dz*s,rz=dx*s+dz*co;let x=rx*sc,y=rz*sc;const L=Math.hypot(x,y);if(L>r-6){x*=(r-6)/L;y*=(r-6)/L}
  c.fillStyle='#'+b.col.toString(16).padStart(6,'0');c.beginPath();c.arc(x,y,8,0,7);c.fill()}
 if(hitT>0){c.rotate(hitDir+P.yaw+Math.PI);c.fillStyle=`rgba(255,40,60,${hitT})`;c.beginPath();c.moveTo(0,-r+4);c.lineTo(-14,-r+30);c.lineTo(14,-r+30);c.fill()}
 c.fillStyle='#00f0ff';c.beginPath();c.moveTo(0,-9);c.lineTo(7,7);c.lineTo(-7,7);c.fill();c.restore()}
// ================= input
const $b=(id,f)=>{const el=$(id);el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();initAudio();el.classList.add('on');if(id!='bFire')setTimeout(()=>el.classList.remove('on'),150);vib(8);f(e)});el.addEventListener('touchstart',e=>e.preventDefault(),{passive:false})};
$('ui').addEventListener('beforexrselect',e=>e.preventDefault());
const stopFire=()=>{firing=false;fireId=null;lookId=null;joyId=null;jx=jy=0;$('bFire').classList.remove('on')};
addEventListener('visibilitychange',stopFire);addEventListener('blur',stopFire);$('bFire').addEventListener('lostpointercapture',stopFire);
$b('bFire',e=>{fire();firing=!!curW().auto;fireId=e.pointerId;e.target.setPointerCapture?.(e.pointerId);e.target.classList.add('on');if(lookId==null){lookId=e.pointerId;lastP=[e.clientX,e.clientY]}});
$b('bRel',reload);$b('bFlash',()=>throwNade('flash'));$b('bFrag',()=>throwNade('frag'));$b('bSwap',()=>{if(P.dead)return;equip((wi+1)%WEAPONS.length)});
$b('bAim',()=>{if(relT>0)return;ads=!ads;$('bAim').classList.toggle('on',ads);tone(600,900,.05,'square',.06)});
$b('bPause',()=>setState('pause'));
addEventListener('pointerdown',e=>{if(state!='play'||e.target.closest('.b'))return;initAudio();
 if(AR==='xr'||(AR==='lite'&&e.clientX>=innerWidth*.42)){fire();firing=!!curW().auto;fireId=e.pointerId;return}
 if(e.pointerType=='mouse'){if(!document.pointerLockElement)cvs.requestPointerLock?.();else{fire();firing=!!curW().auto}return}
 if(e.clientX<innerWidth*.42&&joyId==null){joyId=e.pointerId;joyO=[e.clientX,e.clientY];const j=$('joy');j.style.display='block';j.style.left=joyO[0]+'px';j.style.top=joyO[1]+'px'}
 else if(lookId==null){lookId=e.pointerId;lastP=[e.clientX,e.clientY]}});
addEventListener('pointermove',e=>{
 if(e.pointerId==joyId){let dx=e.clientX-joyO[0],dy=e.clientY-joyO[1];const L=Math.hypot(dx,dy),m=55;if(L>m){dx*=m/L;dy*=m/L}jx=dx/m;jy=dy/m;$('joy').firstElementChild.style.transform=`translate(${dx}px,${dy}px)`}
 else if(e.pointerId==lookId&&state=='play'){look(e.clientX-lastP[0],e.clientY-lastP[1]);lastP=[e.clientX,e.clientY]}
 else if(e.pointerType=='mouse'&&document.pointerLockElement&&state=='play')look(e.movementX,e.movementY)});
function look(dx,dy){if(AR)return;const k=.0046*(save.sens/100)*(ads?(curW().scope?.3:.6):1)*slow;P.yaw-=dx*k;P.pitch=clamp(P.pitch-dy*k,-1.3,1.3);lookDX+=dx;lookDY+=dy}
const up=e=>{if(e.pointerId==joyId){joyId=null;jx=jy=0;$('joy').style.display='none';$('joy').firstElementChild.style.transform=''}
 if(e.pointerId==lookId)lookId=null;if(e.pointerId==fireId){fireId=null;firing=false;$('bFire').classList.remove('on')}if(e.pointerType=='mouse')firing=false};
addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code=='KeyR')reload();if(e.code=='KeyQ')equip((wi+1)%WEAPONS.length);if(e.code=='KeyF')throwNade('flash');if(e.code=='KeyG')throwNade('frag');if(e.code=='Space'&&!e.repeat){fire();firing=!!curW().auto}if(e.code=='ShiftLeft')$('bAim').dispatchEvent(new PointerEvent('pointerdown'));if(e.code=='Digit1'||e.code=='Digit2'||e.code=='Digit3'||e.code=='Digit4')equip(+e.code.slice(-1)-1)});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code=='Space')firing=false});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&state=='play'&&matchedMouse)setState('pause')});let matchedMouse=false;addEventListener('mousedown',()=>matchedMouse=true);
// ================= match flow
let state='menu',timeLeft=180,cd=0,last=performance.now(),menuT=0;
function show(id,on=true){$(id).classList.toggle('show',on)}
function setState(s){state=s;if(s=='menu'&&pendingReload)location.reload();$('hud').style.display=(s=='play'||s=='count'||s=='pause'||s=='scan'||s=='align')?'block':'none';show('menu',s=='menu');show('pause',s=='pause');show('end',s=='end');if(s=='pause'){firing=false;document.exitPointerLock?.()}}
$('resume').onclick=()=>{setState('play');last=performance.now()};$('quit').onclick=()=>{MPS.on=false;if(xrSession)xrSession.end();else setState('menu')};$('home').onclick=()=>setState('menu');$('again').onclick=()=>{if(MPS.connected)show('end',false),show('mp',true);else startMatch()};$('play').onclick=startMatch;
$('share').onclick=()=>{const t=`I scored ${P.tags} tags in Photon Wars AR. Beat me:`;navigator.share?navigator.share({text:t,url:location.href}).catch(()=>{}):navigator.clipboard?.writeText(t+' '+location.href)};
function startCount(){$('bAlign').style.display='none';state='count';cd=3.6;if(MPS.on&&AR){respawn(P)}}
function spawnAll(){for(const b of bots){if(AR&&b.i>=3)continue;respawn(b);b.inv=3}}
let scanT=0,cpuDepth=false;
function startMatch(){initAudio();if(!AR)try{document.documentElement.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{})}catch(_){}
if(AR){if(AR==='xr')R.xr.updateCamera(cam);P.pos.set(AR==='xr'?cam.position.x:0,0,AR==='xr'?cam.position.z:0);syncYaw()}for(const b of bots){b.tags=b.deaths=b.streak=0;b.dead=true;b.root.visible=false;b.rt=0}
 P.tags=P.deaths=P.streak=0;P.dead=false;P.vel.set(0,0,0);respawn(P);P.inv=3;
 if(!AR)gridFromAABB();else if(AR==='xr'&&cpuDepth)gridInit(128,.12,P.pos.x-7.68,P.pos.z-7.68,3);else G.ready=false;
 for(const b of bots){b.st='hunt';b.path=null;b.cover=null;if(AR&&b.i>=3)b.rt=1e9}
 if(MPS.on){for(const b of bots){b.rt=1e9;b.dead=true;b.root.visible=false}if(!AR){const sp=SPAWNS[(MPS.idx|0)%8];P.pos.set(sp[0],0,sp[1]);P.yaw=Math.atan2(sp[0],sp[1])}MPS.aligned=MPS.goSent=false;MPS.alSet={};MPS.alWait=0;for(const r of rem())r.dead=false}
 if(!MPS.on)spawnAll();
 setAmmoFull();equip(save.w);ads=false;firing=false;flashN=Math.max(flashN,2);fragN=2;timeLeft=180;cd=3.6;$('feed').innerHTML='';$('dmg').style.opacity=0;setState(MPS.on?'align':'count');updHud()}
function endMatch(){const all=[P,...(MPS.on?rem():bots.filter(b=>!AR||b.i<3))].sort((a,b)=>b.tags-a.tags||a.deaths-b.deaths),win=all[0]===P&&all[1].tags<P.tags;
 $('endT').textContent=win?'VICTORY':'MATCH OVER';$('endT').style.color=win?'#ffd84a':'#fff';
 $('board').innerHTML='<tr><th>#</th><th>PLAYER</th><th>TAGS</th><th>DOWNS</th></tr>'+all.map((e,i)=>`<tr class="${e===P?'me':''}"><td>${i+1}</td><td>${e.name}</td><td>${e.tags}</td><td>${e.deaths}</td></tr>`).join('');
 const gain=40+P.tags*20+(win?100:0),r0=rankOf(save.xp);save.xp+=gain;let loot='';if(Math.random()<.5&&flashN<5){flashN++;save.flash=flashN;loot='  |  LOOT: +1 FLASH BANG'}
 if(P.tags>save.best)save.best=P.tags;persist();$('xp').textContent=`+${gain} XP${rankOf(save.xp)>r0?'  |  RANK UP!':''}${loot}`;if(xrSession)xrSession.end();if(MPS.on){MPS.on=false;for(const r of rem())r.root.visible=false;MPS.sims&&mpSimStop()}$('bAlign').style.display='none';setState('end');tone(500,900,.3,'triangle',.15);menuInfo()}
const rankOf=xp=>Math.floor(Math.sqrt(xp/120))+1;
function menuInfo(){$('rank').textContent=`RANK ${rankOf(save.xp)}   |   BEST ${save.best} TAGS`}
// ================= main loop
function frame(now,xrf){frameNo++;const dt=Math.min(.05,(now-last)/1000);last=now;
 if(MPS.connected||MPS.on)netTick(dt);
 if(AR){if(AR==='xr'&&R.xr.isPresenting)R.xr.updateCamera(cam);updCenterRay();syncYaw();pollVis();if(AR==='xr'&&cpuDepth&&xrf&&state!='menu'&&state!='end')mapStep(xrf,dt);if(AR==='xr'&&xrf){let lost=false;try{const po=xrf.getViewerPose(R.xr.getReferenceSpace());lost=!po||po.emulatedPosition}catch(_){}$('tlost').style.display=lost?'block':'none'}else $('tlost').style.display='none'}
 if(state=='menu'||state=='end'){menuT+=dt*.15;cam.position.set(Math.cos(menuT)*26,9,Math.sin(menuT)*26);cam.lookAt(0,1.5,0);cam.fov=60;cam.updateProjectionMatrix();stepFx(dt);R.clear();R.render(scene,cam);return}
 if(state=='pause'){R.clear();R.render(scene,cam);return}
 if(state=='scan'){scanT+=dt;const pct=Math.min(100,Math.round(G.seenN/350*100));say('SCANNING ROOM '+pct+'%  -  LOOK AROUND SLOWLY','#00f0ff',.3);if((pct>=100&&scanT>4)||scanT>25){if(MPS.on)state='align';else{spawnAll();state='count';cd=3.6}}camUpdate(dt)}
 else if(state=='align'){if(!AR&&!MPS.aligned)alignNow();if(MPS.aligned&&MPS.role!=='host'){MPS.alT=(MPS.alT||0)-dt;if(MPS.alT<=0){MPS.alT=1;mpSend({t:'aligned'})}}
  const ids=Object.keys(MPS.remotes),done=ids.filter(id=>MPS.alSet[id]).length;say(MPS.aligned?(MPS.role==='host'?'WAITING FOR PLAYERS  '+done+'/'+ids.length+' READY':'WAITING FOR THE HOST AND OTHERS...'):'ALL PLAYERS: STAND AT THE SAME SPOT, FACE THE SAME WALL, TAP ALIGN','#00f0ff',.3);$('bAlign').style.display=MPS.aligned?'none':'flex';
  if(MPS.aligned&&MPS.role==='host'&&!MPS.goSent){MPS.alWait+=dt;if((ids.length>0&&done==ids.length)||(MPS.alWait>45&&done>0)){MPS.goSent=true;mpSend({t:'go'});startCount()}}
  camUpdate(dt)}
 else if(state=='count'){cd-=dt;const n=Math.ceil(cd-.6);say(n>0?String(n):'GO','#fff',.5);if(cd<=.6){state='play';say('GO!','#3cff9a',.8)}frictionCheck();camUpdate(dt);for(const b of bots){b.mx.update(dt);b.root.position.set(b.pos.x,0,b.pos.z)}}
 else if(state=='play'){timeLeft-=dt;if(timeLeft<=0){timeLeft=0;endMatch();return}
  frictionCheck();stepPlayer(dt);for(const b of bots)stepBot(b,dt);stepFlash(dt);camUpdate(dt);
  $('timer').textContent=Math.floor(timeLeft/60)+':'+String(Math.floor(timeLeft%60)).padStart(2,'0');hitT=Math.max(0,hitT-dt*.8);if(P.lastHit<.05)hitT=1;
  $('dmg').style.opacity=Math.max(0,(+$('dmg').style.opacity||0)-dt*1.2)*(P.hp<30?0:1)+(P.hp<30&&!P.dead?.35+.15*Math.sin(now/130):0);updHud();radar()}
 stepFx(dt);if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').style.opacity=0}
 flashFx=Math.max(0,flashFx-dt*.45);$('flashfx').style.opacity=flashFx;
 R.clear();R.render(scene,cam);if(AR!=='xr'&&vm.visible&&state!='menu'){R.clearDepth();vcam.position.set(0,0,0);R.render(vscene,vcam)}}



// ================= live depth: real-world distance for every shot (what Light Wars style games rely on)
const DNX=36,DNY=20,depthGrid=new Float32Array(DNX*DNY),dV={ok:false,proj:new THREE.Matrix4(),projInv:new THREE.Matrix4(),world:new THREE.Matrix4(),inv:new THREE.Matrix4()};
const occPos=new Float32Array(DNX*DNY*3),occIdx=new Uint16Array((DNX-1)*(DNY-1)*6),occGeoD=new THREE.BufferGeometry();
occGeoD.setAttribute('position',new THREE.BufferAttribute(occPos,3).setUsage(THREE.DynamicDrawUsage));occGeoD.setIndex(new THREE.BufferAttribute(occIdx,1).setUsage(THREE.DynamicDrawUsage));occGeoD.setDrawRange(0,0);
const occMesh=new THREE.Mesh(occGeoD,new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide}));occMesh.frustumCulled=false;occMesh.renderOrder=-10;occMesh.visible=false;scene.add(occMesh);
const _a=V3(0,0,0),_b=V3(0,0,0),_c=V3(0,0,0),_d=V3(0,0,0);
function dWorld(u,v,d,out){out.set(u*2-1,1-2*v,-1).applyMatrix4(dV.projInv);out.multiplyScalar(d/-out.z).applyMatrix4(dV.world);return out}
function depthUV(p){_a.copy(p).applyMatrix4(dV.inv).applyMatrix4(dV.proj);return [(_a.x+1)/2,(1-_a.y)/2]}
function depthSample(u,v){const i=clamp(Math.floor(u*DNX),0,DNX-1),j=clamp(Math.floor(v*DNY),0,DNY-1);return depthGrid[j*DNX+i]}
// distance along a world ray to the nearest real surface (returns max when unknown)
function depthRayT(o,d,max){if(!dV.ok)return max;_a.copy(o).applyMatrix4(dV.inv);_b.copy(o).add(d).applyMatrix4(dV.inv);const vz=_b.z-_a.z;if(vz>-1e-4)return max;
 _c.copy(_b).applyMatrix4(dV.proj);if(_c.x<-1||_c.x>1||_c.y<-1||_c.y>1)return max;const dz=depthSample((_c.x+1)/2,(1-_c.y)/2);if(!(dz>0))return max;return Math.min(max,dz/(-vz))}
// surface normal from neighbouring depth samples, facing the camera
function depthNormal(p,fallback){if(!dV.ok)return fallback;const [u,v]=depthUV(p);if(u<.03||u>.97||v<.03||v>.97)return fallback;const e=1/DNX,f=1/DNY,d0=depthSample(u+e,v),d1=depthSample(u-e,v),d2=depthSample(u,v+f),d3=depthSample(u,v-f);if(!(d0>0&&d1>0&&d2>0&&d3>0))return fallback;
 const P0=dWorld(u+e,v,d0,_a).clone(),P1=dWorld(u-e,v,d1,_b).clone(),P2=dWorld(u,v+f,d2,_c).clone(),P3=dWorld(u,v-f,d3,_d).clone();
 const n=P0.sub(P1).cross(P2.sub(P3)).normalize();if(!isFinite(n.x))return fallback;if(n.dot(fallback)<0)n.negate();return n}
// bullet marks
const decTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');let g=x.createRadialGradient(64,64,2,64,64,60);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.18,'rgba(10,8,6,.85)');g.addColorStop(.5,'rgba(25,20,16,.45)');g.addColorStop(1,'rgba(30,25,20,0)');x.fillStyle=g;x.beginPath();x.arc(64,64,60,0,7);x.fill();
 x.strokeStyle='rgba(15,12,10,.7)';x.lineWidth=2;for(let i=0;i<9;i++){const a=i*.7+Math.random(),r=18+Math.random()*30;x.beginPath();x.moveTo(64+Math.cos(a)*8,64+Math.sin(a)*8);x.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r);x.stroke()}
 g=x.createRadialGradient(64,64,0,64,64,9);g.addColorStop(0,'rgba(255,220,150,.9)');g.addColorStop(1,'rgba(255,160,60,0)');x.fillStyle=g;x.beginPath();x.arc(64,64,9,0,7);x.fill();return new THREE.CanvasTexture(c)})();
const decals=[],decGeo=new THREE.PlaneGeometry(.13,.13);
let decI=0;
function decal(p,n){let m=decals[decI%48];if(!m){m=new THREE.Mesh(decGeo,new THREE.MeshBasicMaterial({map:decTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));scene.add(m);decals[decI%48]=m}decI++;
 m.position.copy(p).addScaledVector(n,.003);m.lookAt(p.x+n.x,p.y+n.y,p.z+n.z);m.rotateZ(rnd(0,6.28));m.scale.setScalar(rnd(.8,1.3)*Math.min(2.2,Math.max(1,p.distanceTo(cam.position)/6)));m.userData.t=22;m.material.opacity=1;m.visible=true}
function stepDecals(dt){for(const m of decals){if(!m||!m.visible)continue;m.userData.t-=dt;if(m.userData.t<3)m.material.opacity=Math.max(0,m.userData.t/3);if(m.userData.t<=0)m.visible=false}}
function surfNormal(p,d){const fb=d.clone().negate();if(AR==='xr'&&dV.ok)return depthNormal(p,fb);if(p.y<.03)return V3(0,1,0);
 for(const b of AABB){if(p.x>b.x0-.03&&p.x<b.x1+.03&&p.z>b.z0-.03&&p.z<b.z1+.03&&p.y<b.h+.03){const dx=Math.min(Math.abs(p.x-b.x0),Math.abs(p.x-b.x1)),dz=Math.min(Math.abs(p.z-b.z0),Math.abs(p.z-b.z1)),dt=Math.abs(p.y-b.h);if(dt<dx&&dt<dz)return V3(0,1,0);if(dx<dz)return V3(Math.abs(p.x-b.x0)<Math.abs(p.x-b.x1)?-1:1,0,0);return V3(0,0,Math.abs(p.z-b.z0)<Math.abs(p.z-b.z1)?-1:1)}}
 return fb}
// ================= room map from depth (XR)
const MAXI=3500,occGeo=new THREE.BoxGeometry(1,1,1),occM=new THREE.InstancedMesh(occGeo,new THREE.MeshBasicMaterial({colorWrite:false}),MAXI),
 occV=new THREE.InstancedMesh(occGeo,new THREE.MeshBasicMaterial({color:0x00f0ff,transparent:true,opacity:.12,depthWrite:false,blending:THREE.AdditiveBlending}),MAXI);
for(const m of [occM,occV]){m.frustumCulled=false;m.count=0;m.visible=false;scene.add(m)}occM.renderOrder=-5;occV.renderOrder=-4;
const mInv=new THREE.Matrix4(),mM=new THREE.Matrix4(),mP=V3(0,0,0),mC=V3(0,0,0),dummy=new THREE.Object3D();let occT=0;
function ev(x,z,w,hy){const i=gidx(x,z);if(i<0)return;if(G.s[i]==0&&w!=0)G.seenN++;if(hy>G.h[i])G.h[i]=G.h[i]*.6+hy*.4;const v=clamp(G.s[i]+w,-4,8);G.s[i]=v;const so=(v>=2.5&&G.h[i]>=.5)?1:0;if(so!==G.solid[i]){G.solid[i]=so;G.dirty=true}}
function mapStep(frame,dt){let pose;try{pose=frame.getViewerPose(R.xr.getReferenceSpace())}catch(_){return}if(!pose||!pose.views.length)return;const view=pose.views[0];let di;try{di=frame.getDepthInformation(view)}catch(_){return}if(!di)return;
 dV.proj.fromArray(view.projectionMatrix);dV.projInv.copy(dV.proj).invert();dV.world.fromArray(view.transform.matrix);dV.inv.copy(dV.world).invert();
 for(let j=0;j<DNY;j++)for(let i=0;i<DNX;i++){const u=(i+.5)/DNX,v=(j+.5)/DNY;let d=0;try{d=di.getDepthInMeters(u,v)}catch(_){d=0}if(!(d>.2&&d<8))d=0;const k=j*DNX+i;depthGrid[k]=d;if(d>0){dWorld(u,v,d,_a);const ex=dV.world.elements,vx=ex[12]-_a.x,vy=ex[13]-_a.y,vz=ex[14]-_a.z,vl=Math.hypot(vx,vy,vz)||1;occPos[k*3]=_a.x+vx/vl*.12;occPos[k*3+1]=_a.y+vy/vl*.12;occPos[k*3+2]=_a.z+vz/vl*.12}}
 let ni=0;for(let j=0;j<DNY-1;j++)for(let i=0;i<DNX-1;i++){const a=j*DNX+i,b=a+1,c=a+DNX,e=c+1,da=depthGrid[a],db=depthGrid[b],dc=depthGrid[c],de=depthGrid[e];if(da>0&&db>0&&dc>0&&de>0&&(occPos[a*3+1]>.35||occPos[b*3+1]>.35||occPos[c*3+1]>.35||occPos[e*3+1]>.35)){const mx=Math.max(da,db,dc,de),mn=Math.min(da,db,dc,de);if(mx-mn<.12*mx+.1){occIdx[ni++]=a;occIdx[ni++]=b;occIdx[ni++]=c;occIdx[ni++]=b;occIdx[ni++]=e;occIdx[ni++]=c}}}
 occGeoD.index.needsUpdate=true;occGeoD.attributes.position.needsUpdate=true;occGeoD.setDrawRange(0,ni);dV.ok=true;
 mInv.fromArray(view.projectionMatrix).invert();mM.fromArray(view.transform.matrix);mC.set(view.transform.position.x,view.transform.position.y,view.transform.position.z);
 const NX=22,NY=14;for(let a=0;a<NX;a++)for(let b=0;b<NY;b++){const u=(a+Math.random())/NX,v=(b+Math.random())/NY;let d;try{d=di.getDepthInMeters(u,v)}catch(_){return}if(!(d>.35&&d<5.5))continue;
  mP.set(u*2-1,1-2*v,-1).applyMatrix4(mInv);mP.multiplyScalar(d/-mP.z).applyMatrix4(mM);const hy=mP.y;
  if(hy<.18){ev(mP.x,mP.z,-.6,0);continue}if(hy>1.9)continue;ev(mP.x,mP.z,1,hy);
  const dx=mP.x-mC.x,dz=mP.z-mC.z,L=Math.hypot(dx,dz);for(let t=.3;t<L-.2;t+=G.c){ev(mC.x+dx/L*t,mC.z+dz/L*t,-.25,0)}}
 occT-=dt;if(G.dirty&&occT<=0){occT=.5;gridBlk();rebuildOcc()}}
function rebuildOcc(){let k=0;for(let i=0;i<G.n*G.n&&k<MAXI;i++)if(G.solid[i]){const hh=Math.min(2.1,G.h[i]+.05);dummy.position.set(gcx(i),hh/2,gcz(i));dummy.scale.set(G.c,hh,G.c);dummy.updateMatrix();occM.setMatrixAt(k,dummy.matrix);occV.setMatrixAt(k,dummy.matrix);k++}occM.count=occV.count=k;occM.instanceMatrix.needsUpdate=occV.instanceMatrix.needsUpdate=true}

// ================= multiplayer (peer to peer, no backend)
const toS3=v=>{const a=toS(v.x,v.z);return [a[0],v.y,a[1]]};
const toSd=v=>{const c=Math.cos(MPS.origin.yaw),sn=Math.sin(MPS.origin.yaw);return [v.x*c-v.z*sn,v.y,v.x*sn+v.z*c]};
const fromSd=a=>{const c=Math.cos(MPS.origin.yaw),sn=Math.sin(MPS.origin.yaw);return V3(a[0]*c+a[2]*sn,a[1],-a[0]*sn+a[2]*c)};
const PALETTE=[0x00f0ff,0xff2e88,0x3cff9a,0xffd84a,0xb58cff,0xff9a2e,0x4aa8ff,0xff5a5a];
const rem=()=>Object.values(MPS.remotes);
function allEnts(){return [P,...bots,...Object.values(MPS.remotes)]}
function mpStatus(t){$('mpst').textContent=t}
function sendTo(id,m){const c=MPS.conns[id];if(c&&c.open!==false)try{c.send(m)}catch(_){}}
// host sends to everyone (or one player). A guest sends only to the host, which relays.
function mpSend(m,to){m.f=MPS.id;if(to)m.to=to;if(MPS.role==='host'){if(to)sendTo(to,m);else for(const id in MPS.conns)sendTo(id,m)}else sendTo('h',m)}
function hostIn(m,from){m.f=from;MPS.lastSeen[from]=performance.now();if(m.to){if(m.to===MPS.id)netMsg(m);else sendTo(m.to,m);return}for(const id in MPS.conns)if(id!==from)sendTo(id,m);netMsg(m)}
function mkRemote(id,name,col){
 const root=new THREE.Group(),ov=new THREE.Group(),add=(m,o,g)=>{m.position.y=o;(g||root).add(m);return m};
 const glass=op=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false});
 const body=add(new THREE.Mesh(new THREE.CapsuleGeometry(.27,.95,10,24),glass(.55)),.8),head=add(new THREE.Mesh(new THREE.SphereGeometry(.17,20,16),glass(.8)),1.55);
 const hull=new THREE.Mesh(body.geometry,new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide,transparent:true,opacity:.9}));hull.scale.set(1.12,1.03,1.12);body.add(hull);
 add(new THREE.Mesh(new THREE.BoxGeometry(.5,.36,.3),new THREE.MeshBasicMaterial({color:col})),1.15);
 // overlay pieces are drawn without depth test so depth noise cannot chop them; they are hidden when the friend is not in view
 const on=m=>{m.depthTest=false;return m};
 const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.62,40),on(new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.9,side:2})));ring.rotation.x=-Math.PI/2;ring.renderOrder=20;add(ring,.03,ov);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,2.4,8),on(new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.85})));beam.position.y=3.0;beam.renderOrder=20;ov.add(beam);
 const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.12),on(new THREE.MeshBasicMaterial({color:0xffffff})));gem.position.y=2.35;gem.renderOrder=21;ov.add(gem);
 const tc=document.createElement('canvas');tc.width=256;tc.height=64;const tx=tc.getContext('2d');tx.font='800 40px Segoe UI,sans-serif';tx.textAlign='center';tx.fillStyle='#'+col.toString(16).padStart(6,'0');tx.shadowColor='#000';tx.shadowBlur=8;tx.fillText(name,128,46);
 const tag=new THREE.Sprite(on(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(tc),transparent:true})));tag.renderOrder=22;add(tag,2.0,ov);
 const bc=document.createElement('canvas');bc.width=128;bc.height=16;const bar=new THREE.Sprite(on(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(bc),transparent:true})));bar.renderOrder=22;add(bar,1.78,ov);
 root.add(ov);root.visible=false;scene.add(root);
 return {id,isP:false,isRemote:true,name,col,root,ov,tag,bar,body,head,bc,lastHp:-1,pos:V3(),tp:V3(),yaw:0,ty:0,eye:1.6,hp:100,dead:false,tags:0,deaths:0,inv:0,streak:0,init:false,vis:true}}
function updRemote(r,dt){const k=1-Math.exp(-dt*12);r.pos.lerp(r.tp,k);let dy=r.ty-r.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));r.yaw+=dy*k;
 r.root.visible=!r.dead&&(state=='play'||state=='count');r.root.position.set(r.pos.x,0,r.pos.z);
 {const ch=V3(r.pos.x,r.eye*.6,r.pos.z),dd=ch.clone().sub(cam.position),L=dd.length();let vis=true;if(L>.4){dd.divideScalar(L);if(segAABB(cam.position,dd,L)<L-.15)vis=false;if(vis&&AR==='xr'&&dV.ok&&depthRayT(cam.position,dd,L)<L-.35)vis=false}r.vis=vis;r.ov.visible=vis;const dist=clamp(L,1.3,14);r.tag.scale.set(.46*dist,.115*dist,1);r.bar.scale.set(.26*dist,.034*dist,1)}
 const sc=r.eye/1.6;r.body.scale.y=sc;r.body.position.y=.8*sc;r.head.position.y=(r.eye-.05);
 if(Math.round(r.hp)!==r.lastHp){r.lastHp=Math.round(r.hp);const c=r.bc.getContext('2d');c.clearRect(0,0,128,16);c.fillStyle='#0008';c.fillRect(0,0,128,16);c.fillStyle=r.hp>35?'#3cff9a':'#ff3b5c';c.fillRect(2,2,124*Math.max(0,r.hp)/100,12);r.bar.material.map.needsUpdate=true}}

function ensureRemote(id,name,col){let r=MPS.remotes[id];if(r){r.name=name;return r}r=MPS.remotes[id]=mkRemote(id,name,col);return r}
function removeRemote(id){const r=MPS.remotes[id];if(!r)return;scene.remove(r.root);delete MPS.remotes[id];delete MPS.alSet[id];mpUi()}
function uniqueName(n){n=(n||'PLAYER').toUpperCase().slice(0,10);let k=n,i=2;const used=[MPS.name,...rem().map(r=>r.name)];while(used.includes(k))k=n.slice(0,8)+i++;return k}
function hitRemote(r,dm,head,o){const id=++MPS.hitId;MPS.pend[id]={head,r,t:performance.now()};mpSend({t:'hit',id,dmg:Math.round(dm),head:head?1:0,o:toS3(o)},r.id)}
function hitMark(head){const hm=$('hm');hm.style.opacity=1;hm.style.borderColor=head?'#ffd84a':'#fff';setTimeout(()=>hm.style.opacity=0,120);tone(head?2600:1800,head?2000:1500,.05,'square',.07)}

function onHit(m){const r=MPS.remotes[m.f];if(!r)return;const [lx,lz]=fromS(m.o[0],m.o[2]),o=V3(lx,m.o[1],lz);let ok=!(P.dead||P.inv>0||state!='play'||m.dmg>150||m.dmg<1);
 if(ok){const chest=V3(P.pos.x,(AR?cam.position.y:1.6)-.35,P.pos.z),d=chest.clone().sub(o),L=d.length();if(L>.5){d.divideScalar(L);if(segAABB(o,d,L)<L-.15)ok=false}}
 if(ok&&AR==='xr'&&dV.ok){const dd=o.clone().sub(cam.position),L2=dd.length();if(L2>.5){dd.divideScalar(L2);if(depthRayT(cam.position,dd,L2)<L2-.35)ok=false}}
 let kill=false;if(ok){r.pos.x=lx;r.pos.z=lz;kill=damage(P,m.dmg,r,!!m.head)}
 mpSend({t:'ack',id:m.id,ok:ok?1:0,dmg:m.dmg,hp:Math.max(0,P.hp),kill:kill?1:0},m.f)}
function onAck(m){const p=MPS.pend[m.id];if(!p)return;const r=p.r;delete MPS.pend[m.id];
 if(m.ok){r.hp=m.hp;hitMark(p.head);dmgNum(m.dmg,p.head);
  if(m.kill){P.tags++;P.streak++;r.dead=true;feed(P.name,r.name,true);say('TARGET DOWN · '+r.name,'#00f0ff',1.2);tone(300,40,.35,'sawtooth',.2);vib([20,30,20])}}
 else{say('BLOCKED','#9fc9ff',.4)}}
function alignNow(){if(AR)MPS.origin={x:P.pos.x,z:P.pos.z,yaw:P.yaw};else MPS.origin={x:0,z:0,yaw:0};MPS.aligned=true;mpSend({t:'aligned'});$('bAlign').style.display='none';tone(700,1100,.1,'square',.1)}
function hostHello(c,m){const n=rem().length;if(n>=7){try{c.send({t:'full'})}catch(_){}setTimeout(()=>c.close(),400);return}
 if(MPS.on&&state!='menu'&&state!='end'){try{c.send({t:'locked'})}catch(_){}setTimeout(()=>c.close(),400);return}
 const id='p'+(++MPS.seq),used=[PALETTE[0],...rem().map(r=>r.col)],col=PALETTE.find(x=>!used.includes(x))||PALETTE[1],name=uniqueName(m.name);c.__id=id;MPS.conns[id]=c;
 const players=[{id:'h',name:MPS.name,col:PALETTE[0]},...rem().map(r=>({id:r.id,name:r.name,col:r.col}))];ensureRemote(id,name,col);
 try{c.send({t:'welcome',f:'h',id,idx:MPS.seq,col,name,players,ver:window.__B})}catch(_){}
 if(m.ver&&window.__B&&m.ver!==window.__B)mpStatus(name+' runs a different version. Ask them to close the tab and open the link again.');
 for(const o in MPS.conns)if(o!==id)sendTo(o,{t:'join',f:'h',id,name,col});MPS.connected=true;mpUi();mpStatus('Players: '+(rem().length+1)+' / 8')}
function hostLeave(id){const r=MPS.remotes[id],nm=r&&r.name;delete MPS.conns[id];for(const k in MPS.mqMap)if(MPS.mqMap[k]===id)delete MPS.mqMap[k];removeRemote(id);for(const o in MPS.conns)sendTo(o,{t:'leave',f:'h',id});if(nm&&MPS.on&&state!='menu'&&state!='end')feed(nm,'LEFT',false);if(!rem().length&&MPS.on&&state!='menu'&&state!='end')endMatch()}
function netMsg(m){const r=MPS.remotes[m.f];switch(m.t){
 case 'welcome':if(MPS.id)break;clearTimeout(MPS.joinTimer);clearTimeout(MPS.helloT);MPS.id=m.id;if(m.ver&&window.__B&&m.ver!==window.__B)setTimeout(()=>mpStatus('The host runs a different version. Close this tab, open the link again, and ask the host to do the same.'),50);MPS.idx=m.idx;MPS.name=m.name;MPS.connected=true;for(const p of m.players)ensureRemote(p.id,p.name,p.col);mpUi();mpStatus('Joined. Waiting for the host. Everyone taps START AR.');break;
 case 'join':ensureRemote(m.id,m.name,m.col);mpUi();break;
 case 'leave':{const nm=MPS.remotes[m.id]&&MPS.remotes[m.id].name;removeRemote(m.id);if(nm&&MPS.on&&state!='menu'&&state!='end')feed(nm,'LEFT',false)}break;
 case 'full':mpStatus('Room is full (8 players).');break;
 case 'locked':mpStatus('That match already started. Ask the host for a new one.');break;
 case 'kill':if(m.by!==MPS.id&&MPS.on){const k=m.by&&MPS.remotes[m.by];feed(k?k.name:'SELF',m.name,false)}break;
 case 's':if(!r)break;{const [lx,lz]=fromS(m.p[0],m.p[2]);r.tp.set(lx,0,lz);r.eye=m.p[1];r.ty=m.r+MPS.origin.yaw;r.hp=m.hp;r.dead=!m.a;r.tags=m.k;r.deaths=m.d;if(!r.init){r.pos.copy(r.tp);r.yaw=r.ty;r.init=true}}break;
 case 'shot':if(!r||!MPS.on)break;{const [lx,lz]=fromS(m.o[0],m.o[2]),o=V3(lx,m.o[1],lz),d=fromSd(m.d).normalize(),L=Math.min(30,segAABB(o,d,30));tracer(o,o.clone().addScaledVector(d,L),r.col,.8);const dist=o.distanceTo(cam.position);tone(900,250,.08,'square',clamp(.1-dist/150,.01,.1))}break;
 case 'hit':onHit(m);break;case 'ack':onAck(m);break;
 case 'blast':if(r&&MPS.on){const [lx,lz]=fromS(m.p[0],m.p[2]);explode(V3(lx,m.p[1],lz),m.k,false,r)}break;
 case 'blastAck':if(m.dmg>0){const rr=r;hitMark(false);dmgNum(m.dmg,false);if(m.kill&&rr){P.tags++;P.streak++;rr.dead=true;feed(P.name,rr.name,true);say('TARGET DOWN · '+rr.name,'#00f0ff',1.2);tone(300,40,.35,'sawtooth',.2);vib([20,30,20])}}break;
 case 'aligned':if(MPS.role==='host'){MPS.alSet[m.f]=true;if(MPS.goSent)sendTo(m.f,{t:'go',f:'h'})}break;
 case 'go':if(state=='align')startCount();break}}
function netTick(dt){MPS.sendT-=dt;if(MPS.on&&MPS.sendT<=0&&(state=='play'||state=='count'||state=='align')){MPS.sendT=.066;const a=toS(P.pos.x,P.pos.z);mpSend({t:'s',p:[a[0],AR?cam.position.y:1.6,a[1]],r:P.yaw-MPS.origin.yaw,hp:P.hp,a:P.dead?0:1,k:P.tags,d:P.deaths})}
 if(MPS.on)for(const r of rem())updRemote(r,dt)}
function mpClose(){clearTimeout(MPS.joinTimer);clearTimeout(MPS.helloT);clearInterval(MPS.mqIv);try{MPS.mq&&MPS.mq.end(true)}catch(_){}MPS.mq=null;MPS.mqMap={};MPS.lastSeen={};for(const id in MPS.conns){try{MPS.conns[id].close&&MPS.conns[id].close()}catch(_){}}try{MPS.peer&&MPS.peer.destroy()}catch(_){}mpSimStop();for(const id in MPS.remotes)removeRemote(id);MPS.conns={};MPS.peer=null;MPS.connected=false;MPS.id='h';MPS.seq=0;MPS.alSet={}}
function mpName(){const n=($('mpName').value||'').trim().toUpperCase().slice(0,10)||'PLAYER';MPS.name=n;save.name=n;persist();return n}
const PEERCFG={iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:global.stun.twilio.com:3478'}]};
const BROKERS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
function loadMqtt(){return new Promise((res,rej)=>{if(window.mqtt)return res(window.mqtt);const sc=document.createElement('script');sc.src='lib/mqtt.min.js?v='+(window.__B||'0');sc.onload=()=>res(window.mqtt);sc.onerror=()=>rej(new Error('relay library'));document.head.appendChild(sc)})}
async function mqttConnect(){const lib=await loadMqtt();for(const url of BROKERS){try{return await new Promise((res,rej)=>{const cl=lib.connect(url,{clientId:'pw'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:7000,reconnectPeriod:0});const to=setTimeout(()=>{try{cl.end(true)}catch(_){}rej(new Error('timeout'))},8000);cl.on('connect',()=>{clearTimeout(to);res(cl)});cl.on('error',e=>{clearTimeout(to);try{cl.end(true)}catch(_){}rej(e)})})}catch(_){}}throw new Error('No relay reachable')}
function mqPub(topic,m){try{MPS.mq&&MPS.mq.publish(topic,JSON.stringify(m))}catch(_){}}
// host: also listens on the public relay so players behind strict networks can still join
async function hostMqtt(code){try{const cl=await mqttConnect();MPS.mq=cl;MPS.mqMap={};cl.subscribe('photonwars/'+code+'/h');
  cl.on('message',(t,buf)=>{let m;try{m=JSON.parse(buf.toString())}catch(_){return}const tid=m.ft;if(!tid)return;let id=MPS.mqMap[tid];
   if(m.t==='hello'&&!id){const c={open:true,mq:true,tid,send:x=>mqPub('photonwars/'+code+'/g/'+tid,x),close:()=>{}};hostHello(c,m);if(c.__id){MPS.mqMap[tid]=c.__id;MPS.lastSeen[c.__id]=performance.now()}return}
   if(id)hostIn(m,id)});
  MPS.mqIv=setInterval(()=>{const now=performance.now();for(const id in MPS.conns){const c=MPS.conns[id];if(c.mq){c.send({t:'ping',f:'h'});if(now-(MPS.lastSeen[id]||now)>15000){for(const k in MPS.mqMap)if(MPS.mqMap[k]===id)delete MPS.mqMap[k];hostLeave(id)}}}},3000);
  MPS.connected=true;mpUi();mpStatus('Share this code. Up to 8 players can join. Everyone taps START AR.')}catch(e){if(!MPS.peerReady)mpStatus('Could not create a room. Check your internet and try again.')}}
async function guestMqtt(code){const cl=await mqttConnect();MPS.mq=cl;const tid='g'+Math.random().toString(36).slice(2,9);MPS.tid=tid;cl.subscribe('photonwars/'+code+'/g/'+tid);
 const pub=m=>{m.ft=tid;mqPub('photonwars/'+code+'/h',m)};MPS.conns.h={open:true,mq:true,send:pub,close:()=>{try{cl.end(true)}catch(_){}}};MPS.hostSeen=performance.now();
 cl.on('message',(t,buf)=>{let m;try{m=JSON.parse(buf.toString())}catch(_){return}MPS.hostSeen=performance.now();if(m.t==='ping')return;netMsg(m)});
 let tries=0;const hello=()=>{if(MPS.id||MPS.role!=='guest'){return}if(tries++>=5){mpStatus('No answer from the host. Check the code, and that the host is on the Play With A Friend screen.');return}pub({t:'hello',name:MPS.name,ver:window.__B});MPS.helloT=setTimeout(hello,2200)};hello();
 MPS.mqIv=setInterval(()=>{if(MPS.id)pub({t:'ping'});if(MPS.id&&performance.now()-MPS.hostSeen>15000){clearInterval(MPS.mqIv);mpStatus('The host left the room.');MPS.connected=false;MPS.conns={};if(MPS.on&&state!='menu'&&state!='end')endMatch();mpUi()}},3000)}
function mpHost(){mpClose();mpName();MPS.role='host';MPS.id='h';MPS.idx=0;MPS.peerReady=false;const code=Array.from({length:4},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random()*31|0]).join('');MPS.code=code;$('mpcode').textContent=code;mpStatus('Creating room...');
 const p=new Peer('neonarena-'+code,{config:PEERCFG});MPS.peer=p;p.on('open',()=>{MPS.peerReady=true;MPS.connected=true;mpUi();mpStatus('Share this code. Up to 8 players can join. Everyone taps START AR.')});
 p.on('connection',c=>{c.on('data',m=>{if(m.t==='hello'&&!c.__id){hostHello(c,m);return}if(c.__id)hostIn(m,c.__id)});c.on('close',()=>{if(c.__id)hostLeave(c.__id)})});p.on('error',e=>{if(!MPS.mq&&!MPS.peerReady)mpStatus('Direct link unavailable ('+e.type+'). Using the relay...')});
 hostMqtt(code)}
function mpJoin(code){code=code.trim().toUpperCase();if(code.length!=4){mpStatus('Enter the 4 letter code');return}mpClose();mpName();MPS.role='guest';MPS.id=null;MPS.relay=false;MPS.joinCode=code;mpStatus('Connecting...');
 const goRelay=why=>{if(MPS.id||MPS.relay||MPS.role!=='guest')return;MPS.relay=true;mpStatus('Direct link failed ('+why+'). Trying the relay...');guestMqtt(code).catch(()=>mpStatus('Could not connect. Check the code, your internet, and that the host is on the Play With A Friend screen.'))};
 if(/relayonly/.test(location.search)){goRelay('forced');return}
 const p=new Peer(undefined,{config:PEERCFG});MPS.peer=p;
 p.on('open',()=>{const c=p.connect('neonarena-'+code,{reliable:true});c.on('open',()=>{if(MPS.relay){c.close();return}MPS.conns.h=c;try{c.send({t:'hello',name:MPS.name,ver:window.__B})}catch(_){}});c.on('data',netMsg);
  c.on('close',()=>{if(MPS.relay)return;mpStatus('The host left the room.');MPS.connected=false;MPS.conns={};if(MPS.on&&state!='menu'&&state!='end')endMatch();mpUi()})});
 p.on('error',e=>goRelay(e.type));MPS.joinTimer=setTimeout(()=>goRelay('timeout'),9000)}
function mpUi(){const list=[{name:MPS.name||'YOU',col:PALETTE[0],me:1},...rem()];$('mplist').innerHTML=MPS.connected?list.map(p=>'<span style="display:inline-block;margin:2px 4px;padding:3px 10px;border-radius:10px;border:2px solid #'+(p.col||0).toString(16).padStart(6,'0')+';font-size:12px;font-weight:700">'+p.name+(p.me?' (you)':'')+'</span>').join(''):'';
 $('mpstart').style.display=MPS.connected?'flex':'none';if(MPS.connected)setTimeout(()=>$('mpstart').scrollIntoView({block:'center'}),50)}
function startMP(kind){MPS.on=true;MPS.hitId=0;MPS.pend={};mpName();show('mp',false);if(kind=='ar')startAR(xrOK&&!/lite/.test(location.search)?'xr':'lite');else startMatch()}
// simulated players for solo testing: they join like real guests and speak the same messages
function mpSimStart(n=1){mpSimStop();MPS.role='host';MPS.id='h';MPS.name=MPS.name||'YOU';MPS.sims=[];
 for(let i=0;i<n;i++){const sid='sim'+(i+1),s={id:sid,x:0,z:-4,hp:100,dead:false,t:i*2.1,fireT:2+i,mid:0,rt:0,tags:0,deaths:0,me:[0,1.6,0],ph:i*2.1};MPS.sims.push(s);MPS.conns[sid]={open:true,send:m=>simRecv(s,m)};ensureRemote(sid,'TESTER'+(i+1),PALETTE[(i+1)%8]);MPS.seq++}
 MPS.simIv=setInterval(simTick,66);MPS.connected=true;mpUi();mpStatus('Simulated players ready ('+n+'). Tap START AR or START IN ARENA.')}
function mpSimStop(){if(MPS.simIv){clearInterval(MPS.simIv);MPS.simIv=null}if(MPS.sims){for(const s of MPS.sims){delete MPS.conns[s.id];removeRemote(s.id)}MPS.sims=null}}
function simOut(s,m){hostIn(m,s.id)}
function simRecv(s,m){
 if(m.t=='s'&&m.f=='h'){s.me=m.p}else if(m.t=='aligned'&&m.f=='h'){setTimeout(()=>simOut(s,{t:'aligned'}),300+Math.random()*400)}
 else if(m.t=='hit'&&m.to==s.id){const ok=!s.dead;let kill=false;if(ok){s.hp-=m.dmg;if(s.hp<=0){kill=true;s.dead=true;s.deaths++;s.rt=3}}setTimeout(()=>simOut(s,{t:'ack',to:m.f,id:m.id,ok:ok?1:0,dmg:m.dmg,hp:Math.max(0,s.hp),kill:kill?1:0}),60)}
 else if(m.t=='ack'&&m.ok&&m.kill)s.tags++}
function simTick(){if(!MPS.sims)return;for(const s of MPS.sims){s.t+=.066;const a=Math.sin(s.t*.35)*4.5,b=-Math.abs(Math.cos(s.t*.35))*4.5-1.5,ang=s.ph;s.x=a*Math.cos(ang)-b*Math.sin(ang)*0;s.z=b;s.x=a+Math.sin(ang)*2;if(s.dead){s.rt-=.066;if(s.rt<=0){s.dead=false;s.hp=100}}
  const yaw=Math.atan2(-(s.me[0]-s.x),-(s.me[2]-s.z));simOut(s,{t:'s',p:[s.x,1.6,s.z],r:yaw,hp:s.hp,a:s.dead?0:1,k:s.tags,d:s.deaths});
  if(state=='play'&&!s.dead){s.fireT-=.066;if(s.fireT<=0){s.fireT=rnd(.8,1.6);const o=[s.x,1.6,s.z];simOut(s,{t:'shot',o,d:[s.me[0]-s.x,s.me[1]-1.6,s.me[2]-s.z],w:0});if(Math.random()<.6)simOut(s,{t:'hit',to:'h',id:++s.mid,dmg:9,head:0,o})}}}}
$('mpBtn').onclick=()=>{show('menu',false);show('mp',true);mpUi()};
$('mpBack').onclick=()=>{mpClose();show('mp',false);show('menu',true)};
$('mpHost').onclick=mpHost;$('mpJoin').onclick=()=>mpJoin($('mpIn').value);$('mpSim').onclick=()=>{mpSimStart(1);startMP('ar')};
$('mpAR').onclick=()=>startMP('ar');$('mpArena').onclick=()=>startMP('arena');
$b('bAlign',alignNow);
// ================= AR modes
const D2R=Math.PI/180,gQ=new THREE.Quaternion();let gOff=null;
function syncYaw(){const d=camDir();P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.asin(clamp(d.y,-1,1))}
const camLight=new THREE.DirectionalLight(0xffffff,2.2);camLight.position.set(.4,.8,1);camLight.target.position.set(0,0,-1);
function setVm(mode){if(mode=='cam'){vscene.remove(vm);scene.add(cam);cam.add(vm);cam.add(camLight);cam.add(camLight.target)}else{cam.remove(vm);cam.remove(camLight);cam.remove(camLight.target);scene.remove(cam);vscene.add(vm)}}
const q1=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5)),q0=new THREE.Quaternion(),eu=new THREE.Euler(),qq=new THREE.Quaternion();
function onGyro(e){if(e.alpha==null||AR!=='lite')return;const o=(screen.orientation?.angle??window.orientation??0)*D2R;eu.set(e.beta*D2R,e.alpha*D2R,-e.gamma*D2R,'YXZ');qq.setFromEuler(eu);qq.multiply(q1);qq.multiply(q0.setFromAxisAngle(V3(0,0,1),-o));
 if(!gOff){const y=new THREE.Euler().setFromQuaternion(qq,'YXZ').y;gOff=new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),-y)}gQ.copy(gOff).multiply(qq)}
let savedAABB=null;
function enterWorld(kind){AR=kind;arenaG.visible=false;scene.background=null;scene.fog=null;savedAABB=AABB.splice(0);BOUND=80;$('ui').classList.add('ar');cam.near=.05;if(kind=='xr')setVm('cam')}
function leaveWorld(){AR=null;probesOn=false;cpuDepth=false;occM.visible=occV.visible=false;occMesh.visible=false;dV.ok=false;G.ready=false;arenaG.visible=true;scene.background=skyTex;scene.fog=fogObj;if(savedAABB){AABB.push(...savedAABB);savedAABB=null}BOUND=22;$('ui').classList.remove('ar');setVm('vscene');cam.position.set(0,5,0);cam.quaternion.identity();
 vid.style.display='none';if(vid.srcObject){vid.srcObject.getTracks().forEach(t=>t.stop());vid.srcObject=null}gOff=null;for(const b of bots)b.vis=true}
function onXREnd(){xrSession=null;MPS.on=false;R.xr.enabled=false;leaveWorld();if(state=='play'||state=='count'||state=='pause')setState('menu')}
function armsg(t,fail){$('msg').textContent=t;mpStatus(t);if(fail){MPS.on=false;if(state=='menu'){show('menu',false);show('mp',true);mpUi()}}}
async function startAR(kind){initAudio();$('msg').textContent='';
 if(kind=='xr'){let sess,floor=true;const opt={optionalFeatures:['dom-overlay','depth-sensing'],domOverlay:{root:$('ui')},depthSensing:{usagePreference:['cpu-optimized','gpu-optimized'],dataFormatPreference:['luminance-alpha','float32']}};
  try{sess=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local-floor'],...opt})}catch(e1){try{floor=false;sess=await navigator.xr.requestSession('immersive-ar',opt)}catch(e2){armsg('Full AR unavailable ('+(e2.message||e2)+'). Starting AR Lite...');return startAR('lite')}}
  R.xr.enabled=true;R.xr.setReferenceSpaceType(floor?'local-floor':'local');R.xr.setFramebufferScaleFactor(.85);
  try{await R.xr.setSession(sess)}catch(e){armsg('AR error: '+e.message+'. Starting AR Lite...');try{sess.end()}catch(_){}R.xr.enabled=false;return startAR('lite')}
  if(!floor){const rs=R.xr.getReferenceSpace();R.xr.setReferenceSpace(rs.getOffsetReferenceSpace(new XRRigidTransform({x:0,y:-1.45,z:0})))}
  xrSession=sess;sess.addEventListener('end',onXREnd);enterWorld('xr');
  const dOK=!!(sess.enabledFeatures&&sess.enabledFeatures.includes('depth-sensing'));cpuDepth=dOK&&sess.depthUsage=='cpu-optimized';probesOn=dOK&&sess.depthUsage=='gpu-optimized';
  occM.visible=occV.visible=false;occM.count=occV.count=0;occMesh.visible=cpuDepth;dV.ok=false;
  startMatch();if(!dOK)say('NO DEPTH SENSOR: ENEMIES CAN NOT USE YOUR WALLS','#ffd84a',3);return}
 // AR lite: camera + gyro
 try{if(DeviceOrientationEvent.requestPermission)await DeviceOrientationEvent.requestPermission()}catch(_){}
 try{vid.srcObject=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});vid.style.display='block';vid.play?.()}catch(e){armsg('Camera error: '+(e.name||'')+' '+(e.message||'')+'. Allow camera for this site and try again.',true);return}
 addEventListener('deviceorientation',onGyro);enterWorld('lite');startMatch()}
// ================= boot
function buildCards(){const t=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});t.setSize(256,112,false);
 const sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(28,256/112,.01,10);sc.add(new THREE.HemisphereLight(0xffffff,0x998aa8,2.4));const d=new THREE.DirectionalLight(0xffffff,1.6);d.position.set(1,2,3);sc.add(d);
 WEAPONS.forEach((w,i)=>{const el=document.createElement('div');el.className='card'+(i==save.w?' sel':'');el.innerHTML=`<canvas width="256" height="112"></canvas><b>${w.n}</b>${w.desc}<br>${w.mag} rounds`;
  const m=SU.clone(w.model);m.rotation.y=-Math.PI/2+.45;sc.add(m);c.position.set(0,w.len*.25,w.len*2.1);c.lookAt(0,0,-w.len*.3);t.render(sc,c);sc.remove(m);
  el.querySelector('canvas').getContext('2d').drawImage(t.domElement,0,0);
  el.onclick=()=>{save.w=i;persist();document.querySelectorAll('.card').forEach((x,j)=>x.classList.toggle('sel',j==i))};$('cards').appendChild(el)});t.dispose()}
$('sens').value=save.sens;$('auto').checked=save.auto;$('mute').checked=save.mute;
$('sens').oninput=e=>{save.sens=+e.target.value;persist()};$('auto').onchange=e=>{save.auto=e.target.checked;persist()};$('mute').onchange=e=>{save.mute=e.target.checked;persist()};
menuInfo();$('ver').textContent='build '+String(window.__B||'dev').slice(-6);
let xrOK=false;(navigator.xr?.isSessionSupported?.('immersive-ar')||Promise.resolve(false)).then(ok=>{xrOK=!!ok;$('playAR').textContent=ok?'PLAY AR':'PLAY AR LITE';$('arnote').textContent=ok?'Real AR: your room is the arena. Hide behind real walls and peek out.':'Full AR needs Android Chrome with Google Play Services for AR. AR Lite uses camera + gyro (no wall hiding).'}).catch(()=>{});
$('playAR').onclick=()=>startAR(xrOK&&!/lite/.test(location.search)?'xr':'lite');
loadAssets().then(()=>{buildCards();$('load').style.display='none';R.setAnimationLoop(frame)}).catch(e=>{$('load').textContent='Load error: '+e.message;console.error(e)});
window.__g={sightNDC:()=>{vm.updateMatrixWorld(true);const p=curW().sight.clone();curModel.localToWorld(p);p.project(vcam);return [+p.x.toFixed(3),+p.y.toFixed(3)]},explode,get flashFx(){return flashFx},set flashFx(v){flashFx=v},scene,decals,WEAPONS,MPS,mpSimStart,startMP,netMsg,alignNow,G,findPath,set tl(v){timeLeft=v},P,bots,get state(){return state},startMatch,fire,equip,cam,AABB};
addEventListener('pointerdown',()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.({navigationUI:'hide'}).then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{})},{once:false});
if('serviceWorker' in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

// ================= auto update support: the page checks version.json itself (see index.html)
window.__menu=()=>state=='menu'||state=='end';
let pendingReload=false;
