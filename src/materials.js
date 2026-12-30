import * as THREE from 'three';
import { NAME } from './layout.js';
import { option, store, weakGpu, phone } from './platform.js';
const HAMPI = NAME === 'hampi', DECCAN = NAME === 'badami' || HAMPI; // Hampi: same light and dry earth, but grey-pink granite in place of red sandstone
export const LAYERS = ['snow', 'rock', 'redrock', 'grass', 'dirt', 'redsoil', 'paving', 'blocks', 'slatewall', 'plaster', 'thatch', 'shingle', 'planks', 'darkplanks', 'bark', 'moss'];
export const L = Object.fromEntries(LAYERS.map((n, i) => [n, i]));
/** simpler shading for weak graphics (or ?quality=low / high) */
const ask = option('quality'), want = ask ?? store.get('quality'); export const tiny = ask === 'phone' || phone && !ask, /* phones: more pixels, the same light shapes */ fine = tiny && store.get('phoneq') === 'sharp', lite = tiny || (want === 'low' ? true : want === 'high' ? false : weakGpu); // tiny: phones, whatever was saved for computers. Must stay cool and small in memory; walls, ground and places of things are the same as in lite
L.cloth = 16; // plain weave, no texture layer
/** leaves between the camera and the player are thinned out: x = distance to the player (0 = off), yz = screen size */
export const uCut = { value: new THREE.Vector3() };
/** an empty depth picture: nothing hides anything */
export const NOTHING = (() => { const t = new THREE.DataTexture(new Float32Array([1]), 1, 1, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; return t; })();
/** size of the buffer the world is drawn into; what hides the fighters: depth of the world, 1 / screen size, near and far */
export const uRes = { value: new THREE.Vector2(1, 1) }, uOcc = { d: { value: NOTHING }, r: { value: new THREE.Vector2(1, 1) }, n: { value: new THREE.Vector2(.1, 1000) } };
/** for shaders of things on layer 1: OCC goes before main, hide() to its beginning; away() = metres from the camera. Uniforms: tOcc, uOccR, uOccN from uOcc */
export const OCC = '\nuniform highp sampler2D tOcc;uniform vec2 uOccR,uOccN;void hide(){float d=textureLod(tOcc,gl_FragCoord.xy*uOccR,0.).r,a=uOccN.x*uOccN.y,f=uOccN.y-uOccN.x,w=a/(uOccN.y-d*f),z=a/(uOccN.y-gl_FragCoord.z*f);if(z>w+.05+w*.012)discard;}float away(){float f=uOccN.y-uOccN.x;return uOccN.x*uOccN.y/(uOccN.y-gl_FragCoord.z*f);}\n', occU = { tOcc: uOcc.d, uOccR: uOcc.r, uOccN: uOcc.n };
export const uTime = { value: 0 }, uAmb = { value: new THREE.Color(1, 1, 1) }, uNight = { value: 0 };
export const noiseTex = (() => { let s = 1234567; const d = new Uint8Array(65536).map(() => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0, (s ^ s >>> 13) & 255)), t = new THREE.DataTexture(d, 256, 256, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
const uni = { tC: { value: null }, tN: { value: null }, tZ: { value: noiseTex }, uT: uTime, uNight };
export async function loadLayers(renderer, tick) {
  const S = lite ? 512 : 1024, n = LAYERS.length, mk = q => new Uint8Array(q * q * 4 * n), C = mk(S), Q = lite ? 128 : S, N = mk(Q); // weak graphics never look at the relief, except on bark: a small one is enough
  await Promise.all(LAYERS.flatMap((l, i) => [[C, '_c', S], [N, '_n', Q]].map(async ([buf, s, S]) => {
    const r = await fetch(`${import.meta.env.BASE_URL}tex/${l}${s}.webp`); if (!r.ok) throw new Error('texture ' + l + s);
    const bmp = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), cv = new OffscreenCanvas(S, S), g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(bmp, 0, 0, S, S); buf.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); bmp.close(); tick();
  })));
  for (const [k, b, S] of [['tC', C, lite ? 512 : 1024], ['tN', N, Q]]) {
    const t = new THREE.DataArrayTexture(b, S, S, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = tiny ? 2 : 8; if (k === 'tC') t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; uni[k].value = t; renderer.initTexture(t); t.image = { data: null, width: S, height: S, depth: n }; // on the GPU now; free 64 MB
  }
}
const GLSL = `${lite ? '\n#define NEAR(x) false\n#define LITE\n' + (tiny ? '#define TINY\n' : '') : '\n#define NEAR(x) (x)\n'}`+/* glsl */`
uniform highp sampler2DArray tC; uniform highp sampler2DArray tN;uniform sampler2D tZ;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(tZ,(i+f+.5)/256.,0.).r;}

#ifdef TINY
float fb(vec2 p){return vn(p)*.6+vn(p*3.1+7.)*.4;}float fq(vec2 p){return vn(p);}
#else
float fb(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.2;}
float fq(vec2 p){return vn(p)*.62+vn(p*2.3+7.)*.38;}
#endif

float h11(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
struct S3{vec3 c;vec3 n;float r;};
vec3 gX,gY; // screen derivatives of the position, taken once so that branches below stay real branches
void tap(float l,vec2 uv,vec2 dx,vec2 dy,float w,inout S3 o,out vec2 t){o.c+=w*textureGrad(tC,vec3(uv,l),dx,dy).rgb;
#ifdef LITE
t=vec2(0.);o.r+=w*.85;
#else
vec3 q=textureGrad(tN,vec3(uv,l),dx,dy).rgb;t=(q.xy*2.-1.)*w;o.r+=w*q.z;
#endif
}
S3 tri(float l,vec3 p,vec3 n,float s){
  
#ifdef TINY
vec3 w=pow(abs(n),vec3(9.));w/=w.x+w.y+w.z;w=max(w-.3,0.);
#else
vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;w=max(w-.09,0.);
#endif
w/=w.x+w.y+w.z;S3 o;o.c=vec3(0);o.r=0.;vec3 g=n;vec2 t;p*=s;vec3 X=gX*s,Y=gY*s;
  if(w.x>0.){tap(l,vec2(p.z,-p.y),vec2(X.z,-X.y),vec2(Y.z,-Y.y),w.x,o,t);g.zy+=t;}
  if(w.y>0.){tap(l,p.xz,X.xz,Y.xz,w.y,o,t);g.xz+=t*vec2(1,-1);}
  if(w.z>0.){tap(l,vec2(p.x,-p.y),vec2(X.x,-X.y),vec2(Y.x,-Y.y),w.z,o,t);g.xy+=t;}
  o.n=normalize(g);return o;}
S3 mixS(S3 a,S3 b,float t){S3 o;o.c=mix(a.c,b.c,t);o.n=mix(a.n,b.n,t);o.r=mix(a.r,b.r,t);return o;}
S3 gS;float gF;uniform float uT,uNight;vec3 gE=vec3(0.);\nfloat cloud(vec2 p){return 1.-.34*(1.-uNight)*smoothstep(.5,.68,fq(p*.0135+vec2(uT*.012,uT*.005)));}
S3 tri2(float l,vec3 p,vec3 n,float s){return tri(l,p,n,gF>0.?s*.16:s);}`;
function patch(m, vsDecl, vsMain, fsDecl, fsMain, key) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n varying vec3 vOP;varying vec3 vON;${vsDecl}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n vOP=position;vON=normal;${vsMain}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n varying vec3 vOP;varying vec3 vON;${GLSL}${fsDecl}`)
      .replace('#include <map_fragment>', `{vec3 P=vOP;vec3 N=normalize(vON);gX=dFdx(P);gY=dFdy(P);${fsMain}diffuseColor.rgb*=gS.c;}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gE;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gS.r,.12,1.);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(vNM*gS.n)*faceDirection;');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying mat3 vNM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNM=normalMatrix;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying mat3 vNM;');
  }; m.customProgramCacheKey = () => key; return m;
}
/** cut stone of the temples: the grey block texture turned into warm sandstone with rain stains */
const SANDSTONE = `if(vMat.x>5.5&&vMat.x<8.5){float lu=dot(gS.c,vec3(.36,.4,.24)),q=fb(vW.xz*.7+vW.y*.9);gS.c=mix(gS.c,vec3(1.,.93,.86)*(vMat.x>7.5?.5:.72)*pow(max(lu,.001),.52),.82)*mix(vec3(1.06,.97,.9),vec3(.94,1.,1.04),q);gS.c*=mix(1.,.62,smoothstep(.55,.8,vn(vec2((vW.x+vW.z)*1.1,vW.y*.13+4.)))*(1.-abs(N.y))*.6);}`;
/** Badami sandstone: level beds of rock, dark rain streaks, pale fresh faces */
const STRATA = `{float by=P.y+fq(P.xz*.06)*2.4,bd=vn(vec2(by*.9,3.)),fnb=vn(vec2(by*4.2,9.+n1*2.)),up=smoothstep(.75,.25,abs(N.y));rock.c*=mix(1.,mix(.62,1.22,smoothstep(.3,.7,bd))*mix(.84,1.1,fnb),up);float sk=smoothstep(.5,.78,vn(vec2((P.x+P.z)*.55,P.y*.05))*.7+vn(vec2((P.x+P.z)*2.3,P.y*.09))*.3)*up;rock.c=mix(rock.c,rock.c*vec3(.34,.30,.30),sk*.72);rock.c=mix(rock.c,vec3(.74,.40,.20)*(.6+.6*n3),smoothstep(.62,.8,vn(vec2((P.x-P.z)*.16,P.y*.12+5.)))*up*.4);rock.c*=vec3(1.12,.98,.9);}`;
/** granite of Hampi: warm grey, dark where the rain runs down, big soft patches of orange lichen */
const GRANITE = `{float g1=vn(P.xz*.13+P.y*.1),sk=smoothstep(.48,.75,vn(vec2((P.x+P.z)*.5,P.y*.06))*.7+vn(vec2((P.x-P.z)*1.9,P.y*.1))*.3)*smoothstep(1.,.6,abs(N.y));rock.c=vec3(1.18,.94,.74)*mix(dot(rock.c,vec3(.333)),pow(max(dot(rock.c,vec3(.333)),.001),.55)*.52,.6)*1.35;rock.c=mix(rock.c,rock.c*vec3(1.18,.92,.68),smoothstep(.5,.75,g1)*.6);rock.c*=mix(1.,.42,sk*.75);}`;
/** All built structures share this. per-vertex aMat = (layer, uv scale, snow amount) */
export const buildMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 1 }),
  'attribute vec3 aMat;flat varying vec3 vMat;varying vec3 vW;', 'vMat=aMat;vW=(modelMatrix*vec4(position,1.)).xyz;', 'flat varying vec3 vMat;varying vec3 vW;',
  `if(vMat.x>15.5){float wv=sin(P.x*260.)*sin((P.y+P.z)*260.);gS.c=vec3(.62+.03*wv)*(.8+.4*vn(P.xy*3.+P.z*2.));gS.n=normalize(N+vec3(vn(P.zy*2.2)-.5,0.,vn(P.xy*2.2)-.5)*.22);gS.r=.95;}else gS=tri(floor(vMat.x+.5),P,N,vMat.y);${DECCAN ? SANDSTONE : ''}if(abs(vMat.x-9.)<.5){ // mud plaster: hand-smoothed, stained near the ground, fallen away in places to show stone
   float bl=fb(vW.xz*.5+vW.y*.7),wn=fb(vec2(vW.x+vW.z,vW.y)*.27+11.);gS.c=mix(gS.c,vec3(.50,.235,.135)*(.8+.4*bl),.86);gS.n=normalize(mix(N,gS.n,.12)+vec3(vn(vW.zy*.9)-.5,0.,vn(vW.xy*.9)-.5)*.12);gS.c*=mix(.7,1.,smoothstep(${DECCAN ? '2.4,4.6' : '18.,20.4'},vW.y+bl*1.4));gS.c=mix(gS.c,gS.c*vec3(1.25,1.2,1.15),smoothstep(.5,.75,wn));float br=smoothstep(.735,.75,fb(vec2(vW.x+vW.z,vW.y)*.42+30.));if(br>.0){S3 q=tri(8.,P,N,.3);q.c*=vec3(1.05,.78,.6);gS=mixS(gS,q,br);}}float m=fb(vW.xz*.35+vW.y*.3);gS.c*=.8+.42*m;
   float dr=smoothstep(.45,.8,vn(vec2((vW.x+vW.z)*1.3,vW.y*.16)))*(1.-abs(N.y));gS.c*=1.-.3*dr;
   {float mo=smoothstep(.52,.72,fb(vW.xz*.22+vW.y*.4+20.))*smoothstep(-.2,.9,N.y+.35)*(1.-vMat.z)*${DECCAN ? '0.' : 'step(vW.x,62.)'}*step(6.5,vMat.x)*step(vMat.x,8.5);gS.c=mix(gS.c,gS.c*vec3(.72,.82,.5),mo*.7);gS.c*=mix(.82,1.,smoothstep(.0,.6,fb(vW.xz*2.+vW.y*2.)));}gS.c*=cloud(vW.xz);if(vColor.r<.13){float f=.75+.25*vn(vec2(uT*3.,vW.x+vW.z));gE=vec3(1.,.46,.13)*uNight*f*1.5*step(.35,h11(floor(vW.xz*.6)));}if(vMat.z>.01){float k=smoothstep(.35,.75,N.y+(m-.5)*.7)*vMat.z;if(k>.01){S3 s=tri(0.,vW,vec3(0,1,0),.22);s.n=N;gS=mixS(gS,s,k);}}`, 'build');
/** instanced cut rock: aR = (red, snow, tone); mapped in world space so neighbours never repeat */
export const rockMat = patch(new THREE.MeshStandardMaterial({ roughness: .9 }),
  'attribute vec3 aR;varying vec3 vR;varying float vB;', 'vR=aR;vB=position.y;{mat3 im=mat3(instanceMatrix);vOP=(instanceMatrix*vec4(position,1.)).xyz;vON=normalize(im*(normal/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))));}', 'varying vec3 vR;varying float vB;', `
  bool red=vR.x>.5;float d=length(cameraPosition-P);gS=tri(red?2.:1.,P,N,.15);if(NEAR(d<70.)){S3 q=tri(red?2.:1.,P+9.,N,.5);gS.c=mix(gS.c,gS.c*dot(q.c,vec3(.33))*(red?3.9:4.4),.5);gS.n=normalize(gS.n+q.n*.5);}
  float n1=fb(P.xz*.5+P.y*.3);gS.c*=vR.z*(.72+.56*n1);${HAMPI ? `S3 rock=gS;${GRANITE}gS.c=rock.c;` : 'if(!red)gS.c*=vec3(1.04,1.,.93);'}gS.c*=mix(.5,1.,smoothstep(-.75,.15,vB));
  if(!red&&${HAMPI ? 'vR.y<-1.' : 'vR.y<.5'}){float m=smoothstep(.62,.9,N.y+(n1-.5)*.8);if(m>.01){S3 s=tri(15.,P,N,.25);s.c*=vec3(.95,1.05,.7);gS=mixS(gS,s,m*.85);}}
  if(vR.y>.5){float m=smoothstep(.42,.66,N.y+(n1-.5)*.7);if(m>.01){S3 s=tri(0.,P,N,.12);s.c=mix(s.c,vec3(.62,.67,.74),.55);s.r=.6;gS=mixS(gS,s,m);}}
  float wet=smoothstep(.75,.0,P.y);gS.c*=(1.-.55*wet)*cloud(P.xz);gS.r=mix(gS.r,.22,wet);`, 'rock');
/** light bark material for instanced trunks (cylindrical mapping, one lookup) */
export const barkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
barkMat.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;uniform highp sampler2DArray tC;uniform highp sampler2DArray tN;').replace('#include <map_fragment>', `vec3 bw=abs(normalize(cross(dFdx(vOP),dFdy(vOP))));vec3 bu=vec3(bw.x>bw.z?vOP.z:vOP.x,-vOP.y*.6,${L.bark}.)*vec3(.9,.9,1.);diffuseColor.rgb*=texture(tC,bu).rgb;`).replace('#include <normal_fragment_maps>', 'normal=normalize(normal+vec3((texture(tN,bu).xy*2.-1.)*.8,0.));'); };
barkMat.customProgramCacheKey = () => 'bark';
/** terrain: aW = (snow, red, green, path) */
export const terrainMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }),
  'attribute vec4 aW;varying vec4 vWt;', 'vWt=aW;', `varying vec4 vWt;\n#define RR ${HAMPI ? '0.' : DECCAN ? '1.' : 'red'}\n`, `
  float d=length(cameraPosition-P),far=smoothstep(120.,420.,d);float n1=fb(P.xz*.12),n2=fq(P.xz*.021+4.),n3=d<120.?fb(P.xz*.6+9.):.5;
  float sl=1.-N.y;gF=step(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.001,smoothstep(300.,390.,d));\n#ifdef LITE\ngF=step(330.,d);\n#endif\n
  float rk=smoothstep(mix(.2,.1,far),mix(.4,.24,far),sl+(n3-.5)*.22+(n1-.5)*.16*far);
  float red=smoothstep(.35,.65,vWt.y+(n1-.5)*.4),sn=smoothstep(.35,.62,vWt.x+(n1-.5)*.45);
  S3 rock;rock.c=vec3(.3);rock.n=N;rock.r=.9;if(rk>.01)rock=tri2(RR>.5?2.:1.,P,N,.085);if(NEAR(d<80.)&&rk>.01){S3 dt=tri(RR>.5?2.:1.,P+17.,N,.29);rock.c=mix(rock.c,rock.c*dot(dt.c,vec3(.33))*(RR>.5?4.2:4.6),.6);rock.n=normalize(rock.n+dt.n*.7);}
  {float q=smoothstep(.35,.65,fq(P.xz*.05+P.y*.07+3.));rock.c*=mix(.72,1.18,q);}rock.c*=.75+.5*n2;if(RR>.5)rock.c*=mix(vec3(1.1,1.,.92),vec3(.86,.8,.82),smoothstep(.4,.6,vn(vec2(P.y*.45+n1*2.,n2*3.))));
  else rock.c=mix(rock.c,rock.c*vec3(.7,.86,.52),smoothstep(.5,.75,n1)*vWt.z*.7);${HAMPI ? GRANITE : DECCAN ? STRATA : ''}
  float wet=smoothstep(1.3,.1,P.y)*step(P.y,3.);
  S3 g=rock,sw=rock;if(sn>.01){S3 s=tri2(0.,P,N,.12);s.c=mix(s.c,vec3(.6,.65,.72),.55);if(NEAR(d<130.)){vec2 e=vec2(.25,0.);vec2 w=P.xz*.55+vec2(n2*3.,0.);float h0=fb(w),hx=fb(w+e),hz=fb(w+e.yx);vec3 dn=vec3(h0-hx,0.,h0-hz)*.9*smoothstep(130.,80.,d);s.n=normalize(s.n+dn);s.c*=mix(1.,.86+.28*h0,smoothstep(130.,80.,d));}s.r=.62;s.c*=mix(vec3(.93,.97,1.04),vec3(1.05,1.03,1.),n2);sw=s;}
  if(rk<.99){
    if(red>.5)g=tri2(5.,P,N,.18);else if(sn<.995){g=tri2(3.,P,N,.2);if(n1>.42)g=mixS(g,tri2(15.,P,N,.13),smoothstep(.42,.6,n1));g.c*=${DECCAN ? 'mix(vec3(1.15,1.12,.55),vec3(1.5,1.36,.72),n2)*1.08' : 'mix(vec3(.82,1.04,.55),vec3(1.12,1.3,.7),n2)*1.12'};g.c=mix(g.c,g.c*vec3(1.35,1.1,.8),smoothstep(.5,.75,n3)*.5);g.c=mix(g.c,vec3(.09,.10,.045),smoothstep(260.,700.,d)*.6);}
    float pth=smoothstep(.35,.6,vWt.w+(n3-.5)*.5);
    if(pth>.01&&red<=.5)g=mixS(g,tri(4.,P,N,.2),pth);else if(pth>.01)g.c*=1.+.18*pth;
    if(sn>.01){float bare=max(pth*.8,smoothstep(.6,.72,n1)*.35)*(1.-far);g=mixS(g,sw,sn*(1.-bare));}
    if(P.y<1.2){S3 p=tri(4.,P,N,.3);g=mixS(g,p,smoothstep(1.2,.4,P.y));}
  }
  gS=mixS(g,rock,rk);
  float ledge=sn*smoothstep(.62,.40,sl+(n3-.5)*.5)*rk;if(ledge>.01)gS=mixS(gS,sw,ledge);
  gS.c*=cloud(P.xz)*(1.-.5*wet);gS.r=mix(gS.r,.25,wet*.8);gS.n=normalize(gS.n);`, 'terrain');
