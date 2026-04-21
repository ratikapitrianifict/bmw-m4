/* ── CURSOR ── */
const cur=document.getElementById('cur'),cur2=document.getElementById('cur2');
let mx=0,my=0,rx=0,ry=0;
document.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY});
(function tick(){
  cur.style.transform=`translate(${mx-4}px,${my-4}px)`;
  rx+=(mx-rx)*.13; ry+=(my-ry)*.13;
  cur2.style.transform=`translate(${rx-16}px,${ry-16}px)`;
  requestAnimationFrame(tick);
})();
document.querySelectorAll('a,button,.swatch,.spec-card,.pillar,.design-item,.work-item').forEach(el=>{
  el.addEventListener('mouseenter',()=>{cur2.style.width=cur2.style.height='52px';cur2.style.opacity='.3'});
  el.addEventListener('mouseleave',()=>{cur2.style.width=cur2.style.height='32px';cur2.style.opacity='1'});
});

/* ── NAV SCROLL ── */
window.addEventListener('scroll',()=>document.getElementById('nav').classList.toggle('scrolled',scrollY>60));

/* ── REVEAL ON SCROLL ── */
const revObs=new IntersectionObserver(entries=>{
  entries.forEach((e,i)=>{if(e.isIntersecting)setTimeout(()=>e.target.classList.add('in'),i*90)});
},{threshold:.1});
document.querySelectorAll('.reveal,.reveal-left,.reveal-right').forEach(el=>revObs.observe(el));

/* ── TABS ── */
function switchTab(btn,id){
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('tab-'+id).classList.add('active');
}

/* ── HERO CANVAS — speed lines + glow ── */
(function(){
  const c=document.getElementById('hero-canvas');
  const ctx=c.getContext('2d');
  function resize(){c.width=c.offsetWidth*devicePixelRatio;c.height=c.offsetHeight*devicePixelRatio;ctx.scale(devicePixelRatio,devicePixelRatio)}
  resize();window.addEventListener('resize',resize);
  let t=0,W=()=>c.offsetWidth,H=()=>c.offsetHeight;
  const lines=Array.from({length:80},(_,i)=>({x:Math.random()*1800,y:Math.random()*800,len:Math.random()*180+60,spd:Math.random()*8+4,op:Math.random()*.4+.05}));
  function draw(){
    ctx.fillStyle='rgba(8,8,8,0.18)';ctx.fillRect(0,0,W(),H());
    // radial glow center-right
    const gr=ctx.createRadialGradient(W()*.72,H()*.5,0,W()*.72,H()*.5,W()*.5);
    gr.addColorStop(0,'rgba(0,174,239,0.07)');gr.addColorStop(1,'rgba(0,174,239,0)');
    ctx.fillStyle=gr;ctx.fillRect(0,0,W(),H());
    // speed lines
    lines.forEach(l=>{
      l.x-=l.spd;if(l.x<-300)l.x=W()+100;
      ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(l.x+l.len,l.y);
      ctx.strokeStyle=`rgba(0,174,239,${l.op})`;ctx.lineWidth=.8;ctx.stroke();
    });
    // subtle scan line
    const scanY=(t*0.4)%H();
    const scanG=ctx.createLinearGradient(0,scanY-40,0,scanY+40);
    scanG.addColorStop(0,'rgba(0,174,239,0)');
    scanG.addColorStop(.5,'rgba(0,174,239,0.04)');
    scanG.addColorStop(1,'rgba(0,174,239,0)');
    ctx.fillStyle=scanG;ctx.fillRect(0,scanY-40,W(),80);
    t++;requestAnimationFrame(draw);
  }
  draw();
})();

/* ── WEBGL 3D CAR SHAPE ── */
(function(){
  const c=document.getElementById('webgl-canvas');
  const W=c.parentElement.offsetWidth||880,H=500;
  c.width=W*devicePixelRatio;c.height=H*devicePixelRatio;
  c.style.width=W+'px';c.style.height=H+'px';
  const gl=c.getContext('webgl');
  if(!gl){c.parentElement.innerHTML='<p style="color:#555;padding:3rem;text-align:center">WebGL not supported</p>';return;}

  const vs=`attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;
  uniform mat4 uMVP;uniform mat4 uNM;
  varying vec3 vN;varying vec3 vP;varying vec3 vC;
  void main(){gl_Position=uMVP*vec4(aP,1.);vN=mat3(uNM)*aN;vP=aP;vC=aC;}`;
  const fs=`precision mediump float;
  varying vec3 vN;varying vec3 vP;varying vec3 vC;
  uniform vec3 uLight;
  void main(){
    vec3 n=normalize(vN);
    vec3 l=normalize(uLight-vP);
    float d=max(dot(n,l),0.);
    vec3 rim=vC*pow(max(1.-abs(dot(n,normalize(vec3(0,0,3)))),0.),2.)*0.6;
    vec3 col=vC*(0.08+d*0.85)+rim;
    gl_FragColor=vec4(col,1.);}`;

  function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s;}
  const prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,vs));
  gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(prog);gl.useProgram(prog);

  // Build car-like mesh
  const verts=[],norms=[],cols=[];
  const BODY_COLOR=[0.1,0.1,0.12];
  const BLUE_COLOR=[0.,0.68,0.94];
  const RED_COLOR=[0.85,0.02,0.16];
  const CHROME=[0.5,0.5,0.52];
  const DARK=[0.04,0.04,0.04];
  const GLASS=[0.05,0.15,0.25];

  function addQuad(v0,v1,v2,v3,color){
    const e1=[v1[0]-v0[0],v1[1]-v0[1],v1[2]-v0[2]];
    const e2=[v2[0]-v0[0],v2[1]-v0[1],v2[2]-v0[2]];
    const n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
    const len=Math.hypot(...n)||1;
    const nn=n.map(x=>x/len);
    [[v0,v1,v2],[v0,v2,v3]].forEach(tri=>tri.forEach(v=>{verts.push(...v);norms.push(...nn);cols.push(...color)}));
  }

  // Body panels
  // Bottom/floor
  addQuad([-2,-0.6,-0.6],[ 2,-0.6,-0.6],[ 2,-0.6, 0.6],[-2,-0.6, 0.6],BODY_COLOR);
  // Sides
  addQuad([-2,-0.6,-0.6],[ 2,-0.6,-0.6],[ 2, 0.2,-0.65],[-2, 0.2,-0.65],BODY_COLOR);
  addQuad([-2,-0.6, 0.6],[ 2,-0.6, 0.6],[ 2, 0.2, 0.65],[-2, 0.2, 0.65],BODY_COLOR);
  // Hood
  addQuad([ 0.8, 0.2,-0.65],[ 2, 0.2,-0.65],[ 2, 0., 0.65],[ 0.8, 0., 0.65],BODY_COLOR);
  addQuad([ 0.8, 0.2,-0.65],[ 2, 0.2,-0.65],[ 2, 0.08,-0.65],[ 0.8, 0.08,-0.65],[0.14,0.14,0.16]);
  // Roof
  addQuad([-0.6, 0.65,-0.55],[ 0.8, 0.65,-0.55],[ 0.8, 0.65, 0.55],[-0.6, 0.65, 0.55],[0.07,0.07,0.09]);
  addQuad([-0.6, 0.65,-0.55],[ 0.8, 0.65,-0.55],[ 1.0, 0.2,-0.62],[-0.8, 0.2,-0.62],[0.08,0.08,0.1]);
  addQuad([-0.6, 0.65, 0.55],[ 0.8, 0.65, 0.55],[ 1.0, 0.2, 0.62],[-0.8, 0.2, 0.62],[0.08,0.08,0.1]);
  // Windshield
  addQuad([ 0.85, 0.2,-0.62],[ 0.85, 0.2, 0.62],[ 0.7, 0.65, 0.55],[ 0.7, 0.65,-0.55],GLASS);
  // Rear glass
  addQuad([-0.62, 0.2,-0.62],[-0.62, 0.2, 0.62],[-0.5, 0.65, 0.55],[-0.5, 0.65,-0.55],GLASS);
  // Front
  addQuad([ 2,-0.6,-0.65],[ 2,-0.6, 0.65],[ 2, 0.2, 0.65],[ 2, 0.2,-0.65],[0.06,0.06,0.07]);
  // Grille bars
  for(let i=0;i<4;i++){
    const y=-0.3+i*0.12;
    addQuad([2.01,y,-0.4],[2.01,y+0.05,-0.4],[2.01,y+0.05,0.4],[2.01,y,0.4],BLUE_COLOR);
  }
  // Headlights
  addQuad([2.01,-0.05,-0.62],[2.01, 0.1,-0.62],[2.01, 0.1,-0.45],[2.01,-0.05,-0.45],BLUE_COLOR);
  addQuad([2.01,-0.05, 0.45],[2.01, 0.1, 0.45],[2.01, 0.1, 0.62],[2.01,-0.05, 0.62],BLUE_COLOR);
  // Tail lights
  addQuad([-2,-0.05,-0.62],[-2, 0.1,-0.62],[-2, 0.1,-0.45],[-2,-0.05,-0.45],RED_COLOR);
  addQuad([-2,-0.05, 0.45],[-2, 0.1, 0.45],[-2, 0.1, 0.62],[-2,-0.05, 0.62],RED_COLOR);
  // M badge
  addQuad([1.2, 0.42,-0.02],[1.2, 0.42, 0.02],[1.2, 0.5, 0.02],[1.2, 0.5,-0.02],BLUE_COLOR);

  // Wheels — build as flat tori approximation
  function addWheel(cx,cz,col){
    const NS=20,NR=12,OR=0.36,IR=0.26,WW=0.12;
    for(let i=0;i<NS;i++){
      const a0=i/NS*Math.PI*2,a1=(i+1)/NS*Math.PI*2;
      const [ca0,sa0,ca1,sa1]=[Math.cos(a0),Math.sin(a0),Math.cos(a1),Math.sin(a1)];
      // outer rim
      const p=[[cx,OR*sa0,cz+ca0*WW],[cx,OR*sa1,cz+ca1*WW],[cx,OR*sa1,cz-ca1*WW],[cx,OR*sa0,cz-ca0*WW]];
      addQuad(p[0],p[1],p[2],p[3],col);
      // tire
      addQuad([cx,OR*sa0,cz+ca0*WW],[cx,OR*sa1,cz+ca1*WW],[cx+.06,OR*sa1,cz+ca1*WW],[cx+.06,OR*sa0,cz+ca0*WW],[0.06,0.06,0.06]);
      addQuad([cx,OR*sa0,cz-ca0*WW],[cx,OR*sa1,cz-ca1*WW],[cx+.06,OR*sa1,cz-ca1*WW],[cx+.06,OR*sa0,cz-ca0*WW],[0.06,0.06,0.06]);
      // spoke
      if(i%4===0){
        const sp=[[cx-.01,0.06,cz],[cx+.01,0.06,cz],[cx+.01,OR*sa0,cz+ca0*.01],[cx-.01,OR*sa0,cz+ca0*.01]];
        addQuad(sp[0],sp[1],sp[2],sp[3],CHROME);
      }
      // center cap
      addQuad([cx-.01,-.05,cz-.05],[cx+.01,-.05,cz-.05],[cx+.01,-.05,cz+.05],[cx-.01,-.05,cz+.05],BLUE_COLOR);
    }
  }
  addWheel(-1.4,-0.,CHROME);
  addWheel( 1.4,-0.,CHROME);

  const pos=new Float32Array(verts);
  const nor=new Float32Array(norms);
  const clr=new Float32Array(cols);

  function buf(data,loc,size){
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const a=gl.getAttribLocation(prog,loc);
    gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,0,0);
  }
  buf(pos,'aP',3);buf(nor,'aN',3);buf(clr,'aC',3);

  const uMVP=gl.getUniformLocation(prog,'uMVP');
  const uNM=gl.getUniformLocation(prog,'uNM');
  const uLight=gl.getUniformLocation(prog,'uLight');

  function mul(a,b){const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[i*4+k]*b[k*4+j];r[i*4+j]=s;}return r;}
  function rotY(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,s,0,0,1,0,0,-s,0,c,0,0,0,0,1]);}
  function rotX(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,-s,0,0,s,c,0,0,0,0,1]);}
  function trans(x,y,z){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);}
  function persp(fov,asp,n,f){const t=1/Math.tan(fov/2),nf=1/(n-f);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)*nf,-1,0,0,2*f*n*nf,0]);}
  function transpose4(m){return new Float32Array([m[0],m[4],m[8],m[12],m[1],m[5],m[9],m[13],m[2],m[6],m[10],m[14],m[3],m[7],m[11],m[15]]);}

  let rotYaw=0.3,rotPit=-.15,zoom=5.5;
  let dragging=false,lastX=0,lastY=0;
  c.addEventListener('mousedown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY});
  window.addEventListener('mousemove',e=>{if(!dragging)return;rotYaw+=(e.clientX-lastX)*.012;rotPit+=(e.clientY-lastY)*.008;rotPit=Math.max(-.5,Math.min(.5,rotPit));lastX=e.clientX;lastY=e.clientY});
  window.addEventListener('mouseup',()=>dragging=false);
  c.addEventListener('touchstart',e=>{dragging=true;lastX=e.touches[0].clientX;lastY=e.touches[0].clientY;e.preventDefault()},{passive:false});
  window.addEventListener('touchmove',e=>{if(!dragging)return;rotYaw+=(e.touches[0].clientX-lastX)*.012;rotPit+=(e.touches[0].clientY-lastY)*.008;rotPit=Math.max(-.5,Math.min(.5,rotPit));lastX=e.touches[0].clientX;lastY=e.touches[0].clientY},{passive:true});
  window.addEventListener('touchend',()=>dragging=false);
  c.addEventListener('wheel',e=>{zoom=Math.max(3,Math.min(9,zoom+e.deltaY*.01));e.preventDefault()},{passive:false});

  let autoRot=0;
  function frame(){
    if(!dragging)autoRot+=.003;
    gl.viewport(0,0,c.width,c.height);
    gl.clearColor(.02,.02,.03,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    const asp=c.width/c.height;
    const P=persp(Math.PI/4,asp,.1,50);
    const T=trans(0,-.1,-zoom);
    const RY=rotY(dragging?rotYaw:autoRot);
    const RX=rotX(rotPit);
    const MV=mul(T,mul(RY,RX));
    const MVP=mul(P,MV);
    gl.uniformMatrix4fv(uMVP,false,MVP);
    gl.uniformMatrix4fv(uNM,false,transpose4(MV));
    gl.uniform3f(uLight,3,4,4);
    gl.drawArrays(gl.TRIANGLES,0,verts.length/3);
    requestAnimationFrame(frame);
  }
  frame();
})();

/* ── COLOR SELECTOR ── */
let currentColor='#1a1a1a';
(function(){
  const c=document.getElementById('color-canvas');
  c.width=c.offsetWidth*devicePixelRatio||600;c.height=340*devicePixelRatio;
  c.style.width='100%';c.style.height='340px';
  drawColorCar();
})();
function drawColorCar(){
  const c=document.getElementById('color-canvas');
  const ctx=c.getContext('2d');
  const W=c.width/devicePixelRatio,H=c.height/devicePixelRatio;
  ctx.clearRect(0,0,c.width,c.height);
  // background
  const bg=ctx.createRadialGradient(W*.5,H*.7,10,W*.5,H*.5,W*.6);
  bg.addColorStop(0,'rgba(0,174,239,0.06)');bg.addColorStop(1,'rgba(8,8,8,0)');
  ctx.fillStyle='#0a0a0a';ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);

  const s=devicePixelRatio;
  ctx.save();ctx.scale(s,s);

  // shadow
  const sh=ctx.createRadialGradient(W*.5,H*.88,5,W*.5,H*.88,W*.4);
  sh.addColorStop(0,'rgba(0,0,0,.7)');sh.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=sh;ctx.fillRect(0,0,W,H);

  // car body
  ctx.save();ctx.translate(W*.5,H*.5);
  const cx=0,cy=20,scale=1;

  // body gradient
  const bGrad=ctx.createLinearGradient(-180,-60,180,60);
  bGrad.addColorStop(0,shadeColor(currentColor,-40));
  bGrad.addColorStop(.4,currentColor);
  bGrad.addColorStop(.7,shadeColor(currentColor,-20));
  bGrad.addColorStop(1,shadeColor(currentColor,-60));

  // main body
  ctx.beginPath();
  ctx.moveTo(-170,30);ctx.bezierCurveTo(-170,-10,-140,-30,-80,-50);
  ctx.bezierCurveTo(-20,-70,20,-90,60,-95);ctx.bezierCurveTo(100,-100,140,-90,165,-60);
  ctx.bezierCurveTo(185,-40,190,-20,188,10);ctx.lineTo(188,40);ctx.lineTo(-170,40);
  ctx.closePath();
  ctx.fillStyle=bGrad;ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.06)';ctx.lineWidth=1;ctx.stroke();

  // roof
  ctx.beginPath();
  ctx.moveTo(-60,-50);ctx.bezierCurveTo(-20,-70,20,-90,60,-95);
  ctx.bezierCurveTo(100,-100,130,-88,155,-68);
  ctx.lineTo(130,-58);ctx.bezierCurveTo(100,-72,70,-80,40,-78);
  ctx.bezierCurveTo(10,-76,-15,-68,-50,-60);ctx.closePath();
  ctx.fillStyle=shadeColor(currentColor,-30);ctx.fill();

  // windshield
  ctx.beginPath();
  ctx.moveTo(80,-95);ctx.bezierCurveTo(100,-96,140,-88,155,-68);
  ctx.lineTo(125,-60);ctx.bezierCurveTo(108,-70,90,-76,75,-75);ctx.closePath();
  const gGrad=ctx.createLinearGradient(75,-96,130,-60);
  gGrad.addColorStop(0,'rgba(0,100,160,.8)');gGrad.addColorStop(1,'rgba(0,40,80,.6)');
  ctx.fillStyle=gGrad;ctx.fill();
  ctx.strokeStyle='rgba(0,174,239,.2)';ctx.lineWidth=1;ctx.stroke();
  // windshield highlight
  ctx.beginPath();ctx.moveTo(95,-90);ctx.lineTo(105,-78);
  ctx.strokeStyle='rgba(255,255,255,.12)';ctx.lineWidth=2;ctx.stroke();

  // rear glass
  ctx.beginPath();
  ctx.moveTo(-60,-50);ctx.bezierCurveTo(-20,-70,10,-80,40,-78);
  ctx.lineTo(30,-62);ctx.bezierCurveTo(5,-64,-18,-56,-55,-46);ctx.closePath();
  ctx.fillStyle='rgba(0,40,80,.6)';ctx.fill();

  // headlight
  ctx.beginPath();ctx.moveTo(183,-5);ctx.bezierCurveTo(188,-8,192,-2,190,10);ctx.lineTo(183,8);ctx.closePath();
  ctx.fillStyle='#00AEEF';ctx.fill();
  ctx.shadowColor='#00AEEF';ctx.shadowBlur=12;
  ctx.fill();ctx.shadowBlur=0;

  // taillight
  ctx.beginPath();ctx.moveTo(-168,10);ctx.bezierCurveTo(-176,8,-178,18,-172,28);ctx.lineTo(-168,28);ctx.closePath();
  ctx.fillStyle='#D90429';ctx.shadowColor='#D90429';ctx.shadowBlur=10;
  ctx.fill();ctx.shadowBlur=0;

  // grille
  for(let i=0;i<4;i++){
    ctx.fillStyle=i%2===0?'rgba(0,174,239,.5)':'rgba(0,130,180,.3)';
    ctx.fillRect(175,-15+i*10,14,6);
  }

  // door lines
  ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(10,-52);ctx.lineTo(12,40);ctx.stroke();
  ctx.beginPath();ctx.moveTo(100,-76);ctx.lineTo(102,40);ctx.stroke();

  // wheels
  function wheel(wx,wy){
    // tire
    ctx.beginPath();ctx.arc(wx,wy,38,0,Math.PI*2);
    ctx.fillStyle='#111';ctx.fill();
    ctx.strokeStyle='#1a1a1a';ctx.lineWidth=2;ctx.stroke();
    // rim
    ctx.beginPath();ctx.arc(wx,wy,28,0,Math.PI*2);
    ctx.fillStyle='#1e1e1e';ctx.fill();
    // spokes
    for(let i=0;i<5;i++){
      const ang=i/5*Math.PI*2;
      ctx.beginPath();ctx.moveTo(wx,wy);
      ctx.lineTo(wx+Math.cos(ang)*26,wy+Math.sin(ang)*26);
      ctx.strokeStyle='#333';ctx.lineWidth=5;ctx.stroke();
    }
    // center
    ctx.beginPath();ctx.arc(wx,wy,6,0,Math.PI*2);
    ctx.fillStyle='#00AEEF';ctx.fill();
    // brake caliper
    ctx.beginPath();ctx.arc(wx,wy,20,-.8,.8);
    ctx.strokeStyle='rgba(200,30,30,.8)';ctx.lineWidth=5;ctx.stroke();
  }
  wheel(140,70);wheel(-100,70);

  // reflection highlight on body
  ctx.beginPath();
  ctx.moveTo(50,-70);ctx.bezierCurveTo(80,-80,140,-72,165,-55);
  ctx.strokeStyle='rgba(255,255,255,.08)';ctx.lineWidth=4;ctx.stroke();

  ctx.restore();
  ctx.restore();
}

function shadeColor(color,amt){
  const num=parseInt(color.replace('#',''),16);
  const r=Math.min(255,Math.max(0,(num>>16)+amt));
  const g=Math.min(255,Math.max(0,((num>>8)&0xFF)+amt));
  const b=Math.min(255,Math.max(0,(num&0xFF)+amt));
  return '#'+(r<<16|g<<8|b).toString(16).padStart(6,'0');
}

function pickColor(el){
  document.querySelectorAll('.swatch').forEach(s=>s.classList.remove('active'));
  el.classList.add('active');
  currentColor=el.dataset.color;
  document.getElementById('color-name').textContent=el.dataset.name;
  document.getElementById('color-desc').textContent=el.dataset.desc;
  drawColorCar();
}

/* ── COUNTER ANIMATION ── */
function animCount(el,target,dec=false){
  const dur=1800,start=performance.now();
  function step(now){
    const p=Math.min((now-start)/dur,1);
    const e=1-Math.pow(1-p,3);
    el.textContent=dec?'5':''+Math.round(e*target);
    if(p<1)requestAnimationFrame(step);
    else el.textContent=dec?'5':''+target;
  }
  requestAnimationFrame(step);
}
const specObs=new IntersectionObserver(entries=>{
  entries.forEach(e=>{
    if(e.isIntersecting){
      animCount(document.getElementById('c1'),503);
      animCount(document.getElementById('c2'),650);
      animCount(document.getElementById('c3'),3);
      animCount(document.getElementById('c3d'),5);
      animCount(document.getElementById('c4'),290);
      specObs.disconnect();
    }
  });
},{threshold:.3});
specObs.observe(document.getElementById('specs'));

/* ── VIDEO CANVAS ── */
(function(){
  const c=document.getElementById('vid-canvas');
  const ctx=c.getContext('2d');
  let playing=false,t=0;
  function resize(){c.width=c.offsetWidth*devicePixelRatio;c.height=c.offsetHeight*devicePixelRatio;ctx.scale(devicePixelRatio,devicePixelRatio)}
  resize();window.addEventListener('resize',resize);
  const W=()=>c.offsetWidth,H=()=>c.offsetHeight;

  // road particles
  const particles=Array.from({length:60},()=>({x:Math.random()*1200,y:Math.random()*600,vx:-(Math.random()*15+8),vy:(Math.random()-.5)*2,life:Math.random()}));

  document.getElementById('vid-overlay').addEventListener('click',function(){
    playing=!playing;
    this.style.background=playing?'rgba(0,0,0,0)':'rgba(0,0,0,.35)';
    this.querySelector('.play-ring div').style.borderLeftColor=playing?'transparent':'var(--blue)';
    this.style.pointerEvents=playing?'none':'auto';
    if(playing)this.style.opacity='0';
    else this.style.opacity='1';
  });

  function draw(){
    const W_=W(),H_=H();
    if(playing){
      ctx.fillStyle='rgba(5,5,8,.12)';ctx.fillRect(0,0,W_,H_);
      // speed streaks
      particles.forEach(p=>{
        p.x+=p.vx;p.y+=p.vy;
        if(p.x<-200)p.x=W_+50;
        if(p.y<0||p.y>H_)p.y=Math.random()*H_;
        const alpha=.15+p.life*.3;
        ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.abs(p.vx)*2.5,p.y);
        ctx.strokeStyle=`rgba(0,174,239,${alpha})`;ctx.lineWidth=.8;ctx.stroke();
      });
      // road glow
      const rg=ctx.createLinearGradient(0,H_*.6,0,H_);
      rg.addColorStop(0,'rgba(0,174,239,0)');rg.addColorStop(1,'rgba(0,174,239,0.03)');
      ctx.fillStyle=rg;ctx.fillRect(0,0,W_,H_);
      // speedometer style circle
      ctx.save();ctx.translate(W_-80,H_-80);
      ctx.beginPath();ctx.arc(0,0,40,0,Math.PI*2);
      ctx.strokeStyle='rgba(0,174,239,.15)';ctx.lineWidth=1;ctx.stroke();
      const prog=(t%200)/200*Math.PI*2;
      ctx.beginPath();ctx.arc(0,0,40,-Math.PI/2,-Math.PI/2+prog);
      ctx.strokeStyle='rgba(0,174,239,.8)';ctx.lineWidth=2;ctx.stroke();
      ctx.fillStyle='rgba(0,174,239,.8)';ctx.font='bold 10px Inter';ctx.textAlign='center';
      ctx.fillText(Math.round((t%200)/200*290)+' km/h',0,4);
      ctx.restore();
      t++;
    } else {
      ctx.fillStyle='rgba(5,5,8,.95)';ctx.fillRect(0,0,W_,H_);
      ctx.fillStyle='rgba(0,174,239,.3)';ctx.font=`bold ${Math.min(W_*.08,60)}px Bebas Neue`;
      ctx.textAlign='center';ctx.fillText('FEEL THE SOUND. SEE THE SPEED.',W_/2,H_/2);
      ctx.fillStyle='rgba(255,255,255,.2)';ctx.font=`${Math.min(W_*.03,18)}px Inter`;
      ctx.fillText('Click ▶ to play',W_/2,H_/2+36);
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ── CTA CANVAS ── */
(function(){
  const c=document.getElementById('cta-canvas');
  const ctx=c.getContext('2d');
  function resize(){c.width=c.offsetWidth;c.height=c.offsetHeight}
  resize();window.addEventListener('resize',resize);
  let t=0;
  function draw(){
    ctx.clearRect(0,0,c.width,c.height);
    const W=c.width,H=c.height;
    // concentric rings
    for(let i=0;i<5;i++){
      const r=100+i*80+(Math.sin(t*.02+i)*20);
      ctx.beginPath();ctx.arc(W*.5,H*.5,r,0,Math.PI*2);
      ctx.strokeStyle=`rgba(0,174,239,${.06-i*.01})`;ctx.lineWidth=1;ctx.stroke();
    }
    // rotating lines
    ctx.save();ctx.translate(W*.5,H*.5);ctx.rotate(t*.004);
    for(let i=0;i<8;i++){
      const ang=i/8*Math.PI*2;
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.lineTo(Math.cos(ang)*W*.5,Math.sin(ang)*W*.5);
      ctx.strokeStyle='rgba(0,174,239,.02)';ctx.lineWidth=1;ctx.stroke();
    }
    ctx.restore();
    t++;requestAnimationFrame(draw);
  }
  draw();
})();
