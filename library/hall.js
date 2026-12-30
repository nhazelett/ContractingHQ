/* The 3D hall. Everything is built from code: no model files, no image files.
   Units are metres. The hall runs from the door at z=DOOR to z=-18, then opens into the Graduate Wing to z=-28. */
window.Hall=function(canvas,env){
const T=window.THREE,{L,all,topic,who,calm}=env,W=4.4,WW=7,END=-28,JOIN=-17.8,PAIRS=Math.ceil(L.topics.length/2),D=(PAIRS-4)*4.3,DOOR=5+D,small=env.touch(),Q=small?.6:1;
const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const S=new T.Scene();S.background=new T.Color('#0a1512');S.fog=new T.Fog('#10201b',16,52+D);
const cam=new T.PerspectiveCamera(58,1,.05,90);cam.rotation.order='YXZ';S.add(cam);
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647, pick=a=>a[rnd()*a.length|0], ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;

/* ---------- painted textures ---------- */
function paint(w,h,fn,rx,ry,q=Q){const c=document.createElement('canvas');c.width=Math.round(w*q);c.height=Math.round(h*q);const g=c.getContext('2d');g.scale(q,q);fn(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=small?4:8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return t}
const woodT=paint(512,512,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<420;i++){const x=rnd()*w;g.strokeStyle=`rgba(${60+rnd()*50|0},30,10,${.05+rnd()*.13})`;g.lineWidth=.5+rnd()*2.4;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+rnd()*22-11,h*.3,x+rnd()*22-11,h*.7,x,h);g.stroke()}},1,1);
const floorT=paint(1024,1024,(g,w)=>{g.fillStyle='#2b1a0f';g.fillRect(0,0,w,w);const s=128,l=512;/* herringbone */
  for(let i=-10;i<18;i++)for(let j=-6;j<12;j++)for(const v of[0,1]){g.save();g.translate(i*s+j*l/2*0+ (j%2)*0,0);g.translate(0,0);const x=i*s,y=i*s+j*l*2;g.translate(v?x+s:x-0,v?y:y);g.fillStyle=`hsl(${22+rnd()*8},${38+rnd()*12}%,${17+rnd()*9}%)`;const a=v?[0,0,l,s]:[0,0,s,l];g.fillRect(a[0]+2,a[1]+2,a[2]-4,a[3]-4);g.globalAlpha=.13;g.fillStyle='#000';for(let k=0;k<7;k++)v?g.fillRect(4,rnd()*s,l-8,1.5):g.fillRect(rnd()*s,4,1.5,l-8);g.restore()}},1,1);
const wallT=paint(256,256,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,0,w,w);g.strokeStyle='#cfe0d8';g.fillStyle='#dce9e3';g.lineWidth=3;for(const[x,y]of[[64,64],[192,192],[64,320],[192,-64],[-64,192],[320,64]]){g.save();g.translate(x,y);for(let k=0;k<4;k++){g.rotate(Math.PI/2);g.beginPath();g.ellipse(0,-30,11,26,0,0,7);g.fill();g.stroke()}g.beginPath();g.arc(0,0,9,0,7);g.fill();g.restore()}},1,1);
const vaultT=paint(256,256,(g,w)=>{g.fillStyle='#d8ccb0';g.fillRect(0,0,w,w);for(const[p,c]of[[14,'#9c8a66'],[22,'#c3b490'],[44,'#a8966f'],[52,'#224a3e']]){g.fillStyle=c;g.fillRect(p,p,w-2*p,w-2*p)}g.fillStyle='#d9b55c';g.translate(w/2,w/2);for(let k=0;k<8;k++){g.rotate(Math.PI/4);g.beginPath();g.ellipse(0,-26,8,22,0,0,7);g.fill()}g.beginPath();g.arc(0,0,11,0,7);g.fill()},1,1);
const rugT=paint(256,1024,(g,w,h)=>{g.fillStyle='#74202a';g.fillRect(0,0,w,h);g.fillStyle='#c9a25a';for(const x of[14,30,w-20,w-36])g.fillRect(x,0,5,h);g.strokeStyle='#d8b878';g.lineWidth=4;for(let y=64;y<h;y+=128){g.beginPath();g.moveTo(w/2,y-52);g.lineTo(w/2+50,y);g.lineTo(w/2,y+52);g.lineTo(w/2-50,y);g.closePath();g.stroke();g.fillStyle='#184438';g.fill();g.fillStyle='#d8b878';g.beginPath();g.arc(w/2,y,11,0,7);g.fill()}for(let i=0;i<5000;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,2,1)}},1,5);
const glowT=paint(128,128,(g,w)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,235,190,1)');r.addColorStop(.25,'rgba(255,200,120,.35)');r.addColorStop(1,'rgba(255,170,80,0)');g.fillStyle=r;g.fillRect(0,0,w,w)});
const skyT=paint(1024,1024,(g,w)=>{const r=g.createLinearGradient(0,0,0,w);r.addColorStop(0,'#0c2148');r.addColorStop(1,'#3f7391');g.fillStyle=r;g.fillRect(0,0,w,w);for(let i=0;i<260;i++){g.fillStyle=`rgba(255,255,255,${rnd()})`;const s=1+rnd()*3;g.fillRect(rnd()*w,rnd()*w*.8,s,s)}const m=g.createRadialGradient(600,400,90,600,400,420);m.addColorStop(0,'rgba(240,250,255,.85)');m.addColorStop(1,'rgba(200,230,255,0)');g.fillStyle=m;g.fillRect(0,0,w,w);g.fillStyle='#fffdf2';g.beginPath();g.arc(600,400,118,0,7);g.fill();g.fillStyle='#e2e2d2';for(const[x,y,q]of[[560,360,24],[640,420,34],[590,460,15],[650,345,13]]){g.beginPath();g.arc(x,y,q,0,7);g.fill()}});

/* ---------- batched boxes: one mesh per material ---------- */
class Batch{constructor(mat){this.m=mat;this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
 box(M,x,y,z,sx,sy,sz,col='#fff',faces='xXyYzZ',uvs=1){const C=new T.Color(col),h=[sx/2,sy/2,sz/2],F={x:[0,-1],X:[0,1],y:[1,-1],Y:[1,1],z:[2,-1],Z:[2,1]};
  for(const k of faces){const[a,s]=F[k],b=(a+1)%3,c=(a+2)%3,v0=this.p.length/3;for(const[q,r]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=[0,0,0],n=[0,0,0];v[a]=s*h[a];v[b]=q*s*h[b];v[c]=r*h[c];n[a]=s;const P=new T.Vector3(v[0]+x,v[1]+y,v[2]+z).applyMatrix4(M),N=new T.Vector3(...n).transformDirection(M);this.p.push(P.x,P.y,P.z);this.n.push(N.x,N.y,N.z);
    const len=a===1?[v[2],v[0]]:a===0?[v[2],v[1]]:[v[0],v[1]];uvs==='unit'?this.u.push(len[0]/(a===0?sz:sx)+.5,a===1?.02:len[1]/sy+.5):this.u.push(len[0]*uvs+x,len[1]*uvs*.4+y);this.c.push(C.r,C.g,C.b)}this.i.push(v0,v0+1,v0+2,v0,v0+2,v0+3)}}
 done(cast=true){const g=new T.BufferGeometry();for(const[k,a,s]of[['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,s));g.setIndex(this.i);const m=new T.Mesh(g,this.m);m.castShadow=cast;m.receiveShadow=true;S.add(m);return m}}
const std=(o)=>new T.MeshStandardMaterial(o), I=new T.Matrix4();
const wood=new Batch(std({map:woodT,vertexColors:true,roughness:.55})),brassM=std({color:'#c79a45',metalness:.75,roughness:.35,emissive:'#4a3008',emissiveIntensity:.5}),brass=new Batch(brassM);
const spineT=paint(64,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);const s=g.createLinearGradient(0,0,w,0);s.addColorStop(0,'rgba(0,0,0,.55)');s.addColorStop(.3,'rgba(0,0,0,0)');s.addColorStop(.7,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=s;g.fillRect(0,0,w,h);g.fillStyle='rgba(60,40,10,.6)';for(const y of[22,30,70,190,226,234])g.fillRect(0,y,w,3);g.fillStyle='rgba(255,225,150,.55)';for(const y of[26,73,193,230])g.fillRect(0,y,w,2)});
const filler=new Batch(std({map:spineT,vertexColors:true,roughness:.8}));
const WAL='#6a4a34',DARK='#3f2b1f',CLOTH=['#5b2a26','#2d4a40','#2c3a55','#6b4a22','#46303f','#3e4427','#70543a','#28424a','#4d2222','#77643f'];

/* ---------- architecture ---------- */
const wallM=std({map:wallT,color:'#33594d',roughness:.9,side:T.DoubleSide});
function plane(w,h,mat,x,y,z,ry=0,rx=0,ru,rv){const g=new T.PlaneGeometry(w,h);if(ru){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*ru,u.getY(i)*rv)}const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');m.receiveShadow=true;S.add(m);return m}
for(const t of[wallT,floorT,vaultT,woodT]){t.wrapS=t.wrapT=T.RepeatWrapping}
const floorM=std({map:floorT,roughness:.32,metalness:.05});plane(16,36+D,floorM,0,0,-11.5+D/2,0,-Math.PI/2,6,13*(36+D)/36);
const HL=DOOR-JOIN,HM=(DOOR+JOIN)/2,WL=JOIN-END,WM=(JOIN+END)/2,HT=4.5,WT=5.2;
for(const s of[-1,1]){plane(HL,HT,wallM,s*W,HT/2,HM,-s*Math.PI/2,0,HL/1.1,HT/1.1).castShadow=true;plane(WL,WT,wallM,s*WW,WT/2,WM,-s*Math.PI/2,0,WL/1.1,WT/1.1).castShadow=true}
const vaultM=new T.MeshStandardMaterial({map:vaultT,roughness:.95,side:T.DoubleSide,emissive:'#33291a',emissiveIntensity:.35});
function vault(r,len,y,z,u,v){const g=new T.CylinderGeometry(r,r,len,40,1,true,-Math.PI/2,Math.PI),a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*u,a.getY(i)*v);const m=new T.Mesh(g,vaultM);m.rotation.x=-Math.PI/2;m.position.set(0,y,z);m.castShadow=true;S.add(m)}
vault(W,HL,HT,HM,9,Math.round(15*HL/22.8));vault(WW,WL,WT,WM,13,6);
const flat=(pts,holes,z)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));s.holes=holes;const g=new T.ShapeGeometry(s,48),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/1.1,u.getY(i)/1.1);const m=new T.Mesh(g,wallM);m.position.z=z;m.castShadow=m.receiveShadow=true;S.add(m)};
const rect=[[-7.2,0],[7.2,0],[7.2,12.6],[-7.2,12.6]],arch=new T.Path();arch.moveTo(-W,0);arch.lineTo(-W,HT);arch.absarc(0,HT,W,Math.PI,0,true);arch.lineTo(W,0);arch.closePath();
const WY=7.35,WR=2.35,oc=new T.Path();oc.absarc(0,WY,WR,0,Math.PI*2);
flat(rect,[arch],JOIN);flat(rect,[oc],END);flat(rect,[],DOOR);
/* great window */
const sky=new T.Mesh(new T.CircleGeometry(3,48),new T.MeshBasicMaterial({map:skyT,fog:false}));sky.position.set(0,WY,END-.5);S.add(sky);
const ring=(r,t,x,y,z,m=brassM,rx=0)=>{const o=new T.Mesh(new T.TorusGeometry(r,t,10,56),m);o.position.set(x,y,z);o.rotation.x=rx;S.add(o);return o};
const frameM=std({color:'#d8ccb0',roughness:.7});ring(WR,.17,0,WY,END+.03,frameM);const lead=std({color:'#1a1712',roughness:.6});ring(.62,.045,0,WY,END,lead).castShadow=true;ring(1.5,.035,0,WY,END,lead).castShadow=true;
for(let i=0;i<8;i++){const b=new T.Mesh(new T.BoxGeometry(.06,WR-.62,.06),lead);const a=i*Math.PI/4;b.position.set(Math.sin(a)*(WR+.62)/2,WY+Math.cos(a)*(WR+.62)/2,END);b.rotation.z=-a;b.castShadow=true;S.add(b)}
/* arch trim, cornices, ribs */
for(const z of[DOOR-.05,JOIN+.03]){const o=new T.Mesh(new T.TorusGeometry(W-.03,.13,8,48,Math.PI),frameM);o.position.set(0,HT,z);S.add(o)}
const stone=new Batch(std({color:'#cfc3a6',roughness:.85,vertexColors:true}));
for(const s of[-1,1]){stone.box(I,s*(W-.08),HT,HM,.2,.22,HL);stone.box(I,s*(WW-.08),WT,WM,.2,.24,WL);wood.box(I,s*(W-.03),.11,HM,.08,.22,HL,DARK);stone.box(I,s*(W-.02),HT/2,JOIN+.05,.3,HT,.22)}
stone.box(I,0,4.78,END+.08,2*WW,.16,.2);
const BZ=[],PZ=[];for(let i=0;i<PAIRS;i++){BZ.push(-15.5+(PAIRS-1-i)*4.3);PZ.push(-13.35+(PAIRS-1-i)*4.3)}
for(const z of PZ){for(const s of[-1,1]){stone.box(I,s*(W-.09),HT/2,z,.2,HT,.36);stone.box(I,s*(W-.11),.2,z,.27,.4,.46);stone.box(I,s*(W-.11),HT-.22,z,.27,.2,.46)}const o=new T.Mesh(new T.TorusGeometry(W-.05,.1,8,40,Math.PI),frameM);o.position.set(0,HT,z);S.add(o)}
plane(1.9,HL+1.5,std({map:rugT,roughness:1}),0,.012,HM-.7,0,-Math.PI/2);
const round=new T.Mesh(new T.CircleGeometry(2.5,64),std({map:paint(1024,1024,(g,w)=>{const c=w/2;for(const[r,k]of[[512,'#74202a'],[480,'#c9a25a'],[466,'#74202a'],[400,'#d8b878'],[390,'#184438'],[250,'#d8b878'],[240,'#74202a']]){g.fillStyle=k;g.beginPath();g.arc(c,c,r,0,7);g.fill()}g.fillStyle='#d8b878';for(let k=0;k<24;k++){g.save();g.translate(c,c);g.rotate(k*Math.PI/12);g.beginPath();g.moveTo(0,-385);g.lineTo(26,-320);g.lineTo(0,-262);g.lineTo(-26,-320);g.fill();g.restore()}g.textAlign='center';g.font='150px "Libre Caslon Display",serif';g.fillText('KTHQ',c,c+52)}),roughness:1}));round.rotation.x=-Math.PI/2;round.position.set(0,.02,-22.4);round.receiveShadow=true;S.add(round);

/* ---------- lamps ---------- */
S.add(new T.HemisphereLight('#a9c4c0','#54331c',1.05));
const bulbM=new T.MeshBasicMaterial({color:'#ffe9bd'}),glowM=new T.SpriteMaterial({map:glowT,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.55});
const glow=(x,y,z,s)=>{const o=new T.Sprite(glowM);o.position.set(x,y,z);o.scale.setScalar(s);S.add(o)};
const bulbs=[];
function chandelier(z,y,r,power){ring(r,.03,0,y,z,brassM,Math.PI/2);ring(r*.5,.02,0,y+.3,z,brassM,Math.PI/2);brass.box(I,0,(y+HT+W)/2,z,.03,HT+W-y,.03);for(let k=0;k<4;k++){const M=new T.Matrix4().makeRotationY(k*Math.PI/4).setPosition(0,y,z);brass.box(M,0,0,0,2*r,.02,.02)}for(let k=0;k<8;k++){const a=k*Math.PI/4;bulbs.push([Math.cos(a)*r,y+.1,z+Math.sin(a)*r])}glow(0,y+.1,z,r*4.6);const l=new T.PointLight('#ffc98a',power,17,1.7);l.position.set(0,y-.25,z);S.add(l)}
for(let i=0;i<3;i++)chandelier(1.8+D-i*(12.7+D)/2,4.1,.62,38+D*2);chandelier(-22.4,5.1,1.15,75);
for(const z of PZ)for(const s of[-1,1]){const x=s*(W-.34);bulbs.push([x,2.75,z]);brass.box(I,s*(W-.25),2.6,z,.2,.03,.03);brass.box(I,x,2.65,z,.05,.12,.05);glow(x,2.75,z,.95)}
const bm=new T.InstancedMesh(new T.SphereGeometry(.055,12,10),bulbM,bulbs.length);bulbs.forEach((b,i)=>bm.setMatrixAt(i,new T.Matrix4().setPosition(...b)));S.add(bm);
const moon=new T.DirectionalLight('#a9cfff',2.6);moon.position.set(1.5,18,-46);moon.target.position.set(0,0,-20.5);moon.castShadow=true;moon.shadow.mapSize.setScalar(small?1024:2048);Object.assign(moon.shadow.camera,{left:-10,right:10,top:12,bottom:-12,near:4,far:60});moon.shadow.bias=-.0008;moon.shadow.normalBias=.03;S.add(moon,moon.target);
/* shaft of moonlight */
{const g=new T.CylinderGeometry(WR*.93,WR*1.05,1,40,1,true),p=g.attributes.position,d=new T.Vector3(-1.5,-18,25.5).normalize(),len=WY/-d.y;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getZ(i),k=p.getY(i)>0?0:1;p.setXYZ(i,x+d.x*len*k,WY+y+d.y*len*k,END+.05+d.z*len*k)}
const t=paint(4,128,(c,w,h)=>{const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,'#7fa8c8');q.addColorStop(1,'#000');c.fillStyle=q;c.fillRect(0,0,w,h)});const m=new T.Mesh(g,new T.MeshBasicMaterial({map:t,blending:T.AdditiveBlending,transparent:true,opacity:.17,depthWrite:false,side:T.DoubleSide,fog:false}));S.add(m)}
const dustN=420,dust=new T.BufferGeometry(),dp=new Float32Array(dustN*3);for(let i=0;i<dustN;i++){const w=i<230;dp.set([(rnd()-.5)*(w?6:7),rnd()*(w?6:4),w?END+rnd()*9:JOIN+rnd()*(DOOR-JOIN-.8)],i*3)}dust.setAttribute('position',new T.BufferAttribute(dp,3));
S.add(new T.Points(dust,new T.PointsMaterial({color:'#ffe9c4',size:.022,transparent:true,opacity:.55,depthWrite:false,map:glowT,blending:T.AdditiveBlending})));

/* ---------- book faces ---------- */
const dim=(hex,k)=>'#'+new T.Color(hex).multiplyScalar(k).getHexString();
function wrapText(g,text,max){const out=[];let l='';for(const w of text.split(' ')){const n=l?l+' '+w:w;if(l&&g.measureText(n).width>max){out.push(l);l=w}else l=n}out.push(l);return out}
const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
function cover(b,q){return paint(480,660,(g,w,h)=>{const hue=b.thesis?'#1d2f4d':topic(b.topic).hue,k=hash(b.id),gold='#e5c273';g.fillStyle=hue;g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=`rgba(${rnd()>.5?'255,255,255':'0,0,0'},.05)`;g.fillRect(rnd()*w,rnd()*h,3,1)}
  g.save();g.beginPath();g.rect(26,330,w-52,h-356);g.clip();g.strokeStyle=gold;g.lineWidth=3;g.globalAlpha=.8;const cx=w/2,cy=490;
  switch(b.thesis?9:k%6){case 0:for(let r=20;r<330;r+=22){g.beginPath();g.arc(cx,h-20,r,Math.PI,0);g.stroke()}break;
   case 1:for(let a=0;a<48;a++){g.beginPath();g.moveTo(cx+30*Math.cos(a*.131),cy+30*Math.sin(a*.131));g.lineTo(cx+400*Math.cos(a*.131),cy+400*Math.sin(a*.131));g.stroke()}break;
   case 2:for(let x=-8;x<12;x++)for(let y=0;y<9;y++){g.beginPath();g.arc(x*48+(y%2)*24,340+y*42,24,Math.PI,0);g.stroke()}break;
   case 3:for(let i=0;i<9;i++)g.strokeRect(cx-190+i*21,340+i*16,380-i*42,300-i*32);break;
   case 4:for(let i=-20;i<30;i++){g.beginPath();g.moveTo(i*30,330);g.lineTo(i*30+330,660);g.moveTo(i*30,330);g.lineTo(i*30-330,660);g.stroke()}break;
   case 5:for(let i=0;i<12;i++){g.beginPath();for(let x=0;x<=w;x+=8)g.lineTo(x,350+i*28+Math.sin(x/42+i*.7)*13);g.stroke()}break;
   default:for(let s=-1;s<2;s+=2)for(let i=0;i<8;i++){g.beginPath();g.ellipse(cx+s*(60+Math.sin(i/7*3)*46),600-i*30,10,26,s*(.9-i*.16),0,7);g.fillStyle=gold;g.fill()}}
  g.restore();g.strokeStyle=gold;g.lineWidth=4;g.strokeRect(16,16,w-32,h-32);g.lineWidth=1.5;g.strokeRect(25,25,w-50,h-50);
  g.fillStyle='#fbf0d2';g.textAlign='center';g.textBaseline='top';let s=54,ls;do{g.font=`${s}px "Libre Caslon Display",Georgia,serif`;ls=wrapText(g,b.t,w-84);s-=3}while((ls.length*s*1.1>215||ls.some(l=>g.measureText(l).width>w-70))&&s>20);s+=3;ls.forEach((l,i)=>g.fillText(l,cx,46+i*s*1.08));
  g.fillStyle=gold;g.font='600 21px "Libre Franklin",sans-serif';wrapText(g,who(b),w-90).slice(0,2).forEach((l,i)=>g.fillText(l,cx,278+i*24))},0,0,q)}
function spine(b,w,h){const pw=Math.round(w*1400),ph=Math.round(h*1400);return paint(pw+16,ph,(g)=>{const base=['#1d2f4d','#223a5c','#5c1f29','#1f4438','#54401f'][hash(topic(b.topic).id)%5];g.fillStyle=base;g.fillRect(0,0,pw,ph);const s=g.createLinearGradient(0,0,pw,0);s.addColorStop(0,'rgba(0,0,0,.5)');s.addColorStop(.25,'rgba(255,255,255,.07)');s.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=s;g.fillRect(0,0,pw,ph);g.clearRect(pw,0,16,ph);g.fillStyle=base;g.fillRect(pw,0,16,ph/2);g.fillStyle='#efe4c8';g.fillRect(pw,ph/2,16,ph/2);
  g.fillStyle='#e5c273';for(const y of[10,16,ph-52,ph-12])g.fillRect(0,y,pw,2.5);
  g.save();g.translate(pw/2,(ph-36)/2);g.rotate(Math.PI/2);g.fillStyle='#f3ecd9';g.fillRect(-(ph-92)/2,-pw/2+9,ph-92,pw-18);g.fillStyle='#231a12';g.textAlign='center';g.textBaseline='middle';const mx=ph-112,my=pw-26;let z=34,ls,al=who(b);do{z--;g.font=`600 ${z}px "Libre Franklin",sans-serif`;ls=wrapText(g,b.t,mx)}while((ls.length+1.1)*z*1.12>my&&z>9);const tot=(ls.length+1.1)*z*1.12;ls.forEach((l,i)=>g.fillText(l,0,-tot/2+z*.6+i*z*1.12));g.fillStyle='#8e2430';let az=z;do{g.font=`700 ${az}px "Libre Franklin",sans-serif`;az--}while(g.measureText(al).width>mx&&az>9);g.fillText(al,0,tot/2-z*.5);g.restore();
  g.fillStyle='#e5c273';g.textAlign='center';g.font=`700 ${Math.min(24,pw/5)}px "Libre Franklin",sans-serif`;g.fillText(b.d.slice(0,4),pw/2,ph-23)})}
const paperM=std({color:'#efe4c8',roughness:1});

/* ---------- shelves ---------- */
const live=[],byId=new Map(),BW=3.5;
function shelfFill(M,x0,x1,y,h){let x=x0;while(x<x1-.03){const w=.026+rnd()*.04,bh=h*(.68+rnd()*.24),d=.2+rnd()*.05;if(x+w>x1)break;if(rnd()<.035){x+=.06+rnd()*.12;continue}filler.box(M,x+w/2,y+bh/2,.13+d/2-.02+rnd()*.015,w-.002,bh,d,dim(pick(CLOTH),.75+rnd()*.7),'xXYZ','unit');x+=w}}
function bay(M,rows,sign,ledge){const h=4.0,w=BW,d=.46;
  wood.box(M,0,h/2,.03,w,h,.05,DARK);for(const s of[-1,1]){wood.box(M,s*(w/2-.05),h/2,d/2,.1,h,d,WAL);wood.box(M,s*(w/2-.05),h/2,d+.015,.055,h-.5,.03,'#80593d')}
  wood.box(M,0,.34,d/2+.05,w,.68,d+.1,WAL);wood.box(M,0,.7,d/2+.07,w+.05,.05,d+.16,'#80593d');for(let i=0;i<4;i++){const x=(i-1.5)*(w/4);wood.box(M,x,.35,d+.11,w/4-.1,.48,.02,'#745039');brass.box(M,x+.28,.36,d+.13,.03,.03,.02)}
  wood.box(M,0,h-.17,d/2+.03,w+.06,.34,d+.06,WAL);wood.box(M,0,h+.03,d/2+.07,w+.18,.08,d+.18,'#80593d');
  for(const r of rows)if(r.y>.73)wood.box(M,0,r.y-.02,d/2,w-.18,.035,d-.02,WAL);
  for(const r of rows)if(!r.live)shelfFill(M,-w/2+.12,w/2-.12,r.y,r.h);
  if(sign){const t=paint(1024,112,(g,W2,H)=>{g.fillStyle='#17392f';g.fillRect(0,0,W2,H);g.strokeStyle='#e5c273';g.lineWidth=4;g.strokeRect(7,7,W2-14,H-14);g.fillStyle='#f6e6bd';g.textAlign='center';g.textBaseline='middle';g.font='70px "Libre Caslon Display",Georgia,serif';g.fillText(sign,W2/2,H/2+4)});const m=new T.Mesh(new T.PlaneGeometry(2.6,.285),std({map:t,roughness:.6,emissive:'#fff',emissiveMap:t,emissiveIntensity:.45}));m.applyMatrix4(new T.Matrix4().multiplyMatrices(M,new T.Matrix4().makeTranslation(0,h-.17,d+.075)));S.add(m)}}
function add(b,M,x,y,z,w,h,d,face){const g=new T.BoxGeometry(w,h,d),tex=face?cover(b,small?.45:.75):spine(b,w,h);if(!face){/* one texture per thesis: spine on the left, cloth and paper swatches on the right, so each book is one draw call */const u=g.attributes.uv,pw=Math.round(w*1400),W1=pw+16;for(let i=0;i<24;i++){const f=i>>2;if(f===4)u.setX(i,u.getX(i)*pw/W1);else u.setXY(i,(pw+8)/W1,f===2||f===3?.2:.8)}g.clearGroups()}const side=std({color:b.thesis?'#1d2f4d':topic(b.topic).hue,roughness:.7}),mm=face?[paperM,side,paperM,paperM,std({map:tex,roughness:.6,emissive:'#fff',emissiveMap:tex,emissiveIntensity:.28}),side]:std({map:tex,roughness:.65,emissive:'#fff',emissiveMap:tex,emissiveIntensity:.18});const m=new T.Mesh(g,mm);const base=new T.Matrix4().multiplyMatrices(M,new T.Matrix4().makeTranslation(x,y+h/2,z));if(face)base.multiply(new T.Matrix4().makeRotationX(-.1));base.decompose(m.position,m.quaternion,m.scale);m.receiveShadow=true;m.userData={b,home:m.position.clone(),out:new T.Vector3(0,0,1).applyQuaternion(m.quaternion),k:0,want:0,face};S.add(m);live.push(m);byId.set(b.id,m)}
const bays=[],bayHit=(M,id)=>{const m=new T.Mesh(new T.BoxGeometry(BW,4,.6),new T.MeshBasicMaterial({visible:false}));m.applyMatrix4(new T.Matrix4().multiplyMatrices(M,new T.Matrix4().makeTranslation(0,2,.3)));m.userData={bay:id};S.add(m);m.updateMatrixWorld();bays.push(m)};
const at=(x,z,ry)=>new T.Matrix4().makeRotationY(ry).setPosition(x,0,z), stops=[];
L.topics.forEach((t,i)=>{const s=i%2?1:-1,z=BZ[i>>1],M=at(s*W,z,-s*Math.PI/2);
  /* books face out, up to six to a ledge and three ledges to a bay; more than eighteen and they overlap */
  const bs=L.books.filter(b=>b.topic===t.id),n=Math.min(3,Math.ceil(bs.length/6)),per=Math.ceil(bs.length/n),top=[1.13,1.89,2.65][n-1]+.77,spare=n===1?4:n===2?2:0;
  bay(M,[{y:.735,h:.36},...[1.13,1.89,2.65].slice(0,n).map(y=>({y,h:.74,live:1})),...Array.from({length:spare},(_,k)=>({y:top+k*.44,h:.4}))],t.name);
  for(let r=0;r<n;r++){const row=bs.slice(r*per,(r+1)*per);row.forEach((b,j)=>add(b,M,(j-(row.length-1)/2)*Math.min((BW-.28)/row.length,.68),[1.895,1.135,2.655][n===1?1:r],.3,.47,.646,.06,true))}
  bayHit(M,t.id);stops.push({id:t.id,name:t.name,line:t.line,p:[s*(W-[2.65,2.95,3.95][n-1]),1.58,z],yaw:-s*Math.PI/2,pitch:[-.17,-.06,.06][n-1],ladder:[s,z],bay:M,eye:[1.45,1.78,2.4][n-1],books:bs})});
/* Graduate Wing: newest theses nearest the middle, two rows a bay */
const wingBays=[at(0,END,0),at(-4.35,END,0),at(4.35,END,0),at(-WW,-24.6,Math.PI/2),at(WW,-24.6,-Math.PI/2),at(-WW,-20.4,Math.PI/2),at(WW,-20.4,-Math.PI/2)];
const th=[...L.theses].sort((a,b)=>b.d<a.d?-1:1),full=(BW-.3),lw=Math.max(.07,Math.min(.165,full*3*3/th.length)),per=Math.min(Math.ceil(th.length/(lw<.16?14:6)),Math.floor(full/lw));
const wingStops=[];wingBays.forEach((M,i)=>{const mine=[0,1].map(r=>th.slice((i*2+r)*per,(i*2+r+1)*per)),yrs=mine.flat().map(b=>+b.d.slice(0,4)),span=yrs.length?(Math.max(...yrs)===Math.min(...yrs)?`${yrs[0]}`:`${Math.min(...yrs)}–${Math.max(...yrs)}`):'',sign=span?`Theses ${span}`:'Reserved for more theses';if(span){const v=new T.Vector3(0,1.58,2.15).applyMatrix4(M),e=M.elements;bayHit(M,'wing'+i);wingStops.push({id:'wing'+i,wing:1,name:span,line:'Theses in this bay, newest first',p:v.toArray(),yaw:Math.atan2(e[8],e[10]),pitch:-.08,bay:M,eye:1.62,books:mine.flat()})}
  bay(M,[{y:.735,h:.38},{y:1.17,h:.46,live:mine[0].length},{y:1.67,h:.46,live:mine[1].length},{y:2.17,h:.44},{y:2.65,h:.44},{y:3.13,h:.46}],sign);
  mine.forEach((bs,r)=>{if(!bs.length)return;const y=r?1.675:1.175,w=bs.length*(lw+.006);bs.forEach((b,j)=>add(b,M,-w/2+(j+.5)*(lw+.006),y,.3,lw,.4,.24,false));shelfFill(M,-BW/2+.12,-w/2-.01,y,.44);shelfFill(M,w/2+.01,BW/2-.12,y,.44)})});

/* ---------- furniture ---------- */
/* front desk */
const DK=at(-2.35,.9+D,.55);wood.box(DK,0,.5,0,2.1,1,.7,WAL);wood.box(DK,0,1.03,0,2.3,.06,.86,'#80593d');for(let i=0;i<3;i++)wood.box(DK,(i-1)*.66,.52,.36,.55,.7,.03,'#80593d');
const things=[],hit=(k,g,M,x,y,z,label)=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({visible:false}));m.applyMatrix4(new T.Matrix4().multiplyMatrices(M,new T.Matrix4().makeTranslation(x,y,z)));m.userData={k,label};S.add(m);things.push(m);return m};
const put=(o,M,x,y,z)=>{o.applyMatrix4(new T.Matrix4().multiplyMatrices(M,new T.Matrix4().makeTranslation(x,y,z)));S.add(o);return o};
const bell=new T.Group();bell.add(new T.Mesh(new T.SphereGeometry(.09,24,12,0,7,0,Math.PI/2),brassM),new T.Mesh(new T.CylinderGeometry(.1,.11,.025,24),lead));const nub=new T.Mesh(new T.SphereGeometry(.018,10,8),brassM);nub.position.y=.1;bell.add(nub);put(bell,DK,.62,1.08,.12);hit('bell',new T.BoxGeometry(.3,.26,.3),DK,.62,1.15,.12,['Ring the bell','The librarian picks something for you']);
/* Ollie's tank */
const tank=new T.Group(),glass=new T.MeshPhysicalMaterial({color:'#bfeaf0',transparent:true,opacity:.16,roughness:.05,depthWrite:false});const wb=new T.Mesh(new T.BoxGeometry(.78,.44,.36),new T.MeshBasicMaterial({color:'#2f93a0',transparent:true,opacity:.3,depthWrite:false}));wb.position.y=.24;const gb=new T.Mesh(new T.BoxGeometry(.82,.52,.4),glass);gb.position.y=.27;const sand=new T.Mesh(new T.BoxGeometry(.78,.05,.36),std({color:'#e2c993',roughness:1}));sand.position.y=.03;tank.add(sand,wb,gb);for(const y of[.005,.53]){const e=new T.Mesh(new T.BoxGeometry(.85,.025,.43),brassM);e.position.y=y;tank.add(e)}
for(let i=0;i<7;i++){const p=new T.Mesh(new T.ConeGeometry(.016,.16+rnd()*.16,5),std({color:'#4a9a58',roughness:.9}));p.position.set((i<4?-.33:.27)+rnd()*.1,.13,-.1+rnd()*.1);tank.add(p)}
const ol=new T.Group(),pink=std({color:'#f7a9b8',roughness:.6,emissive:'#a34b62',emissiveIntensity:.35}),frill=std({color:'#d9486b',roughness:.7,emissive:'#7a1833',emissiveIntensity:.4}),blk=new T.MeshBasicMaterial({color:'#1b1116'});const ob=(g,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);ol.add(o);return o},sp=new T.SphereGeometry(.05,20,14);
ob(sp,pink,0,0,0,1.9,.85,.95);ob(sp,pink,.11,.018,0,1.15,.95,1.2);const tail=ob(new T.ConeGeometry(.036,.17,12),pink,-.15,.005,0,1,1,.4);tail.rotation.z=Math.PI/2;for(const s of[-1,1]){ob(new T.SphereGeometry(.0085,8,8),blk,.145,.035,s*.036);for(let i=0;i<3;i++){const f=ob(new T.ConeGeometry(.009,.07,6),frill,.075-i*.012,.055-i*.012,s*(.066+i*.005));f.rotation.x=s*(.65+i*.5)}for(const x of[.05,-.05]){const l=ob(new T.CapsuleGeometry(.008,.035,4,8),pink,x,-.036,s*.045);l.rotation.x=-s*.7}}
const smile=new T.Mesh(new T.TorusGeometry(.017,.0028,6,14,Math.PI),blk);smile.position.set(.167,.012,0);smile.rotation.set(Math.PI,Math.PI/2,0);ol.add(smile);ol.scale.setScalar(1.3);ol.position.set(0,.22,.02);tank.add(ol);put(tank,DK,-.55,1.06,0);const tl=new T.PointLight('#7fe6ee',1.6,3,1.6);put(tl,DK,-.55,1.75,.25);const olHit=hit('ollie',new T.BoxGeometry(.86,.55,.44),DK,-.55,1.33,0,['Ollie','Library axolotl. Not a warranted contracting officer.']);
/* card catalogue */
const CC=at(W-.02,2.2+D,-Math.PI/2);wood.box(CC,0,.72,.28,1.7,1.25,.5,WAL);wood.box(CC,0,1.37,.28,1.8,.06,.58,'#80593d');wood.box(CC,0,.05,.28,1.7,.1,.46,DARK);for(let r=0;r<6;r++)for(let c=0;c<8;c++){const x=(c-3.5)*.205,y=.24+r*.19;wood.box(CC,x,y,.54,.185,.165,.02,'#83593b');brass.box(CC,x,y-.03,.555,.03,.015,.02);stone.box(CC,x,y+.03,.552,.08,.045,.006,'#fff')}
hit('cards',new T.BoxGeometry(1.75,1.3,.6),CC,0,.75,.3,['Card catalogue','Search every book in the library']);
/* globe */
const gl=new T.Group(),ball=new T.Mesh(new T.SphereGeometry(.27,32,20),std({roughness:.5,map:paint(512,256,(g,w,h)=>{g.fillStyle='#3f7f86';g.fillRect(0,0,w,h);g.fillStyle='#d9c48c';for(let i=0;i<16;i++){const x=rnd()*w,y=50+rnd()*150;for(let k=0;k<14;k++){g.beginPath();g.ellipse(x+rnd()*54-27,y+rnd()*44-22,6+rnd()*17,5+rnd()*12,rnd()*3,0,7);g.fill()}}g.strokeStyle='#ffffff44';for(let i=0;i<12;i++){g.strokeRect(i*w/12,0,0,h);g.strokeRect(0,i*h/8,w,0)}})}));gl.add(ball);const mer=new T.Mesh(new T.TorusGeometry(.31,.012,8,40),brassM);gl.add(mer);gl.rotation.z=.35;put(gl,at(-3.5,3.4+D,0),0,1.12,0);wood.box(at(-3.5,3.4+D,0),0,.4,0,.09,.8,.09,WAL);wood.box(at(-3.5,3.4+D,.4),0,.04,0,.5,.07,.5,WAL);
/* reading tables in the wing */
const lampG=new T.CylinderGeometry(.05,.11,.09,20,1,true),lampM=new T.MeshStandardMaterial({color:'#1f8a5c',emissive:'#1f9a62',emissiveIntensity:.9,side:T.DoubleSide,roughness:.3});
for(const s of[-1,1]){const M=at(s*2.9,-22.4,0);wood.box(M,0,.74,0,1,.06,2.6,'#80593d');for(const a of[-1,1])for(const c of[-1,1])wood.box(M,a*.42,.36,c*1.18,.08,.72,.08,WAL);for(const c of[-.65,.65]){brass.box(M,0,.95,c,.02,.36,.02);brass.box(M,0,.785,c,.16,.02,.16);const l=new T.Mesh(lampG,lampM);l.scale.set(1.2,1,2);put(l,M,0,1.15,c);const v=M.elements;glow(v[12],1.1,v[14]+c,.6)}
 for(let i=0;i<4;i++){const n=2+rnd()*3|0;for(let k=0;k<n;k++){const Q=new T.Matrix4().multiplyMatrices(M,at(-.28+.56*(i%2),(i>1?1:-1)*.2+(rnd()-.5)*.2,rnd()*.7-.35));wood.box(Q,0,.795+k*.05,0,.2,.045,.28,pick(CLOTH))}}
 for(const c of[-.7,.7])for(const a of[-1,1]){const Q=new T.Matrix4().multiplyMatrices(M,at(a*.85,c,a*Math.PI/2));wood.box(Q,0,.45,0,.44,.05,.42,'#5b2028');wood.box(Q,0,.74,.19,.44,.56,.045,WAL);for(const e of[-.19,.19])for(const f of[-.18,.18])wood.box(Q,e,.22,f,.045,.44,.045,WAL)}}
/* open book on a lectern */
{const M=at(0,-22.4,0);wood.box(M,0,.55,0,.12,1.1,.12,WAL);wood.box(M,0,.04,0,.5,.08,.5,WAL);const g=new T.Group(),bd=new T.Mesh(new T.BoxGeometry(.72,.04,.5),std({map:woodT,color:WAL}));g.add(bd);for(const s of[-1,1]){const p=new T.Mesh(new T.BoxGeometry(.31,.03,.42),paperM);p.position.set(s*.155,.04,0);p.rotation.z=s*.07;g.add(p)}const t=paint(620,420,(c,w,h)=>{c.fillStyle='#efe4c8';c.fillRect(0,0,w,h);c.fillStyle='#8e2430';c.textAlign='center';c.font='46px "Libre Caslon Display",serif';c.fillText('Find your',155,150);c.fillText('own name',155,205);c.fillStyle='#231a12';c.font='500 25px "Libre Franklin",sans-serif';['Did you write','one of these?','Search the','catalogue by','author.'].forEach((l,i)=>c.fillText(l,465,120+i*38))});const top=new T.Mesh(new T.PlaneGeometry(.61,.41),std({map:t,roughness:1}));top.rotation.x=-Math.PI/2;top.position.y=.072;g.add(top);g.rotation.x=.5;put(g,M,0,1.14,0);hit('cards',new T.BoxGeometry(.8,.5,.7),M,0,1.15,0,['Guest book','Search the theses by author'])}
/* rolling ladder: follows you from bay to bay */
const lad=new T.Group(),lm=std({map:woodT,color:'#a9713f',roughness:.6});for(const s of[-1,1]){const r=new T.Mesh(new T.BoxGeometry(.05,3.7,.06),lm);r.position.set(s*.22,1.8,0);lad.add(r)}for(let i=0;i<11;i++){const r=new T.Mesh(new T.BoxGeometry(.44,.035,.07),lm);r.position.y=.25+i*.32;lad.add(r)}const tilt=new T.Group();lad.rotation.x=-.17;lad.position.z=1.12;tilt.add(lad);S.add(tilt);let ladder={s:-1,z:BZ[0]+1.35,to:BZ[0]+1.35};
for(const s of[-1,1])brass.box(I,s*(W-.52),3.6,(BZ[0]+BZ.at(-1))/2,.03,.03,BZ[0]-BZ.at(-1)+BW);

wood.done();brass.done(false);stone.done();filler.done();
R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;

/* ---------- moving about ---------- */
const places=[{id:'desk',name:'Front desk',line:'Ring the bell for a recommendation, or say hello to Ollie',p:[.35,1.62,3.3+D],yaw:.32,pitch:-.06},...stops,{id:'wing',name:'Graduate Wing',line:`${L.theses.length} theses, each credited to the people who wrote it`,p:[0,1.75,-18.6],yaw:0,pitch:.13},...wingStops];
let yaw=0,pitch=.02,tween=null,on=true,intro=true,hero=null,busy=false,here='';cam.position.set(0,1.75,4.4+D);
const angle=(a,b)=>a+((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
/* On an upright phone, stand far enough back to see the whole shelf. */
function pose(p){if(!p.bay||cam.aspect>=1)return p;const d=Math.min(5,1.66/(Math.tan(cam.fov*Math.PI/360)*cam.aspect)+.35);return{...p,p:new T.Vector3(0,1.58,d).applyMatrix4(p.bay).toArray(),pitch:Math.atan2(p.eye-1.58,d)}}
function fly(q,ms){const p=pose(q);intro=false;here=p.id;env.onPlace(p);if(p.ladder){const[s,z]=p.ladder;if(s!==ladder.s){ladder.s=s;ladder.z=z+3.5}ladder.to=z+BW/2-.15}
  const from=cam.position.clone(),to=new T.Vector3(...p.p),d=from.distanceTo(to),y0=yaw,y1=angle(yaw,p.yaw),p0=pitch,mid=from.clone().lerp(to,.5);if(d>4&&Math.abs(to.z-from.z)>3)mid.x*=.15;
  return new Promise(ok=>{if(tween)tween.ok();if(calm){cam.position.copy(to);yaw=p.yaw;pitch=p.pitch;tween=null;return ok()}tween={t:0,d:ms||Math.min(3,.9+d*.13),ok,f:t=>{const e=ease(t);cam.position.copy(from).multiplyScalar((1-e)**2).addScaledVector(mid,2*e*(1-e)).addScaledVector(to,e*e);yaw=y0+(y1-y0)*e;pitch=p0+(p.pitch-p0)*e}}})}
const go=id=>{const p=places.find(x=>x.id===id);if(p)return fly(p)};
function bounds(v){const wing=v.z<JOIN-.4;v.x=Math.max(-(wing?6:3.4),Math.min(wing?6:3.4,v.x));if(v.z<JOIN+.8&&v.z>JOIN-.8)v.x=Math.max(-3.7,Math.min(3.7,v.x));v.z=Math.max(END+1.3,Math.min(4.5+D,v.z));if(wing){if(Math.hypot(v.x,v.z+22.4)<.7)v.x=(v.x<0?-1:1)*.75}}

/* ---------- pulling a book ---------- */
const run=(ms,f)=>new Promise(ok=>{if(calm){f(1);return ok()}anims.push({t:0,d:ms/1000,f,ok})}),anims=[];
async function pull(id){const m=byId.get(id);if(!m||busy)return;busy=true;if(hero)await putBack();const b=m.userData.b;const ws=m.userData.home,out=m.userData.out,dist=cam.position.distanceTo(ws);
  if(dist>(cam.aspect<1?6:4.6)||m.userData.out.clone().dot(cam.position.clone().sub(ws))<.4){const st=ws.clone().addScaledVector(out,2.3);st.y=1.6;bounds(st);await fly({id:b.thesis?'wing':b.topic,name:b.thesis?'Graduate Wing':topic(b.topic).name,line:b.thesis?'':topic(b.topic).line,p:st.toArray(),yaw:Math.atan2(out.x,out.z),pitch:Math.atan2(ws.y-1.6,2.3)})}
  const cw=.47,ch=.646,g=new T.Group(),hue=b.thesis?'#1d2f4d':topic(b.topic).hue,cl=std({color:hue,roughness:.7});const back=new T.Mesh(new T.BoxGeometry(cw,ch,.012),cl);back.position.z=-.03;const pg=new T.Mesh(new T.BoxGeometry(cw-.02,ch-.03,.046),paperM);const hinge=new T.Group();hinge.position.set(-cw/2,0,.03);const face=new T.Mesh(new T.BoxGeometry(cw,ch,.01),[cl,cl,cl,cl,std({map:cover(b),roughness:.6}),paperM]);face.position.x=cw/2;hinge.add(face);const lt=new T.PointLight('#ffe2b8',1.1,2.5,1.6);lt.position.set(.1,.35,.75);g.add(back,pg,hinge,lt);S.add(g);m.visible=false;
  const p0=m.position.clone(),q0=m.quaternion.clone();if(!m.userData.face)q0.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.5));cam.updateMatrixWorld();const p1=new T.Vector3(...(cam.aspect<1?[.06,0,-1.15]:[.12,-.02,-.98])).applyMatrix4(cam.matrixWorld),q1=cam.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-.08,-.12,0)));const mid=p0.clone().addScaledVector(out,.7);
  hero={m,g,hinge,p0,q0,p1,q1,mid};const move=e=>{g.position.copy(p0).multiplyScalar((1-e)**2).addScaledVector(mid,2*e*(1-e)).addScaledVector(p1,e*e);g.quaternion.slerpQuaternions(q0,q1,e)};hero.move=move;move(0);
  await run(850,t=>move(ease(t)));await run(560,t=>{hinge.rotation.y=-2.5*ease(t)});busy=false}
async function putBack(){const h=hero;if(!h)return;hero=null;await run(260,t=>{h.hinge.rotation.y=-2.5*(1-t)});await run(600,t=>h.move(1-ease(t)));S.remove(h.g);h.g.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const x of[].concat(o.material||[]))if(x.map&&!x.vertexColors)x.map.dispose()});h.m.visible=true}

/* ---------- input ---------- */
const ray=new T.Raycaster(),mouse=new T.Vector2(),keys={};let hover=null,drag=null,vel=0,mx=0,my=0,moved=true;
function look(){ray.setFromCamera(mouse,cam);ray.far=9;const h=ray.intersectObjects([...live.filter(m=>m.visible),...things],false)[0];return h&&h.object}
/* one finger looks, two fingers walk, a tap goes somewhere */
const fingers=new Map();let pinch=0,scrub=false,hold=0,peeked=null;
function peek(id){const m=byId.get(id)||null;if(m===peeked)return;if(peeked)peeked.userData.want=0;peeked=m;if(m)m.userData.want=1.5}
const near=o=>o&&o.userData.b&&o.position.distanceTo(cam.position)<=5.4,scrubTo=e=>{aim(e);const o=look();mouse.set(9,9);if(near(o)&&o!==peeked)env.onPeek(o.userData.b.id)};
const spread=()=>{const[a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
const aim=e=>mouse.set(e.clientX/canvas.clientWidth*2-1,1-e.clientY/canvas.clientHeight*2),halt=()=>{if(tween){tween.ok();tween=null}};
canvas.addEventListener('pointerdown',e=>{clearTimeout(hold);scrub=false;if(e.pointerType!=='mouse'&&env.touch()&&!fingers.size&&!busy&&!intro&&!tween){const at={clientX:e.clientX,clientY:e.clientY};hold=setTimeout(()=>{if(drag&&!drag.far&&fingers.size===1){aim(at);const o=look();mouse.set(9,9);if(near(o)){scrub=true;env.onPeek(o.userData.b.id)}}},280)}fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2){pinch=spread();drag=null}else if(fingers.size===1)drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,far:false};try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){aim(e);mx=e.clientX;my=e.clientY;moved=true}const f=fingers.get(e.pointerId);if(f){f.x=e.clientX;f.y=e.clientY}if(intro||busy)return;
  if(fingers.size===2){const d=spread();halt();vel+=(d-pinch)*.05;pinch=d;return}
  if(scrub)return scrubTo(e);
  if(!drag)return;if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>(e.pointerType==='mouse'?6:14))drag.far=true;if(drag.far){halt();const k=e.pointerType==='mouse'?1:1.5;yaw+=(e.clientX-drag.x)*.0035*k;pitch=Math.max(-1.1,Math.min(1.2,pitch+(e.clientY-drag.y)*.003*k));canvas.classList.add('drag');env.onMove()}drag.x=e.clientX;drag.y=e.clientY});
const lift=e=>{clearTimeout(hold);fingers.delete(e.pointerId);canvas.classList.remove('drag')};
canvas.addEventListener('pointerup',e=>{const d=drag;lift(e);drag=null;if(scrub){scrub=false;return}if(!d||d.far||busy||intro)return;aim(e);const finger=e.pointerType!=='mouse',o=look();
  if(!finger)moved=true;
  if(o&&!o.userData.b){env.onThing(o.userData.k);if(o.userData.k==='ollie')olSpin=1}
  else if(o&&(!finger||near(o))){if(finger&&env.touch()&&o!==peeked)env.onPeek(o.userData.b.id);else env.onBook(o.userData.b.id)}
  else walkTo();
  if(finger)mouse.set(9,9)});
canvas.addEventListener('pointercancel',e=>{lift(e);drag=null});
const spot=new T.Mesh(new T.RingGeometry(.16,.21,40),new T.MeshBasicMaterial({color:'#ffe2a6',transparent:true,opacity:0,depthWrite:false}));spot.rotation.x=-Math.PI/2;spot.position.y=.035;S.add(spot);
function walkTo(){ray.setFromCamera(mouse,cam);ray.far=40;const h=ray.intersectObjects(bays,false)[0],o=ray.ray.origin,v=ray.ray.direction,k=v.y<-.02?-o.y/v.y:1e9;
  if(h&&h.distance<k+.3)return go(h.object.userData.bay);if(k>30)return;
  const g=new T.Vector3(o.x+v.x*k,0,o.z+v.z*k);bounds(g);spot.position.x=g.x;spot.position.z=g.z;spot.material.opacity=.9;const w=g.z<JOIN-.4;fly({id:w?'wing':'hall',name:w?'Graduate Wing':'The hall',line:w?`${L.theses.length} theses, by year`:'Tap a shelf to walk up to it',p:[g.x,1.62,g.z],yaw,pitch:pitch*.4})}
/* the frame loop stops behind the catalogue, so clear the floating label by hand */
function unhover(){if(hover?.userData.b)hover.userData.want=0;hover=null;mouse.set(9,9);moved=true;env.tip.style.opacity=0;canvas.classList.remove('hot')}
canvas.addEventListener('pointerleave',()=>{mouse.set(9,9);moved=true});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();on=false;unhover();env.onLost()});
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!busy&&!intro)vel-=Math.max(-120,Math.min(120,e.deltaY))*.02},{passive:false});
const typing=()=>document.querySelector('dialog[open]')||/INPUT|TEXTAREA/.test(document.activeElement?.tagName||'');
addEventListener('keydown',e=>{if(!on||intro||typing()||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(/^(arrow(up|down|left|right)|[wasd])$/.test(k)){keys[k]=1;e.preventDefault();if(tween){tween.ok();tween=null}}});addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);addEventListener('blur',()=>{for(const k in keys)delete keys[k]});

/* ---------- frame ---------- */
let olSpin=0,last=performance.now(),ratio=Math.min(devicePixelRatio||1,small?1.6:1.75),slow=0,frames=0,time=0;
let inset=0;function size(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;R.setPixelRatio(ratio);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=cam.aspect<1?74:58;if(inset)cam.setViewOffset(w,h,0,inset,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix()}
let shape=0;addEventListener('resize',()=>{size();const t=cam.aspect<1,p=places.find(x=>x.id===here);if(shape!==t&&p&&p.bay&&!hero&&!intro)fly(p,.4);shape=t});size();shape=cam.aspect<1;
function frame(now){const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;if(!on||document.hidden)return;time+=dt;
  frames++;if(raw>.04&&raw<1)slow++;if(frames===90){if(slow>45&&ratio>.7){ratio=Math.max(.7,ratio*.75);size()}frames=slow=0}
  if(intro&&!calm)cam.position.set(Math.sin(time*.12)*.35,1.75+Math.sin(time*.2)*.05,4.3+D-Math.min(2.2,time*.09));
  if(tween){tween.t=Math.min(1,tween.t+dt/tween.d);tween.f(tween.t);if(tween.t===1){const k=tween.ok;tween=null;k()}}
  else if(!busy&&!intro&&!hero){const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),tr=(keys.arrowleft?1:0)-(keys.arrowright?1:0),sd=(keys.d?1:0)-(keys.a?1:0);yaw+=tr*dt*1.5;vel+=f*dt*16;vel*=Math.exp(-dt*5);if(Math.abs(vel)>.01||sd){cam.position.x+=(-Math.sin(yaw)*vel+Math.cos(yaw)*sd*2.4)*dt;cam.position.z+=(-Math.cos(yaw)*vel-Math.sin(yaw)*sd*2.4)*dt;bounds(cam.position);moved=true;
    const z=cam.position.z,near=z<JOIN-1?places.find(p=>p.id==='wing'):z>D?places[0]:null;if(near&&near.id!==here&&!(near.id==='wing'&&here.startsWith('wing'))){here=near.id;env.onPlace(near)}else if(!near&&here!=='hall'&&Math.abs(cam.position.x)<1.2){here='hall';env.onPlace({id:'hall',name:'The hall',line:'Pick a shelf to walk up to it'})}}}
  cam.rotation.set(pitch,yaw,0);cam.updateMatrixWorld();
  for(const a of [...anims]){a.t=Math.min(1,a.t+dt/a.d);a.f(a.t);if(a.t===1){anims.splice(anims.indexOf(a),1);a.ok()}}
  if(moved&&!drag&&!busy&&!hero&&!intro){moved=false;const o=look();if(o!==hover){if(hover?.userData.b)hover.userData.want=0;hover=o||null;if(o?.userData.b)o.userData.want=1;canvas.classList.toggle('hot',!!o)}if(o){const u=o.userData,l=u.b?[u.b.t,who(u.b)+(u.b.thesis?`, ${u.b.d.slice(0,4)}`:'')]:u.label;env.tip.replaceChildren(Object.assign(document.createElement('b'),{textContent:l[0]}),l[1])}}
  if(hover&&!busy&&!hero&&!tween){env.tip.style.opacity=1;env.tip.style.transform=`translate(${Math.min(mx+18,innerWidth-320)}px,${Math.max(70,my-20)}px)`;env.tip.style.left=env.tip.style.top=0}else env.tip.style.opacity=0;
  for(const m of live){const u=m.userData;if(u.k!==u.want){u.k+=(u.want-u.k)*Math.min(1,dt*12);if(Math.abs(u.want-u.k)<.004)u.k=u.want;m.position.copy(u.home).addScaledVector(u.out,u.k*.1);if(u.b.thesis){m.position.y+=Math.max(0,u.k-1)*.1;m.material.emissiveIntensity=.18+Math.max(0,u.k-1)*1.1}}}
  ladder.z+=(ladder.to-ladder.z)*Math.min(1,dt*2.2);tilt.position.set(ladder.s*W,0,ladder.z);tilt.rotation.y=-ladder.s*Math.PI/2;
  if(!calm){olSpin=Math.max(0,olSpin-dt*.8);const a=time*.55;ol.position.set(Math.sin(a)*.14,.24+Math.sin(time*1.3)*.05,Math.cos(a*2)*.05);ol.rotation.y=Math.PI*(.5-.5*Math.max(-1,Math.min(1,Math.cos(a)*5)))+Math.sin(time)*.15;ol.rotation.x=olSpin*Math.PI*4;tail.rotation.y=Math.sin(time*6)*.35;ball.rotation.y=time*.1;
    for(let i=0;i<dustN;i++){dp[i*3]+=Math.sin(time*.3+i)*.0009;dp[i*3+1]-=dt*.02;if(dp[i*3+1]<0)dp[i*3+1]=i<230?6:4}dust.attributes.position.needsUpdate=true}
  if(spot.material.opacity>0)spot.material.opacity=Math.max(0,spot.material.opacity-dt*.55);
  R.render(S,cam)}
R.setAnimationLoop(frame);
return{places,go,peek,step(n){const i=places.findIndex(p=>p.id===here);const j=i<0?(cam.position.z<JOIN?places.findIndex(p=>p.id==='wing'):Math.max(1,places.findIndex(p=>p.ladder&&p.ladder[1]<cam.position.z+1))):(i+n+places.length)%places.length;return go(places[j].id)},inset(px){inset=Math.round(px);size()},pull,putBack,active(v){on=v;last=performance.now();if(!v)unhover()},_:{cam,live,set:(x,y,z,a,b)=>{intro=false;if(tween)tween=null;cam.position.set(x,y,z);yaw=a;pitch=b},info:()=>R.info.render,run:()=>busy}};
};
