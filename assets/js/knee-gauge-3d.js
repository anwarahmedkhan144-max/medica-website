import*as t from"https://cdn.jsdelivr.net/npm/three@0.160.0/+esm";import{GLTFLoader as me}from"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js/+esm";import{MeshoptDecoder as ue}from"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js/+esm";import{fitKneeBones as pe}from"../knee-hero/knee-bones.js";const $=Math.PI/180,fe=`
  #include <common>
  #include <skinning_pars_vertex>
  varying vec3 vN; varying vec3 vV;
  void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.0);
    vN = normalize(mat3(modelMatrix) * objectNormal); vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`,he=`
  uniform float uBack;
  varying vec3 vN; varying vec3 vV;
  void main(){
    vec3 n = normalize(vN), v = normalize(vV); if (uBack > .5) n = -n;
    float ndv = abs(dot(n, v)), f = pow(1.0 - ndv, 3.0);
    vec3 r = reflect(-v, n);
    float env = smoothstep(.35, .95, r.y) * .7 + smoothstep(.82, .98, abs(r.x)) * .5 + pow(max(dot(r, normalize(vec3(-.6, 1., .8))), 0.), 28.) * 1.2;
    vec3 c = mix(vec3(.66, .84, 1.0), vec3(1.0), f) + env * vec3(.9, .97, 1.0);
    gl_FragColor = vec4(c, clamp((.04 + f * .8 + env * .3) * (uBack > .5 ? .5 : 1.0), 0., 1.));
  }`,ee=`
  varying vec3 vN; varying vec3 vV; varying vec3 vW; varying vec2 vUv;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`,ge=`
  uniform vec3 uKnee; uniform float uKR;
  varying vec3 vN; varying vec3 vV; varying vec3 vW;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5);
    vec3 p = vW * 30.0;
    float grain = .5 + .5 * sin(p.x * 3.1 + sin(p.y * 2.3)) * sin(p.y * 4.7 + sin(p.z * 2.9)) * sin(p.z * 3.7 + p.x);
    float d = length(vW - uKnee) / uKR, warm = exp(-d * d);
    vec3 ice = vec3(.62, .86, 1.0);
    vec3 c = mix(mix(ice * .6, ice, grain), vec3(.9, .98, 1.0), warm * .8);
    c = mix(c, vec3(1.0), f * .6);
    gl_FragColor = vec4(c, clamp(.3 + .5 * f + warm * .35 + grain * .06, 0., 1.));
  }`,ye=`
  varying vec3 vN; varying vec3 vV; varying vec2 vUv;
  void main(){
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.6);
    float s = .5 + .5 * sin(vUv.x * 6.2832 * 26.0 + sin(vUv.y * 9.0) * .8), fib = smoothstep(.72, 1.0, s);
    float belly = smoothstep(0.0, .28, vUv.y) * smoothstep(1.0, .72, vUv.y);
    vec3 c = mix(vec3(.92, .9, .9), mix(vec3(.78, .2, .22), vec3(1.0, .56, .46), clamp(f * .8 + fib * .45, 0., 1.)), belly);
    gl_FragColor = vec4(c, clamp((.2 + f * .5 + fib * .24 * belly) * (.35 + .65 * belly), 0., 1.));
  }`;export async function mount(o){const te=o.querySelector("svg"),m=document.createElement("canvas");m.className="cd-gauge__3d",m.setAttribute("aria-hidden","true"),o.insertBefore(m,o.firstChild);const q=new URL(o.getAttribute("data-model"),document.baseURI).href,x=new t.WebGLRenderer({canvas:m,alpha:!0,antialias:!0});x.setClearColor(0,0),x.setPixelRatio(Math.min(devicePixelRatio||1,1.75)),x.outputColorSpace=t.SRGBColorSpace;const W=new t.Scene,i=new t.PerspectiveCamera(24,1,.01,50),O=new me().setMeshoptDecoder(ue),[ne,oe]=await Promise.all([O.loadAsync(q),O.loadAsync(new URL("knee-bones.glb",q).href)]),d=ne.scene;W.add(d);let a=null;d.traverse(e=>{e.isSkinnedMesh&&!a&&(a=e),e.isMesh&&(e.frustumCulled=!1)});const s=e=>d.getObjectByName(e),n={thigh:s("RightUpLeg"),shin:s("RightLeg"),foot:s("RightFoot"),lThigh:s("LeftUpLeg"),head:s("Head"),headFront:s("headfront")};d.updateMatrixWorld(!0);const v=e=>e.getWorldPosition(new t.Vector3),L=new t.Vector3(0,1,0),b=v(n.headFront).sub(v(n.head)).setY(0).normalize(),P=new t.Vector3().crossVectors(b,L).normalize();n.lThigh&&n.lThigh.scale.setScalar(.001);const I=s("Spine")||s("Hips")&&s("Hips").children.find(e=>e.isBone&&/spine/i.test(e.name));I&&I.scale.setScalar(.001);const T=e=>new t.ShaderMaterial({vertexShader:fe,fragmentShader:he,transparent:!0,depthWrite:!1,side:e?t.BackSide:t.FrontSide,uniforms:{uBack:{value:e?1:0}}});a.material=T(!1),a.renderOrder=3;const u=new t.SkinnedMesh(a.geometry,T(!0));u.bind(a.skeleton,a.bindMatrix),u.frustumCulled=!1,u.renderOrder=0,a.parent.add(u),u.position.copy(a.position),u.quaternion.copy(a.quaternion),u.scale.copy(a.scale);const M={uKnee:{value:new t.Vector3},uKR:{value:.06}},G=new t.ShaderMaterial({vertexShader:ee,fragmentShader:ge,transparent:!0,depthWrite:!1,side:t.DoubleSide,uniforms:M});pe(t,oe.scene,{thigh:n.thigh,shin:n.shin,foot:n.foot,front:b,material:G}),d.traverse(e=>{e.isMesh&&e.material===G&&(e.renderOrder=1)});const re=new t.ShaderMaterial({vertexShader:ee,fragmentShader:ye,transparent:!0,depthWrite:!1,side:t.DoubleSide}),D=(e,f)=>{const c=e&&e.children.find(y=>y.isBone);if(!c)return;const r=c.position.clone(),l=r.length();r.normalize();const h=e.getWorldQuaternion(new t.Quaternion).invert(),g=b.clone().applyQuaternion(h);g.sub(r.clone().multiplyScalar(g.dot(r))).normalize();const k=new t.Vector3().crossVectors(r,g),_=new t.Quaternion().setFromUnitVectors(L,r);for(const[y,N,J,ce,le]of f){const de=(N-y)*l,X=[];for(let S=0;S<=24;S++){const Z=S/24;X.push(new t.Vector2(S===0||S===24?1e-4:le*l*Math.max(.1,Math.pow(Math.sin(Math.PI*Math.min(1,Z*1.08)),.75)),Z*de))}const B=new t.LatheGeometry(X,36);B.applyQuaternion(_);const ve=g.clone().multiplyScalar(Math.cos(J)).add(k.clone().multiplyScalar(Math.sin(J)));B.translate(...r.clone().multiplyScalar(y*l).add(ve.multiplyScalar(ce*l)).toArray());const K=new t.Mesh(B,re);K.renderOrder=2,K.frustumCulled=!1,e.add(K)}};D(n.thigh,[[.06,.98,0,.085,.072],[.14,.93,-1.1,.075,.066],[.14,.93,1.1,.075,.062],[.1,.9,Math.PI,.07,.07]]),D(n.shin,[[0,.58,Math.PI-.35,.065,.066],[0,.52,Math.PI+.35,.062,.058],[.06,.8,.55,.045,.03]]);const U=n.shin.quaternion.clone(),E=(e,f,c,r)=>{e.quaternion.copy(f),e.updateMatrixWorld(!0);const l=e.parent.getWorldQuaternion(new t.Quaternion),h=l.clone().multiply(f);e.quaternion.copy(l.invert().multiply(new t.Quaternion().setFromAxisAngle(c,r).multiply(h)))},ae=(()=>{E(n.shin,U,P,.5),d.updateMatrixWorld(!0);const e=v(n.foot).sub(v(n.shin)).dot(b)<0?1:-1;return n.shin.quaternion.copy(U),e})();d.updateMatrixWorld(!0);const R=v(n.shin),Q=v(n.foot).distanceTo(R);M.uKR.value=Q*.16;const H=e=>{E(n.shin,U,P,e*$*ae),d.updateMatrixWorld(!0)};let w=1,p=1;const ie=new DOMPoint(250,150),se=new DOMPoint(250,298);function F(){w=o.clientWidth||1,p=o.clientHeight||1,x.setSize(w,p,!1),i.aspect=w/p;const e=te.getScreenCTM(),f=o.getBoundingClientRect();if(!e)return;const c=ie.matrixTransform(e),r=se.matrixTransform(e),l=c.x-f.left,h=c.y-f.top,g=Math.hypot(r.x-c.x,r.y-c.y),k=p*Q/(g*.74*2*Math.tan(i.fov*$/2));i.position.copy(R).addScaledVector(P,-k).addScaledVector(L,k*.02),i.up.set(0,1,0),i.lookAt(R),i.setViewOffset(w,p,-(l-w/2),-(h-p/2),w,p),i.updateProjectionMatrix();const _=g*.74,y=Math.max(0,h-_*.95),N=Math.max(y+1,h-_*.4);m.style.webkitMaskImage=m.style.maskImage="linear-gradient(180deg, transparent "+y.toFixed(0)+"px, #000 "+N.toFixed(0)+"px)"}M.uKnee.value.copy(R);let z=!0,V=0,C=-1;function j(){if(V=0,!z)return;const e=o._deg==null?0:o._deg;(e!==C||!o.classList.contains("is-3d"))&&(H(e),M.uKnee.value.copy(v(n.shin)),x.render(W,i),C=e),o.classList.add("is-3d"),V=requestAnimationFrame(j)}const A=()=>{!V&&z&&(V=requestAnimationFrame(j))};new IntersectionObserver(e=>{z=e[0].isIntersecting,z&&A()},{rootMargin:"80px"}).observe(o);const Y=()=>{F(),C=-1,A()};"ResizeObserver"in window?new ResizeObserver(Y).observe(o):addEventListener("resize",Y),F(),A(),/[?&]msc-debug/.test(location.search)&&(o._gaugeSnap=e=>(F(),H(e),M.uKnee.value.copy(v(n.shin)),x.render(W,i),m.toDataURL("image/png")))}
