import*as e from"https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";const B=`uniform float uT, uThick, uRough, uCrack, uPatch, uHot;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
  float fbm(vec2 p){ float s = 0.0, a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= .5; } return s; }
  vec2 vor(vec2 p){ vec2 n = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 o = vec2(hash(n + g), hash(n + g + 19.7));
      vec2 r = g + o - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    return vec2(sqrt(d1), sqrt(d2)); }
  float dome(vec2 q){ return -q.x * q.x * .0016 - q.y * q.y * .0012; }
  float crackM(vec2 q){ vec2 c = vor(q * .045 + vec2(3.7, 1.3)); float e = c.y - c.x;
    float m = 1.0 - smoothstep(0.0, .015 + .09 * uCrack, e); float g = smoothstep(.38, .62, fbm(q * .02 + 3.1));
    return m * smoothstep(0.0, .3, uCrack) * mix(.15, 1.0, g); }
  float patchM(vec2 q){ return smoothstep(.52, .7, fbm(q * .016 + 7.0)) * uPatch; }
  float thick(vec2 q){ float th = uThick * (1.0 - .8 * patchM(q)); float r = (fbm(q * .07) - .5) * 4.2 * uRough;
    return max(.35, th + r * (.4 + .6 * th / 14.0) - crackM(q) * th * 1.1 + .02 * sin(q.x * .2 + uT * 1.5)); }`,se=B+`
  varying vec3 vW; varying vec2 vQ; varying float vTh;
  void main(){ vec2 q = position.xz; float th = thick(q); vec3 p = vec3(q.x, dome(q) + th, q.y);
    vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vQ = q; vTh = th; gl_Position = projectionMatrix * viewMatrix * w; }`,le=B+`
  uniform vec3 uLight; varying vec3 vW; varying vec2 vQ; varying float vTh;
  void main(){ vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0.0) n = -n;
    vec3 v = normalize(cameraPosition - vW), l = normalize(uLight), h = normalize(l + v);
    float cm = crackM(vQ), pm = patchM(vQ), gr = fbm(vQ * .09);
    vec3 healthy = mix(vec3(.66, .84, .98), vec3(.90, .97, 1.0), gr);
    vec3 worn = mix(vec3(.72, .66, .52), vec3(.90, .84, .70), gr);
    vec3 c = mix(healthy, worn, uRough * .85);
    c = mix(c, vec3(.42, .52, .70), pm * .6);                              // thin patch: bone shows through
    float pulse = .5 + .5 * sin(uT * 4.0);
    vec3 crackC = mix(vec3(.10, .06, .10), vec3(1.0, .28, .18) * (1.0 + .6 * pulse), uHot);
    c = mix(c, crackC, cm);
    c = mix(c, vec3(.95, .35, .32), uHot * (.22 + .12 * pulse) * (1.0 - cm));
    float gloss = 1.0 - .85 * uRough;
    float dif = .45 + .55 * max(dot(n, l), 0.0), spec = pow(max(dot(n, h), 0.0), mix(18.0, 90.0, gloss)) * (.25 + .9 * gloss);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 col = c * dif + vec3(spec) * (1.0 - cm) + vec3(.5, .8, 1.0) * fres * .35 * gloss + crackC * cm * uHot * .8;
    gl_FragColor = vec4(col, 1.0); }`,ue=B+`
  attribute float aTop; varying float vRel; varying float vTh; varying vec3 vW;
  void main(){ vec2 q = position.xz; float th = thick(q), d = dome(q); float y = mix(d - 30.0, d + th, aTop);
    vRel = y - d; vTh = th; vec4 w = modelMatrix * vec4(q.x, y, q.y, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,ve=B+`
  uniform float uShade; varying float vRel; varying float vTh; varying vec3 vW;
  void main(){ vec3 c; float pulse = .5 + .5 * sin(uT * 4.0);
    if (vRel > 0.0) {
      float s = .5 + .5 * sin(vRel * 2.4 + fbm(vW.xz * .08) * 3.0);
      c = mix(vec3(.62, .80, .96), vec3(.90, .97, 1.0), s * .4 + clamp(vRel / max(vTh, 1.0), 0.0, 1.0) * .5);
      c = mix(c, vec3(.80, .72, .56), uRough * .7); c = mix(c, vec3(.95, .35, .32), uHot * (.25 + .15 * pulse));
    } else {
      vec2 cc = vor(vec2(vW.x + vW.z, vW.y) * .2); float pore = smoothstep(.06, .3, cc.x);
      c = mix(vec3(.03, .10, .24), vec3(.26, .52, .88), pore);
      c = mix(c, vec3(.95, .28, .26), uHot * exp(vRel / 9.0) * (.55 + .25 * pulse));   // inflamed bone just below
    }
    c += vec3(.6, .9, 1.0) * exp(-pow(vRel / .7, 2.0)) * .7;                          // tidemark
    float a = smoothstep(-30.0, -17.0, vRel);
    gl_FragColor = vec4(c * uShade, a); }`,de=`attribute float aSeed; uniform float uT, uOp, uSize, uMode, uBase; varying float vA;
  float dome(vec2 q){ return -q.x * q.x * .0016 - q.y * q.y * .0012; }
  void main(){ vec3 p = position; float k = fract(uT * (.12 + aSeed * .18) + aSeed * 7.0);
    if (uMode < .5) { p.x = mod(p.x + uT * (16.0 + aSeed * 14.0) + 110.0, 220.0) - 110.0; p.y = dome(p.xz) + uBase + 1.6 + sin(uT * 2.0 + aSeed * 20.0) * 1.2;
      vA = uOp * (.35 + .65 * fract(aSeed * 5.3)) * smoothstep(110.0, 85.0, abs(p.x)); }
    else { p.y = dome(p.xz) + uBase + k * 60.0; p.x += sin(uT + aSeed * 40.0) * 5.0; vA = uOp * sin(k * 3.14159); }
    vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = uSize * (300.0 / -mv.z) * (.6 + aSeed); gl_Position = projectionMatrix * mv; }`,fe=`uniform vec3 uCol; uniform float uRing; varying float vA;
  void main(){ float r = length(gl_PointCoord - .5); float a = mix(smoothstep(.5, .0, r), smoothstep(.5, .3, r) * (.4 + .6 * smoothstep(.15, .35, r)), uRing) * vA;
    if (a < .01) discard; gl_FragColor = vec4(uCol, a); }`;function ie(d,s,r){const i=document.createElement("canvas");i.width=i.height=128;const c=i.getContext("2d"),p=c.createRadialGradient(64,64,0,64,64,64);p.addColorStop(0,`rgba(${d},${s},${r},.95)`),p.addColorStop(.35,`rgba(${d},${s},${r},.35)`),p.addColorStop(1,`rgba(${d},${s},${r},0)`),c.fillStyle=p,c.fillRect(0,0,128,128);const S=new e.CanvasTexture(i);return S.colorSpace=e.SRGBColorSpace,S}export async function mount(d){const s=d.querySelector("canvas");if(!s)return;const r=Math.min(innerWidth,innerHeight)<700,i=110,c=75,p=14,S=new e.Scene,R=new e.Group;S.add(R);const m={uT:{value:0},uThick:{value:p},uRough:{value:0},uCrack:{value:0},uPatch:{value:0},uHot:{value:0}},V=new e.PlaneGeometry(i*2,c*2,r?130:190,r?88:130);V.rotateX(-Math.PI/2);const N=Object.assign({uLight:{value:new e.Vector3(-.4,.9,.5)}},m),Q=new e.Mesh(V,new e.ShaderMaterial({vertexShader:se,fragmentShader:le,uniforms:N,extensions:{derivatives:!0}}));Q.renderOrder=2,R.add(Q);const _=(t,a,n,o,y)=>{const l=new Float32Array(1026),g=new Float32Array(342),b=[];for(let v=0;v<=170;v++){const P=v/170,A=t+(n-t)*P,M=a+(o-a)*P;if(l.set([A,0,M,A,0,M],v*6),g[v*2]=1,g[v*2+1]=0,v<170){const w=v*2;b.push(w,w+1,w+2,w+1,w+3,w+2)}}const x=new e.BufferGeometry;x.setAttribute("position",new e.BufferAttribute(l,3)),x.setAttribute("aTop",new e.BufferAttribute(g,1)),x.setIndex(b);const u=new e.Mesh(x,new e.ShaderMaterial({vertexShader:ue,fragmentShader:ve,transparent:!0,side:e.DoubleSide,uniforms:Object.assign({uShade:{value:y}},m)}));u.renderOrder=1,R.add(u)};_(-i,c,i,c,1),_(-i,-c,-i,c,.72),_(i,c,i,-c,.6);let I=3;const F=()=>((I=I*16807%2147483647)-1)/2147483646,L=(t,a,n,o,y)=>{const h=new Float32Array(t*3),l=new Float32Array(t);for(let u=0;u<t;u++)h[u*3]=(F()*2-1)*i*.95,h[u*3+2]=(F()*2-1)*c*.9,l[u]=F();const g=new e.BufferGeometry;g.setAttribute("position",new e.BufferAttribute(h,3)),g.setAttribute("aSeed",new e.BufferAttribute(l,1));const b={uT:m.uT,uOp:{value:0},uSize:{value:o},uMode:{value:n},uBase:{value:p},uCol:{value:new e.Color(a)},uRing:{value:y}},x=new e.Points(g,new e.ShaderMaterial({vertexShader:de,fragmentShader:fe,transparent:!0,depthWrite:!1,blending:e.AdditiveBlending,uniforms:b}));return x.renderOrder=5,R.add(x),b},U=L(r?90:150,10478847,0,r?7:8,0),D=L(r?40:60,15852226,1,r?6:7,0),X=L(r?36:54,16734794,1,r?16:18,1),O=new e.Sprite(new e.SpriteMaterial({map:ie(120,200,255),transparent:!0,depthTest:!1,depthWrite:!1,blending:e.AdditiveBlending,opacity:.35}));O.scale.set(420,260,1),O.position.set(0,-10,-60),O.renderOrder=0,S.add(O);const k=new e.Sprite(new e.SpriteMaterial({map:ie(255,70,60),transparent:!0,depthTest:!1,depthWrite:!1,blending:e.AdditiveBlending,opacity:0}));k.scale.set(300,170,1),k.position.set(0,4,0),k.renderOrder=6,R.add(k);const T=new e.WebGLRenderer({canvas:s,alpha:!0,antialias:!0,powerPreference:"low-power"});T.setClearColor(0,0),T.setPixelRatio(Math.min(window.devicePixelRatio||1,r?1.5:1.75)),T.outputColorSpace=e.SRGBColorSpace;const f=new e.PerspectiveCamera(30,1,5,5e3);let H=0,j=0,q=0;const Z=d.querySelector(".cd-tear__read"),W=()=>{const t=s.clientWidth||1,a=s.clientHeight||1;if(t===H&&a===j)return;H=t,j=a,T.setSize(t,a,!1),f.aspect=t/a;const n=s.getBoundingClientRect(),o=Z?Z.getBoundingClientRect():null;q=o&&o.bottom>n.top+20&&o.top<n.bottom-20?Math.max(0,Math.min(t*.45,o.right-n.left+8)):0,f.aspect=t/a,q?f.setViewOffset(t,a,-q/2,0,t,a):f.clearViewOffset(),f.updateProjectionMatrix()};W(),"ResizeObserver"in window&&new ResizeObserver(W).observe(s);const J=d.querySelector("[data-twist]"),ne=[...d.querySelectorAll("[data-phase]")],C=(t,a,n)=>{const o=Math.min(1,Math.max(0,(n-t)/(a-t)));return o*o*(3-2*o)},ce=10;let K=-1,Y=-1;function ee(t){const a=t%ce,n=1-C(8.7,9.8,a),o=C(2.2,4,a)*n,y=C(4.2,6,a)*n,h=C(6.4,7,a)*n,l=p-(4*o+5*y+2*h),g=.5+.5*Math.sin(t*4);m.uT.value=t,m.uThick.value=l,m.uRough.value=o,m.uCrack.value=y,m.uPatch.value=y,m.uHot.value=h,U.uOp.value=.9*(1-o)*C(.2,.8,a),U.uBase.value=l,D.uOp.value=.8*y*(1-h*.6),D.uBase.value=l,X.uOp.value=.85*h,X.uBase.value=l,k.material.opacity=.45*h*(.6+.4*g),N.uLight.value.set(Math.sin(t*.5)*.8,.9,.45+.3*Math.cos(t*.5)),R.rotation.y=Math.sin(t*.32)*.26-.12;const b=q?232:300,x=q?170:220,u=Math.tan(e.MathUtils.degToRad(f.fov/2)),v=Math.max(x/2/u,b/2/u/((H-q)/Math.max(1,j))),P=e.MathUtils.degToRad(34+4*Math.sin(t*.27));f.position.set(0,Math.sin(P)*v-4,Math.cos(P)*v),f.lookAt(0,-4,0);const A=Math.round(l/p*100);J&&A!==K&&(J.textContent=A,K=A);const M=a<.3||a>8.7?0:a<2.2?1:a<4.2?2:a<6.4?3:4;M!==Y&&(ne.forEach(w=>w.classList.toggle("is-on",+w.getAttribute("data-phase")<=M&&M>0)),d.classList.toggle("is-torn",M===4),Y=M)}const te=new e.Clock;let z=0,G=0,E=!0,ae=!1;const oe=matchMedia("(prefers-reduced-motion: reduce)").matches;function re(){z=0,!(!E||document.hidden)&&(G+=Math.min(.1,te.getDelta()),W(),ee(oe?5.6:G),T.render(S,f),ae||(ae=!0,d.classList.add("is-3d")),oe||(z=requestAnimationFrame(re)))}/[?&]msc-debug\b/.test(location.search)&&(window.__oaWearAt=t=>{G=t,W(),ee(t),T.render(S,f)});const $=()=>{z||(te.getDelta(),z=requestAnimationFrame(re))};"IntersectionObserver"in window&&new IntersectionObserver(t=>{E=t[0].isIntersecting,E&&$()},{rootMargin:"60px"}).observe(s),document.addEventListener("visibilitychange",()=>{document.hidden||$()}),$()}
