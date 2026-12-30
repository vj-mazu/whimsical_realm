// How a picture is made: the world is drawn into a buffer that may be smaller than the screen (scale, for speed), enlarged with clean edges,
// then the fighters are drawn over it at full sharpness, and at the end colours are finished. Layer 0: the world, layer 1: fighters and their effects.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { lite, tiny, uNight, uRes, uOcc, NOTHING } from './materials.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', V2 = THREE.Vector2;
const DEPTH = `uniform highp sampler2D tD;uniform vec2 nf;uniform vec2 pj;float lz(vec2 p){float d=textureLod(tD,p,0.).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}`;
const quad = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false }));
/** enlarging: smooths stair steps along edges (as FXAA does), then brings back fine detail; shade in corners is laid on at the same time */
const ENLARGE = `varying vec2 u;uniform sampler2D tC,tA;uniform vec2 px2;uniform float on,sharp;${DEPTH}
float L(vec3 c){return dot(c,vec3(.3,.59,.11));}vec3 T(vec2 p){vec3 c=min(textureLod(tC,p,0.).rgb,vec3(60.));return c/(1.+L(c));}
void main(){vec3 c=T(u),nw=T(u+vec2(-.5,-.5)*px2),ne=T(u+vec2(.5,-.5)*px2),sw=T(u+vec2(-.5,.5)*px2),se=T(u+vec2(.5,.5)*px2);float a=L(nw),b=L(ne),d=L(sw),e=L(se),m=L(c),lo=min(m,min(min(a,b),min(d,e))),hi=max(m,max(max(a,b),max(d,e)));
vec3 avg=(nw+ne+sw+se)*.25;vec3 o=c;if(hi-lo>max(.035,hi*.11)){vec2 g=vec2(-((a+b)-(d+e)),(a+d)-(b+e));float r=max((a+b+d+e)*.03,.008);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-6.,6.)*px2;vec3 A=.5*(T(u-g*.1667)+T(u+g*.1667)),B=A*.5+.25*(T(u-g*.5)+T(u+g*.5));float q=L(B);o=(q<lo||q>hi)?A:B;}
vec3 mn=min(min(nw,ne),min(min(sw,se),c)),mx=max(max(nw,ne),max(max(sw,se),c));o=clamp(o+(c-avg)*sharp,mn,mx);o/=max(1.-L(o),.012);
if(on>.5){float s=textureLod(tA,u,0.).r,z=lz(u);s=mix(1.,s,1.-smoothstep(120.,380.,z));s=mix(s,1.,smoothstep(1.2,3.,L(o)));o*=mix(vec3(s*s),vec3(s),vec3(.55,.62,.75));}gl_FragColor=vec4(o,1.);}`;
/** the end: exposure and film curve, then the colour grade */
const FINISH = `varying vec2 u;uniform sampler2D tC;uniform float uNight,fade;\n#include <tonemapping_pars_fragment>\nvoid main(){vec3 c=AgXToneMapping(texture2D(tC,u).rgb);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
float l=dot(c,vec3(.299,.587,.114));{float st=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=max(mix(vec3(l),c,1.42-.3*st),0.);}c=mix(c,c*c*(3.-2.*c),.42);c*=mix(vec3(.97,1.,1.045),vec3(1.025,1.,.965),smoothstep(.15,.8,l));{float y=dot(c,vec3(.299,.587,.114)),warm=smoothstep(.0,.12,c.r-c.g);c=mix(c,y*vec3(.62,.92,1.45),.62*uNight*uNight*(1.-warm)*(1.-smoothstep(.35,.7,y)));}vec2 q=u-.5;c*=1.-dot(q,q)*.26;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`;
export function makePost(renderer, scene, camera) {
  // weak graphics: 4 bytes a point instead of 8 (no see-through value, which nothing here needs)
  const HF = lite ? { type: THREE.HalfFloatType, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' } : { type: THREE.HalfFloatType }, small = { minFilter: THREE.LinearFilter, depthBuffer: false }, sz = new V2(); let scale = tiny ? .7 : lite ? .66 : .85, ao = !lite;
  const world = new THREE.WebGLRenderTarget(4, 4, { ...HF, samples: lite ? 0 : 2, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), full = new THREE.WebGLRenderTarget(4, 4, { ...HF, samples: lite ? 2 : 4 }), a = lite ? null : new THREE.WebGLRenderTarget(4, 4, small), b = lite ? null : new THREE.WebGLRenderTarget(4, 4, small);
  const U = { tD: { value: world.depthTexture }, nf: { value: new V2(camera.near, camera.far) }, pj: { value: new V2() }, px: { value: new V2() } };
  const qa = quad(U, `varying vec2 u;uniform vec2 px;${DEPTH}
      vec3 P(vec2 p){float z=lz(p);return vec3((p*2.-1.)*pj*z,-z);}
      float occ(vec3 c,vec3 n,float R,float rot){float s=0.;float rs=R/(c.z*-1.)/pj.y*.5;for(int i=0;i<5;i++){float f=(float(i)+.5)/5.,a=float(i)*2.39996+rot;vec2 o=vec2(cos(a),sin(a))*f*rs*vec2(pj.y/pj.x,1.);vec3 v=P(u+o)-c;float l=length(v);s+=max(0.,dot(v,n)/(l+.001)-.12)*smoothstep(R*1.8,R*.4,l);}return s/5.;}
      void main(){vec3 c=P(u);if(c.z<-400.){gl_FragColor=vec4(1.);return;}vec3 l=c-P(u-vec2(px.x,0.)),r=P(u+vec2(px.x,0.))-c,d=c-P(u-vec2(0.,px.y)),t=P(u+vec2(0.,px.y))-c;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
      float rot=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2831;float a=occ(c,n,.9,rot)*1.3+occ(c,n,4.5,rot+1.)*1.25;gl_FragColor=vec4(vec3(clamp(1.-a,0.,1.)),1.);}`);
  const qb = quad({ ...U, tA: { value: a?.texture } }, `varying vec2 u;uniform vec2 px;uniform sampler2D tA;${DEPTH}void main(){float z=lz(u),s=0.,w=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){if(((x+y)&1)==1)continue;vec2 p=u+vec2(x,y)*px;float k=exp(-abs(lz(p)-z)/(z*.012+.05));s+=textureLod(tA,p,0.).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`);
  const qc = quad({ ...U, tC: { value: world.texture }, tA: { value: b?.texture ?? null }, px2: { value: new V2() }, on: { value: 1 }, sharp: { value: lite ? .75 : .5 } }, ENLARGE), qd = quad({ tC: { value: full.texture }, uNight, fade: { value: 0 }, toneMappingExposure: { value: 1 } }, FINISH);
  const bloom = lite ? null : new UnrealBloomPass(new V2(4, 4), .16, .5, 1.5); let W = 4, H = 4;
  function size() { renderer.getDrawingBufferSize(sz); W = sz.x; H = sz.y; const w = Math.max(4, Math.round(W * scale)), h = Math.max(4, Math.round(H * scale)); world.setSize(w, h); full.setSize(W, H); a?.setSize(w >> 1, h >> 1); b?.setSize(w >> 1, h >> 1); bloom?.setSize(W >> 1, H >> 1); U.px.value.set(2 / w, 2 / h); qc.material.uniforms.px2.value.set(1 / w, 1 / h); uRes.value.set(w, h); uOcc.r.value.set(1 / W, 1 / H); }
  size();
  return {
    target: full, world, get ao() { return ao; }, set ao(v) { ao = v && !lite; }, get scale() { return scale; }, set scale(v) { if (Math.abs(v - scale) < .004) return; scale = v; size(); }, setSize: size,
    render() {
      const r = renderer, auto = r.autoClear; uOcc.n.value.set(camera.near, camera.far); uOcc.d.value = NOTHING; camera.layers.set(0); r.setRenderTarget(world); r.clear(); r.render(scene, camera); const e = camera.projectionMatrixInverse.elements; U.pj.value.set(e[0], e[5]); U.nf.value.set(camera.near, camera.far);
      if (ao) { r.setRenderTarget(a); qa.render(r); r.setRenderTarget(b); qb.render(r); } qc.material.uniforms.on.value = ao ? 1 : 0; r.setRenderTarget(full); r.clear(); r.autoClear = false; qc.render(r);
      uOcc.d.value = world.depthTexture; camera.layers.set(1); const m = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; scene.matrixWorldAutoUpdate = false; /* just done above */ r.render(scene, camera); scene.matrixWorldAutoUpdate = true; r.shadowMap.needsUpdate = m; camera.layers.set(0); uOcc.d.value = NOTHING;
      if (bloom) { bloom.renderToScreen = false; bloom.render(r, null, full, 0, false); } r.setRenderTarget(null); qd.material.uniforms.toneMappingExposure.value = r.toneMappingExposure; qd.render(r); r.autoClear = auto;
    },
    async compile() { scene.traverse(o => o.isLight && o.layers.enable(1)); camera.layers.enableAll(); renderer.setRenderTarget(world); await renderer.compileAsync(scene, camera); camera.layers.set(0); renderer.setRenderTarget(null); },
  };
}
