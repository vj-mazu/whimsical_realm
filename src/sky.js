import * as THREE from 'three';
import { uNight } from './materials.js';
export const uSky = { tint: { value: new THREE.Color(1, 1, 1) }, glow: { value: new THREE.Color(0, 0, 0) }, sun: { value: new THREE.Vector3(0, 1, 0) } };
export async function loadSky(scene) {
  const B = import.meta.env.BASE_URL, [buf, map] = await Promise.all([fetch(B + 'env.bin').then(r => r.arrayBuffer()), new THREE.TextureLoader().loadAsync(B + 'sky.webp')]);
  const s = new Uint8Array(buf), f = new Float32Array(256 * 128 * 4); for (let i = 0; i < f.length; i += 4) { const e = 2 ** (s[i + 3] - 128) / 256; const j = i; f[j] = s[i] * e; f[j + 1] = s[i + 1] * e; f[j + 2] = s[i + 2] * e; f[j + 3] = 1; }
  // rows are stored top-down; flip for GL
  const g = new Float32Array(f.length); for (let y = 0; y < 128; y++) g.set(f.subarray(y * 1024, y * 1024 + 1024), (127 - y) * 1024);
  const env = new THREE.DataTexture(g, 256, 128, THREE.RGBAFormat, THREE.FloatType, THREE.EquirectangularReflectionMapping); env.minFilter = env.magFilter = THREE.LinearFilter; env.needsUpdate = true; scene.environment = env;
  map.wrapS = THREE.RepeatWrapping; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false, uniforms: { t: { value: map }, fogC: { value: scene.fog.color }, ...uSky, uN: uNight }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*500.,1.);gl_Position=p.xyww;}',
    fragmentShader: 'varying vec3 d;uniform sampler2D t;uniform vec3 fogC,tint,glow,sun;uniform float uN;float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}void main(){vec3 v=normalize(d);float e=asin(clamp(v.y,-1.,1.))/3.14159265;vec2 u=vec2(atan(v.z,v.x)/6.2831853+.5,clamp(e*2.,.002,.998));vec3 c=textureLod(t,u,0.).rgb;c=c*c*4.*.85*tint;float sd=max(0.,dot(v,sun));float lo=1.-smoothstep(0.,.42,abs(v.y));c+=glow*(lo*.42*(.35+.65*smoothstep(-.6,1.,dot(normalize(v.xz),normalize(sun.xz))))+pow(sd,60.)*1.6+pow(sd,1200.)*14.);if(uN>.6){float q=(uN-.6)*2.5;vec3 g=v*230.,i=floor(g);float s=h(i);if(s>.9965&&v.y>.02){float d=length(fract(g)-.5);c+=q*vec3(.8,.9,1.2)*smoothstep(.42,.05,d)*(.35+1.4*fract(s*917.));}c+=q*(vec3(1.5,1.6,1.9)*smoothstep(.99955,.9997,sd)+vec3(.12,.17,.3)*pow(sd,90.));}gl_FragColor=vec4(mix(fogC,c,smoothstep(-.01,.09,e)),1.);}' })); m.frustumCulled = false; m.renderOrder = .9; m.name = 'Sky'; scene.add(m);
}
