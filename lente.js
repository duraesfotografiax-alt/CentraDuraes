/* Lente 3D da tela Hoje (visual novo). Uso: const L=CentralLente(elemento,{etapas:[...],aoGirar:k=>{}}); L.vai(k); L.mistura(elite,duraes); L.clique(); L.ativa(true|false).
   Precisa de vendor/three.min.js (carregado aqui, só quando a lente aparece). Sem WebGL (ou com 3D lento), usa a lente desenhada em 2D. */
window.CentralLente=function(lz,op){
  const ET=op.etapas,N=ET.length,PS=Math.PI*2/N,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches&&!document.documentElement.classList.contains('anima'),visor=lz.querySelector('.visor'),flash=lz.querySelector('.flash');
  let et=0,giro=0,alvoG=0,iris=calmo?.93:.02,alvoI=.93,rx=0,ry=0,mis=[1,1],L3=null,ligada=false,naTela=true,rodando=false;
  const passo=k=>{let a=k*PS;while(a-alvoG>Math.PI)a-=Math.PI*2;while(a-alvoG<-Math.PI)a+=Math.PI*2;alvoG=a};
  const quadro=()=>{if(calmo&&L3){giro=alvoG;L3.pinta(0)}};
  function monta(T){
    const R=new T.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio||1,1.5));R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.15;lz.prepend(R.domElement);
    const s=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,50);cam.position.z=11.4;
    const es=new T.Scene(),luz=(w,h,x,y,z,cor,f)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(cor).multiplyScalar(f),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m)};
    es.background=new T.Color('#08080a');luz(7,2.2,0,7,3,'#ffffff',9);luz(2.4,8,-8,0,3,'#2f7dff',11);luz(2.4,8,8,-1,3,'#ff6a1a',10);luz(4,1.2,-3,-7,4,'#e9bd55',7);luz(1.2,5,4,4,7,'#ffffff',4);
    s.environment=new T.PMREMGenerator(R).fromScene(es,.03).texture;
    const M=(cor,r,f=1)=>new T.MeshStandardMaterial({color:cor,roughness:r,metalness:1,envMapIntensity:f}),g=new T.Group();s.add(g);
    const torno=(pts,mat)=>{mat.side=T.DoubleSide;const m=new T.Mesh(new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),160),mat);m.rotation.x=Math.PI/2;g.add(m)};
    torno([[2.02,-1.5],[2.1,-1.42],[2.1,-.62],[2.04,-.58]],M('#3a3b41',.38,.6));torno([[2.04,-.04],[2.1,0],[2.1,.08],[2.03,.15],[1.98,.13],[1.97,.05]],M('#55575f',.28,.6));torno([[2.105,-.56],[2.13,-.53],[2.13,-.5],[2.105,-.47]],M('#ff6d1c',.25));
    const foco=new T.Group();g.add(foco);const n=90,km=new T.InstancedMesh(new T.BoxGeometry(.085,.07,.4),M('#3a3b42',.45,.8),n),o=new T.Object3D();
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2;o.position.set(Math.cos(a)*2.125,Math.sin(a)*2.125,-.25);o.rotation.z=a+Math.PI/2;o.updateMatrix();km.setMatrixAt(i,o.matrix)}foco.add(km);
    const c2=document.createElement('canvas');c2.width=c2.height=2048;const q=c2.getContext('2d'),tx=new T.CanvasTexture(c2);tx.anisotropy=R.capabilities.getMaxAnisotropy();tx.encoding=T.sRGBEncoding;
    const grava=()=>{q.fillStyle='#101114';q.fillRect(0,0,2048,2048);q.save();q.translate(1024,1024);const r=1024/1.97;
      for(let i=0;i<150;i++){q.save();q.rotate(i/150*Math.PI*2);q.fillStyle=i%30===0?'#ffffff':i%5?'#5b5e68':'#a6a9b3';q.fillRect(-2,-r*1.93,i%30?3:6,i%5?r*.05:r*.09);q.restore()}
      q.font='600 172px "Barlow Condensed", "Arial Narrow", sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#fff';
      ET.forEach((t,k)=>{const L=[...t.toUpperCase()],l=L.map(h=>q.measureText(h).width+14),tot=l.reduce((a,b)=>a+b,0),rr=r*1.64;let a=k*PS-tot/2/rr;L.forEach((h,i)=>{a+=l[i]/2/rr;q.save();q.rotate(a);q.fillText(h,0,-rr);q.restore();a+=l[i]/2/rr})});
      q.restore();tx.needsUpdate=true};
    const anel=new T.Mesh(new T.RingGeometry(1.4,1.97,160),new T.MeshStandardMaterial({map:tx,emissiveMap:tx,emissive:'#ffffff',emissiveIntensity:.62,roughness:.5,metalness:.35,envMapIntensity:.4}));anel.position.z=.04;foco.add(anel);
    const mk=new T.Mesh(new T.CircleGeometry(.09,3),new T.MeshBasicMaterial({color:'#ffffff'}));mk.rotation.z=-Math.PI/2;mk.position.set(0,2.03,.2);g.add(mk);
    torno([[1.41,.03],[1.41,.1],[1.37,.12],[1.35,.08],[1.34,-.02]],M('#f0bd4e',.2));
    const deg=[];for(let i=0;i<=6;i++){const r=1.34-i*.055,z=-.02-i*.1;deg.push([r,z],[r,z-.07])}torno(deg,M('#26272c',.42,.4));torno([[1.02,-.66],[1,-.63],[.985,-.66]],M('#3d86ff',.22));
    const pas=[],NB=9;for(let i=0;i<NB;i++){const e=new T.Group(),geo=new T.PlaneGeometry(1.9,.9);geo.translate(.12,.45,0);const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#3c3e46',roughness:.34,metalness:1,envMapIntensity:.45,side:T.DoubleSide}));m.rotation.y=.05;e.add(m);e.position.z=-.9;g.add(e);pas.push([e,m])}
    const fu={t:{value:0},a:{value:1},b:{value:1}},fundo=new T.Mesh(new T.CircleGeometry(1.5,64),new T.ShaderMaterial({uniforms:fu,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 v;uniform float t,a,b;void main(){vec3 c=vec3(.012,.013,.018);vec2 p=v+vec2(sin(t*.5)*.1,cos(t*.4)*.1);
c+=vec3(.05,.26,.85)*a*.62*smoothstep(1.15,.0,length(p-vec2(-.62,.28)));c+=vec3(1.,.24,.02)*b*.55*smoothstep(1.1,.0,length(p-vec2(.62,-.34)));c*=mix(.32,1.,smoothstep(.1,.85,length(v)));gl_FragColor=vec4(c,1.);}`}));fundo.position.z=-1.25;g.add(fundo);
    const vu={m:{value:new T.Vector2()}},vid=new T.Mesh(new T.SphereGeometry(2.3,64,32,0,Math.PI*2,0,.618),new T.ShaderMaterial({uniforms:vu,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:`varying vec3 n,e;uniform vec2 m;
float cx(vec2 p,vec2 c,vec2 s){vec2 d=abs(p-c)-s;return smoothstep(.05,-.02,max(d.x,d.y));}
void main(){vec3 r=reflect(-e,normalize(n));vec2 p=r.xy+m*.25;float f=pow(1.-max(dot(n,e),0.),2.2);vec3 c=vec3(.1,.13,.2)*f;
c+=vec3(.75,.85,1.)*cx(p,vec2(-.42,.62),vec2(.2,.1))*.34;c+=vec3(.2,.5,1.)*cx(p,vec2(-.82,.05),vec2(.06,.34))*.6;c+=vec3(1.,.42,.1)*cx(p,vec2(.8,-.22),vec2(.06,.3))*.62;
vec2 q=-n.xy*2.1+m*.4;c+=vec3(1.,.72,.25)*cx(q,vec2(-.62,.7),vec2(.12,.06))*.26;c+=vec3(.35,.3,1.)*smoothstep(.16,.0,length(q-vec2(.9,.66)))*.3;gl_FragColor=vec4(c,1.);}`}));vid.rotation.x=Math.PI/2;vid.position.z=-1.86;g.add(vid);
    const tam=()=>{const w=Math.round(lz.clientWidth*1.14);if(w>1)R.setSize(w,w,false)};tam();grava();if(document.fonts)document.fonts.load('600 172px "Barlow Condensed"').then(()=>{grava();quadro()}).catch(()=>{});
    new ResizeObserver(()=>{tam();quadro()}).observe(lz);
    let vI=0,tX=0,tY=0;
    return{pinta(ms){const t=ms/1000;if(calmo)iris=.93;else{giro+=(alvoG-giro)*.13;vI=(vI+(alvoI-iris)*.16)*.62;iris=Math.max(0,iris+vI)}
      foco.rotation.z=giro;tX+=((ry*.2+Math.sin(t*.6)*.03)-tX)*.07;tY+=((rx*.3+Math.sin(t*.45)*.05)-tY)*.07;g.rotation.x=tX;g.rotation.y=tY;
      pas.forEach(([e,m],i)=>{e.rotation.z=i/NB*Math.PI*2+iris*1.1;m.position.y=iris;m.position.z=i*.004});
      const tt=mis[0]+mis[1]||1;fu.a.value+=((.35+mis[0]/tt*1.1)-fu.a.value)*.06;fu.b.value+=((.35+mis[1]/tt*1.1)-fu.b.value)*.06;fu.t.value=t;vu.m.value.set(tY*2,-tX*2);R.render(s,cam)}}}
  /* lente desenhada em 2D: para computador sem aceleração 3D (ou com 3D lento demais). Mesmos movimentos, bem mais leve. */
  function monta2D(){
    const cv=document.createElement('canvas'),c=cv.getContext('2d'),g0=document.createElement('canvas');lz.prepend(cv);let W=0,u=1,vI=0,mxA=1,mxB=1,tx=0,ty=0;
    const anel=()=>{g0.width=g0.height=W;const q=g0.getContext('2d');q.translate(W/2,W/2);q.fillStyle='#4a4c55';for(let i=0;i<90;i++){q.save();q.rotate(i/90*Math.PI*2);q.fillRect(-u*.045,-u*2.17,u*.09,u*.1);q.restore()}
      q.beginPath();q.arc(0,0,u*1.97,0,Math.PI*2);q.moveTo(u*1.4,0);q.arc(0,0,u*1.4,0,Math.PI*2,true);q.fillStyle='#0d0e11';q.fill();
      for(let i=0;i<150;i++){q.save();q.rotate(i/150*Math.PI*2);q.fillStyle=i%30===0?'#fff':i%5?'#4e515a':'#a6a9b3';q.fillRect(-u*.004,-u*1.93,u*.009,i%5?u*.05:u*.09);q.restore()}
      q.font='600 '+u*.33+'px "Barlow Condensed","Arial Narrow",sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#f2f2f4';
      ET.forEach((t,k)=>{const L=[...t.toUpperCase()],l=L.map(h=>q.measureText(h).width+u*.027),tot=l.reduce((a,b)=>a+b,0),rr=u*1.64;let a=k*PS-tot/2/rr;L.forEach((h,i)=>{a+=l[i]/2/rr;q.save();q.rotate(a);q.fillText(h,0,-rr);q.restore();a+=l[i]/2/rr})})};
    const tam=()=>{const w=Math.round(lz.clientWidth*1.14*Math.min(devicePixelRatio||1,1.5));if(w<2||w===W)return;W=w;u=W/5.26;cv.width=cv.height=W;anel()};tam();
    if(document.fonts)document.fonts.load('600 80px "Barlow Condensed"').then(()=>{if(W)anel();quadro()}).catch(()=>{});new ResizeObserver(()=>{tam();quadro()}).observe(lz);
    const aro=(r1,r2,cores,gir)=>{let f=cores[0];if(c.createConicGradient){f=c.createConicGradient(gir,0,0);cores.forEach((x,i)=>f.addColorStop(i/(cores.length-1),x))}c.beginPath();c.arc(0,0,u*r1,0,Math.PI*2);c.moveTo(u*r2,0);c.arc(0,0,u*r2,0,Math.PI*2,true);c.fillStyle=f;c.fill()},
      luz=(x,y,r,cor)=>{const f=c.createRadialGradient(x*u,y*u,0,x*u,y*u,r*u);f.addColorStop(0,cor);f.addColorStop(1,cor.replace(/[\d.]+\)$/,'0)'));c.fillStyle=f;c.fillRect(-u*2,-u*2,u*4,u*4)};
    return{pinta(ms){if(!W)return;const t=ms/1000;if(calmo)iris=.93;else{giro+=(alvoG-giro)*.13;vI=(vI+(alvoI-iris)*.16)*.62;iris=Math.max(0,iris+vI)}
      const tt=mis[0]+mis[1]||1;mxA+=((.35+mis[0]/tt*1.1)-mxA)*.06;mxB+=((.35+mis[1]/tt*1.1)-mxB)*.06;tx+=(rx*.05+Math.sin(t*.45)*.02-tx)*.08;ty+=(ry*.05+Math.sin(t*.6)*.015-ty)*.08;
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,W);c.translate(W/2+tx*u,W/2+ty*u);
      c.save();c.rotate(-giro);c.drawImage(g0,-W/2,-W/2);c.restore();
      const br=t*.12;aro(2.1,1.97,['#d9dbe4','#ffb27a','#3a3b42','#caa24a','#33343a','#7fb0ff','#d9dbe4'],-Math.PI/2+Math.sin(br)*.25);aro(1.41,1.34,['#fff3cf','#d79d33','#8a5f16','#ffe6a0','#a8751f','#fff3cf'],-Math.PI/2-Math.sin(br)*.3);
      const f=c.createRadialGradient(0,0,u*.95,0,0,u*1.34);f.addColorStop(0,'#0c0d10');f.addColorStop(1,'#33353f');c.beginPath();c.arc(0,0,u*1.34,0,7);c.fillStyle=f;c.fill();
      c.save();c.beginPath();c.arc(0,0,u,0,7);c.clip();c.fillStyle='#050609';c.fillRect(-u,-u,u*2,u*2);luz(-.62-tx*2,-.28+Math.sin(t*.5)*.08,1.15,'rgba(30,95,255,'+Math.min(.85,mxA*.62)+')');luz(.62-tx*2,.34+Math.cos(t*.4)*.08,1.1,'rgba(255,90,20,'+Math.min(.85,mxB*.55)+')');
      for(let i=0;i<9;i++){c.save();c.rotate(i/9*Math.PI*2-iris*1.1);c.beginPath();c.rect(-u*1.1,u*iris,u*2.2,u*1.2);const m=c.createLinearGradient(-u,0,u,0),b=30+Math.round(14*Math.cos(i*1.4));m.addColorStop(0,'rgb('+(b+22)+','+(b+24)+','+(b+34)+')');m.addColorStop(1,'rgb('+(b-12)+','+(b-11)+','+(b-6)+')');c.fillStyle=m;c.fill();c.strokeStyle='#0007';c.lineWidth=u*.008;c.stroke();c.restore()}c.restore();
      aro(1.015,.985,['#9cc4ff','#3d86ff','#cfe2ff','#3d86ff','#9cc4ff'],br);
      c.save();c.beginPath();c.arc(0,0,u*1.34,0,7);c.clip();c.globalCompositeOperation='lighter';luz(-1.02-tx*5,-.1-ty*4,.42,'rgba(70,140,255,.5)');luz(1-tx*5,.3-ty*4,.4,'rgba(255,120,50,.45)');luz(-.5-tx*7,-.9-ty*6,.4,'rgba(190,210,255,.3)');c.restore();
      c.beginPath();c.moveTo(-u*.09,-u*2.12);c.lineTo(u*.09,-u*2.12);c.lineTo(0,-u*1.97);c.fillStyle='#fff';c.fill()}}}
  /* troca o 3D pelo 2D quando não há WebGL, quando a placa cai ou quando o computador não dá conta */
  const usa2D=()=>{lz.querySelectorAll('canvas').forEach(x=>x.remove());lz.classList.remove('sem');try{L3=monta2D()}catch(e){L3=null;lz.classList.add('sem')}medir=false;liga()};
  let medir=true,nq=0,soma=0,ant=0;
  const roda=ms=>{if(!ligada||!naTela||document.hidden){rodando=false;ant=0;return}
    if(medir&&L3){if(ant){nq++;if(nq>15)soma+=Math.min(400,ms-ant);if(nq===45){if(soma/30>75)usa2D();medir=false}}ant=ms}
    if(L3)L3.pinta(ms);requestAnimationFrame(roda)};
  const liga=()=>{if(calmo){quadro();return}if(!rodando&&ligada&&naTela&&!document.hidden){rodando=true;requestAnimationFrame(roda)}};
  const inicia=()=>{try{L3=monta(window.THREE)}catch(e){usa2D();return}const c=lz.querySelector('canvas');if(c)c.addEventListener('webglcontextlost',e=>{e.preventDefault();usa2D()});liga()};
  if(window.THREE)inicia();else{const s=document.createElement('script');s.src='vendor/three.min.js';s.onload=inicia;s.onerror=usa2D;document.head.appendChild(s)}
  new IntersectionObserver(l=>{naTela=l[0].isIntersecting;liga()}).observe(lz);document.addEventListener('visibilitychange',liga);
  /* arrastar o anel troca a etapa; um toque simples avança uma */
  let ar=null;const ang=e=>{const r=lz.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)};
  lz.addEventListener('pointerdown',e=>{ar={a:ang(e),x:e.clientX,b:alvoG,n:0,mv:0}});
  addEventListener('pointermove',e=>{if(!ligada)return;if(e.pointerType==='mouse'){rx=e.clientX/innerWidth*2-1;ry=e.clientY/innerHeight*2-1}if(!ar)return;let d=ang(e)-ar.a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;ar.a=ang(e);ar.n-=d;if(Math.abs(e.clientX-ar.x)>8)ar.mv=1;if(ar.mv)alvoG=ar.b+ar.n});
  const troca=k=>{k=(k%N+N)%N;passo(k);if(k===et){quadro();return}et=k;if(calmo){op.aoGirar(k);quadro();return}visor.classList.add('fora');alvoI=.3;setTimeout(()=>{op.aoGirar(k);visor.classList.remove('fora');alvoI=.93},210)};
  addEventListener('pointerup',()=>{if(!ar)return;const m=ar.mv;ar=null;troca(m?Math.round(alvoG/PS):et+1)});addEventListener('pointercancel',()=>{if(ar){ar=null;passo(et)}});
  return{gira:troca,vai(k){et=k;passo(k);giro=alvoG;quadro()},mistura(a,b){mis=[a,b]},ativa(v){ligada=v;liga()},
    clique(){if(calmo||!ligada)return;alvoI=0;visor.classList.add('fora');setTimeout(()=>{flash.animate([{opacity:.95},{opacity:0}],{duration:420,easing:'ease-out'});alvoI=.93;visor.classList.remove('fora')},190)}}};
