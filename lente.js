/* Lente 3D da tela Hoje (visual novo). Uso: const L=CentralLente(elemento,{etapas:[...],aoGirar:k=>{}}); L.vai(k); L.mistura(elite,duraes); L.clique(); L.ativa(true|false).
   Precisa de vendor/three.min.js (carregado aqui, só quando a lente aparece). Sem WebGL, fica um anel simples e os botões das etapas continuam funcionando. */
window.CentralLente=function(lz,op){
  const ET=op.etapas,N=ET.length,PS=Math.PI*2/N,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,visor=lz.querySelector('.visor'),flash=lz.querySelector('.flash');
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
  const roda=ms=>{if(!ligada||!naTela||document.hidden){rodando=false;return}if(L3)L3.pinta(ms);requestAnimationFrame(roda)};
  const liga=()=>{if(calmo){quadro();return}if(!rodando&&ligada&&naTela&&!document.hidden){rodando=true;requestAnimationFrame(roda)}};
  const inicia=()=>{try{L3=monta(window.THREE)}catch(e){lz.classList.add('sem')}liga()};
  if(window.THREE)inicia();else{const s=document.createElement('script');s.src='vendor/three.min.js';s.onload=inicia;s.onerror=()=>lz.classList.add('sem');document.head.appendChild(s)}
  new IntersectionObserver(l=>{naTela=l[0].isIntersecting;liga()}).observe(lz);document.addEventListener('visibilitychange',liga);
  /* arrastar o anel troca a etapa; um toque simples avança uma */
  let ar=null;const ang=e=>{const r=lz.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)};
  lz.addEventListener('pointerdown',e=>{ar={a:ang(e),x:e.clientX,b:alvoG,n:0,mv:0}});
  addEventListener('pointermove',e=>{if(!ligada)return;if(e.pointerType==='mouse'){rx=e.clientX/innerWidth*2-1;ry=e.clientY/innerHeight*2-1}if(!ar)return;let d=ang(e)-ar.a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;ar.a=ang(e);ar.n-=d;if(Math.abs(e.clientX-ar.x)>8)ar.mv=1;if(ar.mv)alvoG=ar.b+ar.n});
  const troca=k=>{k=(k%N+N)%N;passo(k);if(k===et){quadro();return}et=k;if(calmo){op.aoGirar(k);quadro();return}visor.classList.add('fora');alvoI=.3;setTimeout(()=>{op.aoGirar(k);visor.classList.remove('fora');alvoI=.93},210)};
  addEventListener('pointerup',()=>{if(!ar)return;const m=ar.mv;ar=null;troca(m?Math.round(alvoG/PS):et+1)});addEventListener('pointercancel',()=>{if(ar){ar=null;passo(et)}});
  return{gira:troca,vai(k){et=k;passo(k);giro=alvoG;quadro()},mistura(a,b){mis=[a,b]},ativa(v){ligada=v;liga()},
    clique(){if(calmo||!ligada)return;alvoI=0;visor.classList.add('fora');setTimeout(()=>{flash.animate([{opacity:.95},{opacity:0}],{duration:420,easing:'ease-out'});alvoI=.93;visor.classList.remove('fora')},190)}}};
