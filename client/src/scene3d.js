/* 3D restaurant for the table picker.
   Scene code adapted from the 3D table-booking prototype. three.js r128 is loaded from the CDN on demand,
   so the normal app bundle stays small. If WebGL or the CDN is not available the Plan view is used instead. */

let loading = null;
export function loadThree() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.THREE) return Promise.resolve(window.THREE);
  if (!loading) {
    loading = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
      s.async = true;
      s.onload = () => (window.THREE ? res(window.THREE) : rej(new Error('three missing')));
      s.onerror = () => {
        loading = null;
        rej(new Error('three failed to load'));
      };
      document.head.appendChild(s);
    });
  }
  return loading;
}

// where each table stands in its area: [x, z, square?]
const LAYOUT = {
  T1: [-7, -5.3, 1], T2: [-3.4, -5.3, 1], T3: [0.8, -5.3, 0], T4: [5.2, -5.2, 0], T5: [-5, 0.8, 0], T6: [1.6, 1.4, 0],
  G1: [-7, -3.8, 1], G2: [-2.6, -3.6, 0], G3: [2.6, -3.6, 0], G4: [-4.5, 2.8, 0],
  R1: [-6.5, -3.5, 1], R2: [-1.5, -3.5, 0], R3: [-3.5, 2.6, 0],
};

export function createScene(THREE, cv, overlay, tableList, onPick, onError) {
const BUILD = {};
const byArea = (k) => tableList.filter((t) => t[2] === k);
const small = Math.min(cv.clientWidth || 400, window.innerWidth) < 520;

const R = new THREE.WebGLRenderer({ canvas: cv, antialias: !small });
R.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(45, 1, .1, 260);

/* ---------- textures ---------- */
function tex(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=small?2:8;return t}
const woodTex=(base,n,rep)=>tex(1024,1024,(g,w,h)=>{
 for(let i=0;i<n;i++){const x=i*w/n;g.fillStyle=`hsl(${base+Math.random()*6},${45+Math.random()*10}%,${36+Math.random()*10}%)`;g.fillRect(x,0,w/n,h);
  for(let k=0;k<70;k++){g.strokeStyle=`rgba(40,18,6,${.05+Math.random()*.12})`;g.lineWidth=1+Math.random()*2;g.beginPath();const y=Math.random()*h;g.moveTo(x,y);g.bezierCurveTo(x+w/n*.3,y+Math.random()*30-15,x+w/n*.7,y+Math.random()*30-15,x+w/n,y+Math.random()*10);g.stroke()}
  g.fillStyle='rgba(15,6,2,.7)';g.fillRect(x,0,2,h)}
 for(let j=1;j<4;j++){g.fillStyle='rgba(15,6,2,.35)';g.fillRect(0,j*h/4+(Math.random()*40-20),w,2)}},rep);
const noise=(base,a,rep,n=9000)=>tex(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${Math.random()*a})`:`rgba(255,255,255,${Math.random()*a})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}},rep);
const grassT=tex(512,512,(g,w,h)=>{g.fillStyle='#24432a';g.fillRect(0,0,w,h);for(let i=0;i<7000;i++){g.strokeStyle=`hsla(${95+Math.random()*30},45%,${18+Math.random()*18}%,.7)`;g.beginPath();const x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);g.lineTo(x+Math.random()*4-2,y-4-Math.random()*5);g.stroke()}},[30,30]);
const stoneT=tex(512,512,(g,w,h)=>{g.fillStyle='#55555c';g.fillRect(0,0,w,h);for(let i=0;i<6000;i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},${Math.random()*.07})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}g.strokeStyle='#2a2a30';g.lineWidth=4;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,h);g.moveTo(0,i*128);g.lineTo(w,i*128);g.stroke()}},[3,2]);
const glowT=tex(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,210,130,1)');r.addColorStop(.25,'rgba(255,160,60,.5)');r.addColorStop(1,'rgba(255,120,20,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
const winT=tex(128,256,g=>{g.fillStyle='#000';g.fillRect(0,0,128,256);for(let r=0;r<32;r++)for(let c=0;c<8;c++)if(Math.random()<.38){g.fillStyle=Math.random()<.7?'#ffcf80':'#9fd0ff';g.fillRect(c*16+3,r*8+2,9,4)}});
function skyTex(stops,stars){return tex(512,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);stops.forEach(s=>gr.addColorStop(s[0],s[1]));g.fillStyle=gr;g.fillRect(0,0,w,h);for(let i=0;i<stars;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.9})`;const y=Math.random()*h*.45;g.fillRect(Math.random()*w,y,1.5,1.5)}})}
function menuTex(){return tex(512,256,(g,w,h)=>{g.fillStyle='#14100d';g.fillRect(0,0,w,h);g.strokeStyle='#c9973f';g.lineWidth=6;g.strokeRect(10,10,w-20,h-20);g.fillStyle='#e9d3a3';g.textAlign='center';g.font='bold 34px Georgia,serif';g.fillText('Today’s specials',w/2,64);g.font='24px Georgia,serif';['Butter chicken & naan','Wood-fired paneer tikka','Mushroom risotto','Gulab jamun tart'].forEach((t,i)=>g.fillText(t,w/2,110+i*34))})}

/* ---------- helpers & materials ---------- */
const M=(c,r=.6,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const mBrass=M(0xc9973f,.3,.9),mPlate=M(0xf6f2ea,.2),mDark=M(0x1b1210,.7),mLeather=M(0x5a2a1c,.55),mWick=M(0x8a6a45,.9),mCharc=M(0x2d3330,.6);
const mGlass=new THREE.MeshStandardMaterial({color:0xcfe8ff,roughness:.05,metalness:.1,transparent:true,opacity:.3});
const mWine=new THREE.MeshStandardMaterial({color:0x5b0f1c,roughness:.2,transparent:true,opacity:.85});
const FM=[0xc8873a,0xb5352b,0x6b8e23,0xe8c37a,0x8a4b2a].map(c=>M(c,.7));
const glowMat=new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
const anim=[];
const add=(o,p,par)=>{o.castShadow=o.receiveShadow=true;if(p)o.position.set(p[0],p[1],p[2]);par.add(o);return o};
const box=(w,h,d,m,x,y,z,p)=>add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m),[x,y,z],p);
const cyl=(a,b,h,m,x,y,z,p,s=16)=>add(new THREE.Mesh(new THREE.CylinderGeometry(a,b,h,s),m),[x,y,z],p);
const spr=(p,x,y,z,s)=>{const q=new THREE.Sprite(glowMat);q.scale.set(s,s,1);q.position.set(x,y,z);p.add(q);return q};
const bulb=(p,x,y,z,r=.1)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),new THREE.MeshBasicMaterial({color:0xffe2a8}));m.position.set(x,y,z);p.add(m)};
function food(p,x,y,z,k,sc=1){for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035*sc,8,6),FM[(k+i)%5]);m.scale.y=.7;m.position.set(x+(i%2-.5)*.05*sc,y+(i>1?.03*sc:0),z+((i>>1)-.5)*.04*sc);m.castShadow=true;p.add(m)}}
function chair(p,x,z,ang,m){const g=new THREE.Group();box(.5,.08,.5,m,0,.48,0,g);box(.5,.55,.07,m,0,.78,.22,g);for(const[a,b]of[[-.21,-.21],[.21,-.21],[-.21,.21],[.21,.21]])cyl(.025,.02,.46,mDark,a,.23,b,g,8);g.position.set(x,0,z);g.rotation.y=ang;p.add(g)}
function lamp(p,x,y,z,s,flick){const q=spr(p,x,y,z,s);if(flick)anim.push(t=>{q.material.opacity=1});return q}

const AREA={};
const woodMat=new THREE.MeshStandardMaterial({map:woodTex(22,6,[1,1]),roughness:.45});

/* ---------- table builder ---------- */
function makeTable(A,d,id,th,num){
 const t={id,x:d[0],z:d[1],n:d[2],sq:d[3]},g=new THREE.Group();g.position.set(t.x,0,t.z);A.g.add(g);
 const r=t.n<=2?.7:t.n<=4?.95:t.n<=6?1.25:1.5;t.r=r;
 const mk=(w)=>t.sq?new THREE.BoxGeometry(r*w,.05,r*w):new THREE.CylinderGeometry(r*w/1.7,r*w/1.7,.05,48);
 add(new THREE.Mesh(t.sq?new THREE.BoxGeometry(r*1.6,.06,r*1.6):new THREE.CylinderGeometry(r*.97,r*.97,.06,48),th.top),[0,.76,0],g);
 if(th.cloth){const cm=M(th.cloth,.95);t.cloth=cm;add(new THREE.Mesh(mk(1.7),cm),[0,.805,0],g);
  if(!t.sq){const sk=add(new THREE.Mesh(new THREE.CylinderGeometry(r,r,.3,48,1,true),cm),[0,.64,0],g);sk.material=cm.clone();sk.material.side=THREE.DoubleSide;t.cloth2=sk.material}}
 cyl(.08,.14,.72,mDark,0,.36,0,g);
 for(let i=0;i<t.n;i++){
  const a=(i/t.n)*Math.PI*2+(t.n===2?Math.PI/2:0),dd=r+(t.sq?.45:.5);
  chair(g,Math.sin(a)*dd,Math.cos(a)*dd,a,th.chair);
  const px=Math.sin(a)*r*.58,pz=Math.cos(a)*r*.58;
  cyl(.16,.13,.02,mPlate,px,.84,pz,g,32);cyl(.09,.09,.01,M(0xe8e0d0,.3),px,.855,pz,g,24);
  if((num+i)%2===0)food(g,px,.88,pz,num+i,1.2);
  cyl(.04,.032,.12,mGlass,Math.sin(a+.4)*r*.62,.93,Math.cos(a+.4)*r*.62,g);
  cyl(.036,.03,.05,mWine,Math.sin(a+.4)*r*.62,.9,Math.cos(a+.4)*r*.62,g);
  box(.03,.01,.2,mBrass,Math.sin(a-.35)*r*.6,.84,Math.cos(a-.35)*r*.6,g);
 }
 if(t.n>=4){cyl(.12,.1,.05,mPlate,r*.22,.84,r*.05,g,24);food(g,r*.22,.9,r*.05,num,1.6)}
 cyl(.04,.04,.14,M(0xf4ead2,.7),0,.9,0,g,12);cyl(.07,.08,.04,mBrass,0,.84,0,g);
 const fl=new THREE.Mesh(new THREE.SphereGeometry(.028,10,8),new THREE.MeshBasicMaterial({color:0xffd27a}));fl.position.set(0,1.01,0);g.add(fl);
 const sp=spr(g,0,1.02,0,.9),ph=Math.random()*9;
 anim.push(T=>{const q=1+Math.sin(T*9+ph)*.12+Math.sin(T*23+ph)*.06;fl.scale.set(.9*q,1.7*q,.9*q);sp.material.opacity=1});
 if(th.pend){const sh=add(new THREE.Mesh(new THREE.ConeGeometry(.38,.3,28,1,true),M(0x1b1210,.5,.4)),[0,3.1,0],g);sh.material.side=THREE.DoubleSide;
  const w=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,3.4,6),mDark);w.position.set(0,4.8,0);g.add(w);bulb(g,0,3.02,0,.07)}
 const ring=new THREE.Mesh(new THREE.RingGeometry(r+1.05,r+1.22,64),new THREE.MeshBasicMaterial({color:0x7fb069,transparent:true,opacity:.9,side:THREE.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.03;g.add(ring);t.ring=ring;
 const hit=new THREE.Mesh(new THREE.CylinderGeometry(r+1,r+1,1.2,24),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=.6;hit.userData.t=t;g.add(hit);t.hit=hit;
 const el=document.createElement('div');el.className='tag';overlay.appendChild(el);t.el=el;t.pos=new THREE.Vector3(t.x,1.9,t.z);t.area=A.k;
 A.tables.push(t);
}
const newArea=(k,views,clamp)=>{const A={k,g:new THREE.Group(),tables:[],views,clamp};A.g.visible=false;scene.add(A.g);AREA[k]=A;return A};
const sunLight=(A,c,i,ext)=>{const s=new THREE.DirectionalLight(c,i);s.position.set(6,16,8);s.castShadow=true;s.shadow.mapSize.set(small?1024:2048,small?1024:2048);const q=s.shadow.camera;q.left=-ext;q.right=ext;q.top=ext*.85;q.bottom=-ext*.85;q.far=45;q.updateProjectionMatrix();s.shadow.bias=-.0004;A.g.add(s)};
const ptl=(A,c,i,x,y,z,d=14)=>{const l=new THREE.PointLight(c,i,d,1.6);l.position.set(x,y,z);A.g.add(l);return l};
const VW=(r,ex)=>({over:{t:[0,0,.5],th:0,ph:.8,r},top:{t:[0,0,0],th:0,ph:.1,r:25},eye:{t:[0,1.2,0],th:0,ph:1.45,r:ex}});

/* ========== INSIDE ========== */
BUILD.in=function(){
 const A=newArea('in',VW(17,9),{x:10.2,z:8.3});A.bg=0x3a231b;A.fog=null;const g=A.g;
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(22,18),new THREE.MeshStandardMaterial({map:woodTex(24,10,[4,3]),roughness:.35,metalness:.05}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;g.add(fl);
 const wm=new THREE.MeshStandardMaterial({map:noise('#4a2b22',.05,[6,2]),roughness:.9});
 [[22,0,4,-9,0],[22,0,4,9,Math.PI],[18,-11,4,0,Math.PI/2],[18,11,4,0,-Math.PI/2]].forEach(w=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w[0],8),wm);if(w[4]===Math.PI/2||w[4]===-Math.PI/2)m.position.set(w[1],4,0);else m.position.set(0,4,w[3]);m.rotation.y=w[4];g.add(m)});
 const ce=new THREE.Mesh(new THREE.PlaneGeometry(22,18),M(0x2a1710,.85));ce.rotation.x=Math.PI/2;ce.position.y=6.5;g.add(ce);
 const wn=M(0x2a1710,.5);[[22,.1,0,-8.95],[22,.1,0,8.95]].forEach(a=>box(a[0],1.2,a[1],wn,a[2],.6,a[3],g));[-10.95,10.95].forEach(x=>box(.1,1.2,18,wn,x,.6,0,g));
 const win=(x,y,z,ry)=>{const w=new THREE.Group();w.position.set(x,y,z);w.rotation.y=ry;g.add(w);const p=new THREE.Mesh(new THREE.PlaneGeometry(3,3.6),new THREE.MeshBasicMaterial({color:0x22335a}));p.position.z=.03;w.add(p);box(.1,3.9,.08,mBrass,0,0,.04,w);box(3.3,.1,.08,mBrass,0,0,.04,w);box(.1,3.9,.08,mBrass,-1.5,0,.04,w);box(.1,3.9,.08,mBrass,1.5,0,.04,w);box(3.2,.1,.08,mBrass,0,1.9,.04,w);box(3.2,.1,.08,mBrass,0,-1.9,.04,w)};
 [-6,0,6].forEach(x=>win(x,3.6,-8.98,0));[-5,3].forEach(z=>win(-10.98,3.6,z,Math.PI/2));[-7].forEach(z=>win(10.98,3.6,z,-Math.PI/2));
 box(2.2,3.4,.12,M(0x3b1e12,.6),0,1.7,8.94,g);box(.12,.25,.05,mBrass,.8,1.6,8.85,g);
 for(const z of[-5,0,5])for(const sx of[-1,1]){if(sx>0&&z>-6&&z<8)continue;bulb(g,sx*10.8,3.2,z,.16);spr(g,sx*10.8,3.2,z,1.6)}
 const rug=new THREE.Mesh(new THREE.PlaneGeometry(2.4,16),M(0x6b1d24,.95));rug.rotation.x=-Math.PI/2;rug.position.set(0,.01,.5);rug.receiveShadow=true;g.add(rug);
 for(const[x,z]of[[-9.6,7.6],[-9.6,-7.6],[-2.6,8],[2.6,8]]){cyl(.4,.3,.7,M(0x8a5a3c,.8),x,.35,z,g,20);for(let i=0;i<14;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.35,10,8),M(0x2e5a34,.7));l.scale.set(1,.5,.5);l.position.set(x+(Math.random()-.5)*.5,.9+Math.random()*1.1,z+(Math.random()-.5)*.5);l.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);l.castShadow=true;g.add(l)}}
 // BAR
 const bw=M(0x3a1f14,.5);box(1.1,1.1,8,bw,9.5,.55,-3,g);box(1.3,.08,8.1,M(0x1d1815,.2,.2),9.5,1.14,-3,g);box(.06,.1,8.1,mBrass,8.85,.9,-3,g);
 for(let i=0;i<6;i++){const z=-6.5+i*1.15;cyl(.2,.2,.08,mLeather,8.35,.78,z,g,20);cyl(.03,.03,.7,mBrass,8.35,.4,z,g,8);cyl(.18,.18,.04,mBrass,8.35,.02,z,g,20)}
 box(.05,2.2,8,M(0x20262a,.1,.8),10.95,2.2,-3,g);
 [1.8,2.6].forEach((y,k)=>{box(.4,.06,8,bw,10.72,y,-3,g);for(let i=0;i<26;i++){const c=[0x2e5a34,0x8a5a1c,0xcfe8ff,0x5b0f1c][(i+k)%4];const b=cyl(.05,.05,.3,new THREE.MeshStandardMaterial({color:c,roughness:.15,metalness:.2,transparent:true,opacity:.9,emissive:c,emissiveIntensity:.12}),10.72,y+.18,-6.8+i*.3,g,10);b.castShadow=false}});
 box(.05,.05,8,new THREE.MeshBasicMaterial({color:0xffc070}),10.9,2.12,-3,g);spr(g,10.5,2.1,-3,3);
 [-5.5,-3,-.5].forEach(z=>{const s=add(new THREE.Mesh(new THREE.ConeGeometry(.25,.3,20,1,true),mBrass),[9.5,3.1,z],g);s.material.side=THREE.DoubleSide;bulb(g,9.5,3,z,.06);cyl(.005,.005,3.4,mDark,9.5,4.8,z,g,4)});
 // FOOD DISPLAY COUNTER
 box(1.2,1,4.6,bw,9.6,.5,5.8,g);box(1.4,.07,4.8,M(0xe9e2d4,.25),9.6,1.03,5.8,g);
 const cs=add(new THREE.Mesh(new THREE.BoxGeometry(1.1,.75,4.5),mGlass),[9.6,1.45,5.8],g);cs.castShadow=false;
 box(1.1,.04,4.5,M(0xe9e2d4,.2),9.6,1.1,5.8,g);
 for(let i=0;i<6;i++){const z=3.9+i*.76,k=i%3;
  if(k===0){cyl(.3,.3,.16,M(0xf2dfb5,.5),9.6,1.2,z,g,24);cyl(.3,.3,.03,M(0x7a3a1c,.4),9.6,1.3,z,g,24);for(let j=0;j<5;j++){const c=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),M(0xc0102a,.3));c.position.set(9.6+Math.cos(j*1.26)*.17,1.34,z+Math.sin(j*1.26)*.17);g.add(c)}}
  else{cyl(.3,.26,.08,mPlate,9.6,1.16,z,g,24);for(let j=0;j<9;j++)food(g,9.6+Math.cos(j*.7)*.15,1.2+(j%3)*.02,z+Math.sin(j*.7)*.15,i+j,1.4)}}
 const mb=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.7),new THREE.MeshBasicMaterial({map:menuTex()}));mb.position.set(10.93,3.2,5.8);mb.rotation.y=-Math.PI/2;g.add(mb);
 // lights
 g.add(new THREE.HemisphereLight(0xffe2c0,0x2a1208,.55));sunLight(A,0xffe0b5,.5,14);
 [[-5,3.6,-2],[3,3.6,-2],[-4,3.6,4],[3,3.6,4]].forEach(p=>ptl(A,0xffb866,.9,p[0],p[1],p[2]));
 const th={top:woodMat,cloth:0xece4d4,chair:mLeather,pend:true};place(A,th);
};

/* ========== OUTSIDE (garden patio) ========== */
BUILD.out=function(){
 const A=newArea('out',VW(22,12),null);A.fog=[0x1a2438,35,110];const g=A.g;
 const sky=new THREE.Mesh(new THREE.SphereGeometry(100,32,16),new THREE.MeshBasicMaterial({map:skyTex([[0,'#0d1630'],[.5,'#2a3a66'],[.78,'#c9774a'],[1,'#e8a06a']],200),side:THREE.BackSide,fog:false,depthWrite:false}));g.add(sky);A.sky=sky;
 const gr=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({map:grassT,roughness:1}));gr.rotation.x=-Math.PI/2;gr.position.y=-.03;gr.receiveShadow=true;g.add(gr);
 const dk=new THREE.Mesh(new THREE.PlaneGeometry(24,18),new THREE.MeshStandardMaterial({map:woodTex(30,12,[3,2]),roughness:.55}));dk.rotation.x=-Math.PI/2;dk.receiveShadow=true;g.add(dk);
 box(24.4,.08,18.4,M(0x3b2a1c,.8),0,-.05,0,g);
 const pl=M(0xd9c7a6,.9);box(30,9,1.2,pl,0,4.5,-10.2,g);box(31,.4,2.2,mDark,0,9.1,-9.8,g);
 [-10,-5,5,10].forEach(x=>{const w=new THREE.Mesh(new THREE.PlaneGeometry(2.4,3.2),new THREE.MeshBasicMaterial({color:0xffcf8a}));w.position.set(x,3.6,-9.58);g.add(w);box(2.6,.12,.1,mDark,x,5.25,-9.55,g);box(.1,3.4,.1,mDark,x,3.6,-9.55,g)});
 box(2.2,3.6,.12,M(0x3b1e12,.6),0,1.8,-9.55,g);box(.1,.3,.05,mBrass,.8,1.7,-9.45,g);spr(g,0,2,-9.2,5);
 const hm=new THREE.MeshStandardMaterial({map:noise('#2a5a30',.16,[3,1],14000),roughness:1});
 box(.8,1.1,18.4,hm,-12.4,.55,0,g);box(.8,1.1,18.4,hm,12.4,.55,0,g);box(10,1.1,.8,hm,-7.4,.55,9.4,g);box(10,1.1,.8,hm,7.4,.55,9.4,g);
 [[-16,-4],[-17,4],[-15,10],[16,-3],[17,5],[15,11],[-8,15],[9,16],[0,18]].forEach(p=>{cyl(.25,.35,3,M(0x4a2f1c,.9),p[0],1.5,p[1],g,10);for(let i=0;i<6;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(1.5+Math.random()*.6,12,10),M(0x1f4a28,.9));l.position.set(p[0]+(Math.random()-.5)*1.6,3.4+Math.random()*1.8,p[1]+(Math.random()-.5)*1.6);l.castShadow=true;g.add(l)}});
 // string lights
 for(const z of[-8,0,8]){const a=new THREE.Vector3(-11.5,3.8,z),b=new THREE.Vector3(11.5,3.8,z),pts=[];
  [-11.5,11.5].forEach(x=>cyl(.06,.06,3.8,mDark,x,1.9,z,g,8));
  for(let i=0;i<=24;i++){const u=i/24,p=new THREE.Vector3().lerpVectors(a,b,u);p.y-=Math.sin(u*Math.PI)*.7;pts.push(p);if(i%1===0){const m=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:0xffe2a8}));m.position.copy(p);m.position.y-=.08;g.add(m);if(i%2===0)spr(g,p.x,p.y-.08,p.z,.8)}}
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x111111})))}
 // fire pit
 for(let i=0;i<10;i++){const a=i/10*6.28;box(.3,.25,.3,M(0x4a4a50,.9),10+Math.cos(a)*.8,.12,6.8+Math.sin(a)*.8,g)}
 const ff=spr(g,10,.7,6.8,2.4),fl=ptl(A,0xff7a30,1.6,10,1,6.8,10);anim.push(T=>{const q=1+Math.sin(T*13)*.15+Math.sin(T*31)*.1;ff.scale.set(2.2*q,2.6*q,1);fl.intensity=1.4*q});
 g.add(new THREE.HemisphereLight(0x7a8fc0,0x2a2118,.5));sunLight(A,0x9fb4ff,.45,16);
 [[-6,3.5,0],[6,3.5,0],[0,3.5,-5],[0,3.5,5]].forEach(p=>ptl(A,0xffb866,.8,p[0],p[1],p[2]));
 const th={top:woodMat,cloth:null,chair:mWick,pend:false};place(A,th);
};

/* ========== ROOFTOP ========== */
BUILD.roof=function(){
 const A=newArea('roof',VW(20,11),null);A.fog=[0x1b1a35,40,130];const g=A.g;
 const sky=new THREE.Mesh(new THREE.SphereGeometry(100,32,16),new THREE.MeshBasicMaterial({map:skyTex([[0,'#080a1c'],[.45,'#1d1b45'],[.75,'#6a2f6a'],[1,'#e07a5a']],420),side:THREE.BackSide,fog:false,depthWrite:false}));g.add(sky);A.sky=sky;
 const moon=new THREE.Mesh(new THREE.SphereGeometry(3,20,16),new THREE.MeshBasicMaterial({color:0xfff3d6,fog:false}));moon.position.set(-45,50,-75);g.add(moon);
 const cm=M(0x5d5d66,.9);
 box(22,26,16,cm,0,-13.05,0,g);
 const dk=new THREE.Mesh(new THREE.PlaneGeometry(22,16),new THREE.MeshStandardMaterial({map:stoneT,roughness:.6}));dk.rotation.x=-Math.PI/2;dk.receiveShadow=true;g.add(dk);
 const wd=new THREE.Mesh(new THREE.PlaneGeometry(14,7),new THREE.MeshStandardMaterial({map:woodTex(20,10,[2,1]),roughness:.5}));wd.rotation.x=-Math.PI/2;wd.position.set(-1,.012,-4);wd.receiveShadow=true;g.add(wd);
 for(const[w,d,x,z]of[[22,.3,0,-7.85],[22,.3,0,7.85],[.3,16,-10.85,0],[.3,16,10.85,0]]){box(w,1,d,cm,x,.5,z,g);box(w===22?w:.05,1,w===22?.05:d,mGlass,x,1.5,z,g).castShadow=false;box(w===22?w:.08,.06,w===22?.08:d,mBrass,x,2.02,z,g)}
 box(3,3.2,3,cm,9.4,1.6,-6.3,g);box(1,2.2,.1,new THREE.MeshBasicMaterial({color:0xffcf8a}),9.4,1.1,-4.78,g);
 const neon=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.8),new THREE.MeshBasicMaterial({map:tex(256,80,(c,w,h)=>{c.fillStyle='#10060c';c.fillRect(0,0,w,h);c.font='bold 52px Georgia,serif';c.textAlign='center';c.shadowColor='#ff3d8b';c.shadowBlur=16;c.fillStyle='#ffd0e4';c.fillText('Rooftop',w/2,58)})}));neon.position.set(9.4,2.7,-4.77);g.add(neon);spr(g,9.4,2.7,-4.5,4.5);
 // lounge
 const sf=M(0x6b3b2a,.8);box(5.2,.45,1.1,sf,6.2,.25,6.7,g);box(5.2,.65,.25,sf,6.2,.7,7.3,g);[3.9,5.2,6.5,7.8].forEach((x,i)=>box(1.2,.18,.95,M(i%2?0xc9973f:0x8a2a2a,.9),x,.56,6.7,g));box(1.4,.35,.9,woodMat,6.2,.18,5.2,g);
 // heaters + planters
 [[-9.5,-6.5],[9.5,5.2],[-9.5,6.5],[-2,-6.8]].forEach(p=>{cyl(.04,.04,2.6,mDark,p[0],1.3,p[1],g,8);add(new THREE.Mesh(new THREE.ConeGeometry(.35,.3,20,1,true),mBrass),[p[0],2.65,p[1]],g).material.side=THREE.DoubleSide;const h=new THREE.Mesh(new THREE.SphereGeometry(.1,10,8),new THREE.MeshBasicMaterial({color:0xff7a30}));h.position.set(p[0],2.55,p[1]);g.add(h);spr(g,p[0],2.5,p[1],1.5)});
 [-8,-3,3].forEach(x=>{box(1.6,.7,.5,M(0x2a2a2e,.7),x,.35,7.4,g);for(let i=0;i<6;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.25,10,8),M(0x2e5a34,.7));l.position.set(x+(Math.random()-.5)*1.2,.9+Math.random()*.3,7.4);l.castShadow=true;g.add(l)}});
 // skyline
 for(let i=0;i<60;i++){const a=Math.random()*6.283,d=22+Math.random()*50,w=4+Math.random()*7,h=18+Math.random()*45,x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.abs(x)<17&&Math.abs(z)<14)continue;
  const t=winT.clone();t.needsUpdate=true;t.repeat.set(Math.round(w/2),Math.round(h/4));
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w*(.6+Math.random()*.6)),new THREE.MeshStandardMaterial({color:0x1d2038,roughness:.8,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.8}));b.position.set(x,-26+h/2,z);g.add(b)}
 g.add(new THREE.HemisphereLight(0x8a9bd0,0x2a2230,.6));sunLight(A,0xaab8ff,.45,16);
 [[-6,3.5,-2],[5,3.5,0],[0,3.5,5]].forEach(p=>ptl(A,0xffa860,.9,p[0],p[1],p[2]));
 const th={top:M(0x24242a,.25,.4),cloth:null,chair:mCharc,pend:false};place(A,th);
};


function place(A, th) {
  byArea(A.k).forEach((d, i) => {
    const L = LAYOUT[d[0]] || [-7 + (i % 3) * 5, -4 + Math.floor(i / 3) * 5.5, 0];
    makeTable(A, [L[0], L[1], d[1], L[2]], d[0], th, i + 1);
  });
}

/* ---------- state ---------- */
const st = { booked: new Set(), guests: 0, sel: null };
let ar = (tableList[0] && tableList[0][2]) || 'in';
let disposed = false, raf = 0;
const status = (t) => (st.booked.has(t.id) ? 'busy' : t.n < st.guests ? 'small' : 'free');
const ensure = (k) => { if (!AREA[k] && BUILD[k]) BUILD[k](); return AREA[k]; };

/* ---------- camera ---------- */
let C = { t: new THREE.Vector3(), th: 0, ph: 1, r: 20 }, G = { t: new THREE.Vector3(), th: 0, ph: 1, r: 20 };
const fit = () => (cam.aspect < 1.25 ? Math.max(1, 1.2 / cam.aspect) : 1);
const setV = (v, now) => {
  G.t.set(v.t[0], v.t[1], v.t[2]); G.th = v.th; G.ph = v.ph; G.r = v.r;
  if (now) { C.t.copy(G.t); C.th = G.th; C.ph = G.ph; C.r = G.r; }
};
const viewOf = (name) => { const v = AREA[ar].views[name]; return name === 'eye' ? v : { ...v, r: v.r * fit() }; };
const MAXR = 44;

const pts = new Map(); let moved = 0, pd = 0;
const onDown = (e) => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; cv.style.cursor = 'grabbing'; };
const onMove = (e) => {
  if (!pts.has(e.pointerId)) return;
  const p = pts.get(e.pointerId);
  if (pts.size === 1) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); G.th -= dx * .006; G.ph = Math.max(.1, Math.min(1.5, G.ph - dy * .005)); }
  else if (pts.size === 2) { const o = [...pts].find(([k]) => k !== e.pointerId)[1], d = Math.hypot(e.clientX - o[0], e.clientY - o[1]); if (pd) G.r = Math.max(4, Math.min(MAXR, G.r * pd / d)); pd = d; moved += 10; }
  pts.set(e.pointerId, [e.clientX, e.clientY]);
};
const onUp = (e) => { pts.delete(e.pointerId); pd = 0; cv.style.cursor = 'grab'; if (e.type === 'pointerup' && moved < 6 && pts.size === 0) pick(e); };
const onWheel = (e) => { e.preventDefault(); G.r = Math.max(4, Math.min(MAXR, G.r * (1 + e.deltaY * .001))); };
cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);
cv.addEventListener('wheel', onWheel, { passive: false });

const ray = new THREE.Raycaster(), mv = new THREE.Vector2();
function pick(e) {
  const rc = cv.getBoundingClientRect();
  mv.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
  ray.setFromCamera(mv, cam);
  const h = ray.intersectObjects(AREA[ar].tables.filter((t) => status(t) !== 'small').map((t) => t.hit))[0];
  if (h) { const t = h.object.userData.t; onPick(t.id, status(t)); }
}

/* ---------- visuals follow the booking state ---------- */
function refresh() {
  const A = AREA[ar]; if (!A) return;
  A.tables.forEach((t) => {
    const s = status(t), sel = st.sel === t.id;
    t.ring.material.color.set(sel ? 0xd4a24c : s === 'busy' ? 0xc0392b : s === 'small' ? 0x808080 : 0x7fb069);
    t.ring.material.opacity = s === 'small' ? .3 : .9;
    if (t.cloth) { const c = s === 'busy' ? 0x7a2430 : s === 'small' ? 0xa9a396 : 0xece4d4; t.cloth.color.set(c); t.cloth2 && t.cloth2.color.set(c); }
    t.el.className = 'tg ' + (sel ? 'sel' : s);
    t.el.textContent = t.id + ' · ' + t.n + ' seats' + (s === 'busy' ? ' · booked' : s === 'small' ? ' · too small' : '');
  });
}
function setArea(k) {
  const A = ensure(k); if (!A) return;
  ar = k;
  Object.values(AREA).forEach((x) => { x.g.visible = x.k === k; x.tables.forEach((t) => { if (x.k !== k) t.el.style.display = 'none'; }); });
  scene.background = A.bg != null ? new THREE.Color(A.bg) : null;
  scene.fog = A.fog ? new THREE.Fog(A.fog[0], A.fog[1], A.fog[2]) : null;
  setV(viewOf('over'), true);
  refresh();
}
let lastSel = null;
function update(next) {
  st.booked = new Set(next.booked || []); st.guests = next.guests || 0;
  const sel = next.sel || null; st.sel = sel;
  refresh();
  if (sel !== lastSel) {
    lastSel = sel;
    const t = sel && AREA[ar] && AREA[ar].tables.find((x) => x.id === sel);
    if (t) setV({ t: [t.x, .8, t.z], th: C.th, ph: .85, r: 7.5 * Math.min(1.5, fit()) });
    else if (!sel && AREA[ar]) setV(viewOf('over'));
  }
}

/* ---------- loop ---------- */
function resize() {
  const w = cv.clientWidth || 300, h = cv.clientHeight || 300;
  R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
}
const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
if (ro) ro.observe(cv); else window.addEventListener('resize', resize);
resize();

const tmp = new THREE.Vector3();
function frame(T) {
  if (disposed) return;
  raf = requestAnimationFrame(frame);
  try { draw(T * .001); } catch (e) { console.error('3D view stopped:', e); disposed = true; cancelAnimationFrame(raf); if (onError) onError(e); }
}
function draw(T) {
  const k = .08, A = AREA[ar]; if (!A) return;
  C.t.lerp(G.t, k); C.th += (G.th - C.th) * k; C.ph += (G.ph - C.ph) * k; C.r += (G.r - C.r) * k;
  let x = C.t.x + C.r * Math.sin(C.ph) * Math.sin(C.th), y = Math.max(.7, C.t.y + C.r * Math.cos(C.ph)), z = C.t.z + C.r * Math.sin(C.ph) * Math.cos(C.th);
  if (A.clamp && C.r < 13) { x = Math.max(-A.clamp.x, Math.min(A.clamp.x, x)); z = Math.max(-A.clamp.z, Math.min(A.clamp.z, z)); }
  cam.position.set(x, y, z); cam.lookAt(C.t); if (A.sky) A.sky.position.copy(cam.position);
  anim.forEach((f) => f(T));
  const w = cv.clientWidth, h = cv.clientHeight, show = C.r > 9;
  A.tables.forEach((t) => {
    if (st.sel === t.id) t.ring.material.opacity = .65 + Math.sin(T * 5) * .3;
    const el = t.el;
    if (!show) { el.style.display = 'none'; return; }
    tmp.copy(t.pos).project(cam);
    const v = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05;
    el.style.display = v ? 'block' : 'none';
    if (v) el.style.transform = `translate(${(tmp.x * .5 + .5) * w}px,${(-tmp.y * .5 + .5) * h}px) translate(-50%,-100%)`;
  });
  R.render(scene, cam);
}
setArea(ar);
raf = requestAnimationFrame(frame);

return {
  setArea, update,
  setView: (name) => { if (AREA[ar]) setV(viewOf(name)); },
  dispose() {
    disposed = true; cancelAnimationFrame(raf);
    cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove);
    cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp); cv.removeEventListener('wheel', onWheel);
    if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
    overlay.innerHTML = '';
    R.dispose();
  },
};
}
