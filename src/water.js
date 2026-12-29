import * as THREE from 'three';
import { MAP, BANKS, FLOW, LAKE_COL } from './layout.js';
import { lite, uTime, uAmb, noiseTex } from './materials.js';
/** River: flowing ripples, clear shallows, current streaks, foam at rocks, and bank reflections marched through the height map */
export function buildWater(hydro) {
  const W = MAP.x1 - MAP.x0, D = MAP.z1 - MAP.z0, g = new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2).translate((MAP.x0 + MAP.x1) / 2, 0, (MAP.z0 + MAP.z1) / 2);
  const m = new THREE.MeshStandardMaterial({ roughness: .07, metalness: 0, transparent: true, envMapIntensity: 1.15 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = uTime; s.uniforms.tZ = { value: noiseTex }; s.uniforms.tH = { value: hydro }; s.uniforms.uL = uAmb;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying mat3 vNM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNM=normalMatrix;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;varying mat3 vNM;uniform float uT;uniform sampler2D tH;uniform vec3 uL;float foam;vec3 wN;vec4 refl=vec4(0.);
uniform sampler2D tZ;float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(tZ,(i+f+.5)/256.,0.).r;}
float wv(vec2 p){return vn(p)*.5+vn(p*2.3+5.)*.3+vn(p*5.1+2.)*.2;}
vec4 hyd(vec2 p){return textureLod(tH,(p-vec2(${MAP.x0}.,${MAP.z0}.))/vec2(${W}.,${D}.),0.);}`)
      .replace('#include <map_fragment>', `
vec4 hy=hyd(vP.xz);float dep=hy.b;if(dep<-.6)discard;vec2 f=normalize(hy.rg+1e-4),sd=vec2(-f.y,f.x);
vec2 q=vP.xz;float a=fract(uT*.16),b=fract(uT*.16+.5),wb=abs(a*2.-1.),sp=${(9 * FLOW).toFixed(2)};float cd=length(cameraPosition-vP),nr=smoothstep(170.,40.,cd);
#define SF(o) mix(wv((q+(o)-f*a*sp)*.55),wv((q+(o)-f*b*sp+3.7)*.55),wb)
float wk=mix(.12,.34,nr);float e=.35,s0=SF(vec2(0)),sx=SF(vec2(e,0)),sz=SF(vec2(0,e));wN=normalize(vec3((s0-sx)*wk,e,(s0-sz)*wk));
float fn=mix(wv((q-f*a*sp)*1.7),wv((q-f*b*sp+9.1)*1.7),wb);
// long streaks drawn out along the current
vec2 g0=vec2(dot(q-f*a*sp,sd)*1.5,dot(q-f*a*sp,f)*.16),g1=vec2(dot(q-f*b*sp,sd)*1.5,dot(q-f*b*sp,f)*.16)+3.3;float st=mix(wv(g0),wv(g1),wb);{float qs=dot(q,sd);st=mix(.5,st,smoothstep(2.6,1.3,length(vec2(dFdx(qs),dFdy(qs)))/(length(vec4(dFdx(q),dFdy(q)))*.707+1e-6)));}
float edge=smoothstep(.75,.0,dep+(fn-.45)*1.5),mid=smoothstep(.57,.7,st)*smoothstep(.42,.6,fn)*smoothstep(.2,.9,dep);
foam=clamp(edge*(.35+.65*smoothstep(.35,.6,fn))+mid*.6,0.,1.)*${FLOW < 1 ? '.12' : '1.'};
vec3 deep=vec3(${LAKE_COL[0]}),shal=vec3(${LAKE_COL[1]});vec3 c=mix(shal,deep,smoothstep(.0,2.6,dep));c*=.8+.5*s0;c+=vec3(.01,.06,.055)*smoothstep(.5,.62,st)*${FLOW < 1 ? '.15' : '1.'};
diffuseColor.rgb=mix(c,vec3(.9,.97,.97),foam);diffuseColor.a=mix(smoothstep(-.1,2.2,dep)*.72+.16,1.,foam);
// reflection of banks: march the mirrored view ray through the terrain height map
{vec3 v=normalize(vP-cameraPosition),n=normalize(wN*vec3(.55,1.,.55)),r=reflect(v,n);r.y=max(r.y,.06);float t=.7,hit=0.;vec3 p=vP;for(int i=0;i<${lite ? 5 : 11};i++){p=vP+r*t;float gh=-hyd(p.xz).b;if(gh>p.y){hit=1.;break;}t*=${lite ? '2.1' : '1.42'};if(p.y>40.)break;}
 float fr=.03+.97*pow(1.-max(0.,dot(-v,n)),5.);if(hit>.5){float h=-hyd(p.xz).b;float k=vn(p.xz*1.3+p.y);vec3 rc;${BANKS}refl=vec4(rc*(.55+.8*k)*uL,min(1.,fr*2.4+.16)*(1.-foam));}
 }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.1,.8,foam);').replace('#include <normal_fragment_maps>', 'normal=normalize(vNM*wN);')
      .replace('#include <opaque_fragment>', 'outgoingLight=mix(outgoingLight,refl.rgb,refl.a);diffuseColor.a=max(diffuseColor.a,refl.a);\n#include <opaque_fragment>');
  };
  const o = new THREE.Mesh(g, m); o.name = 'River'; o.receiveShadow = true; o.renderOrder = 1; return o;
}
