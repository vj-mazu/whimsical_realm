import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { lite, uNight } from './materials.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DEPTH = `uniform sampler2D tD;uniform vec2 nf;uniform vec2 pj;float lz(vec2 p){float d=textureLod(tD,p,0.).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}`;
/** scene render (MSAA) + half-resolution ambient occlusion from depth */
class ScenePass extends Pass {
  constructor(scene, camera) {
    super(); this.scene = scene; this.camera = camera; this.ao = !lite; this.needsSwap = true;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lite ? 0 : 2, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    const o = { minFilter: THREE.LinearFilter, depthBuffer: false }; this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = new THREE.WebGLRenderTarget(4, 4, o);
    const U = { tD: { value: this.rt.depthTexture }, nf: { value: new THREE.Vector2(camera.near, camera.far) }, pj: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } }; this.U = U;
    this.qa = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: `varying vec2 u;uniform vec2 px;${DEPTH}
      vec3 P(vec2 p){float z=lz(p);return vec3((p*2.-1.)*pj*z,-z);}
      float occ(vec3 c,vec3 n,float R,float rot){float s=0.;float rs=R/(c.z*-1.)/pj.y*.5;for(int i=0;i<5;i++){float f=(float(i)+.5)/5.,a=float(i)*2.39996+rot;vec2 o=vec2(cos(a),sin(a))*f*rs*vec2(pj.y/pj.x,1.);vec3 v=P(u+o)-c;float l=length(v);s+=max(0.,dot(v,n)/(l+.001)-.12)*smoothstep(R*1.8,R*.4,l);}return s/5.;}
      void main(){vec3 c=P(u);if(c.z<-400.){gl_FragColor=vec4(1.);return;}vec3 l=c-P(u-vec2(px.x,0.)),r=P(u+vec2(px.x,0.))-c,d=c-P(u-vec2(0.,px.y)),t=P(u+vec2(0.,px.y))-c;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
      float rot=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2831;float a=occ(c,n,.9,rot)*1.3+occ(c,n,4.5,rot+1.)*1.25;gl_FragColor=vec4(vec3(clamp(1.-a,0.,1.)),1.);}` }));
    this.qb = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { ...U, tA: { value: this.a.texture } }, vertexShader: VS, fragmentShader: `varying vec2 u;uniform vec2 px;uniform sampler2D tA;${DEPTH}void main(){float z=lz(u),s=0.,w=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){if(((x+y)&1)==1)continue;vec2 p=u+vec2(x,y)*px;float k=exp(-abs(lz(p)-z)/(z*.012+.05));s+=textureLod(tA,p,0.).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}` }));
    this.qc = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { ...U, tC: { value: this.rt.texture }, tA: { value: this.b.texture }, on: { value: 1 } }, vertexShader: VS, fragmentShader: `varying vec2 u;uniform sampler2D tC,tA;uniform float on;${DEPTH}void main(){vec4 c=texture2D(tC,u);float a=texture2D(tA,u).r,z=lz(u);a=mix(1.,a,on*(1.-smoothstep(120.,380.,z)));float lum=dot(c.rgb,vec3(.3,.6,.1));a=mix(a,1.,smoothstep(1.2,3.,lum));gl_FragColor=vec4(c.rgb*mix(vec3(a*a),vec3(a),vec3(.55,.62,.75)),1.);}` }));
  }
  setSize(w, h) { this.rt.setSize(w, h); this.a.setSize(w >> 1, h >> 1); this.b.setSize(w >> 1, h >> 1); this.U.px.value.set(2 / w, 2 / h); }
  render(r, write) {
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.camera); const e = this.camera.projectionMatrixInverse.elements; this.U.pj.value.set(e[0], e[5]); this.U.nf.value.set(this.camera.near, this.camera.far);
    this.qc.material.uniforms.on.value = this.ao ? 1 : 0; if (this.ao) { r.setRenderTarget(this.a); this.qa.render(r); r.setRenderTarget(this.b); this.qb.render(r); } r.setRenderTarget(this.renderToScreen ? null : write); this.qc.render(r);
  }
}
const GRADE = { uniforms: { tDiffuse: { value: null }, uNight }, vertexShader: VS, fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float uNight;void main(){vec2 px=1./vec2(textureSize(tDiffuse,0));vec3 c=texture2D(tDiffuse,u).rgb,n=texture2D(tDiffuse,u+vec2(0.,px.y)).rgb,s=texture2D(tDiffuse,u-vec2(0.,px.y)).rgb,e=texture2D(tDiffuse,u+vec2(px.x,0.)).rgb,w=texture2D(tDiffuse,u-vec2(px.x,0.)).rgb;vec3 mn=min(c,min(min(n,s),min(e,w))),mx=max(c,max(max(n,s),max(e,w)));c=clamp(c+(c-(n+s+e+w)*.25)*.32,mn-.02,mx+.02);c=max(c,0.);float l=dot(c,vec3(.299,.587,.114));{float st=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=max(mix(vec3(l),c,1.42-.3*st),0.);};c=mix(c,c*c*(3.-2.*c),.42);c*=mix(vec3(.97,1.,1.045),vec3(1.025,1.,.965),smoothstep(.15,.8,l));{float y=dot(c,vec3(.299,.587,.114)),warm=smoothstep(.0,.12,c.r-c.g);c=mix(c,y*vec3(.62,.92,1.45),.62*uNight*uNight*(1.-warm)*(1.-smoothstep(.35,.7,y)));}vec2 q=u-.5;c*=1.-dot(q,q)*.26;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}` };
export function makePost(renderer, scene, camera) {
  const s = renderer.getDrawingBufferSize(new THREE.Vector2()), c = new EffectComposer(renderer, new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, depthBuffer: false })), sp = new ScenePass(scene, camera);
  const bl = new UnrealBloomPass(new THREE.Vector2(s.x / 2, s.y / 2), .16, .5, 1.5), bs = bl.setSize.bind(bl); bl.setSize = (w, h) => bs(w / 2, h / 2); c.addPass(sp); if (!lite) c.addPass(bl); c.addPass(new OutputPass()); c.addPass(new ShaderPass(new THREE.ShaderMaterial(GRADE))); sp.setSize(s.x, s.y);
  return { scenePass: sp, render: () => c.render(), setSize: (w, h) => { c.setPixelRatio(renderer.getPixelRatio()); c.setSize(w, h); }, async compile() { renderer.setRenderTarget(sp.rt); await renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); } };
}
