// Aerial perspective: thick, sunlit valley mist low down, thin air above. Replaces three's flat fog in every built-in material.
import * as THREE from 'three';
export function installHaze() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogW;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n{vec3 q=mvPosition.xyz-viewMatrix[3].xyz;vFogW=vec3(dot(viewMatrix[0].xyz,q),dot(viewMatrix[1].xyz,q),dot(viewMatrix[2].xyz,q));}\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFogW;uniform float fogDensity;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
{vec3 r=vFogW-cameraPosition;float d=length(r),h=max(vFogW.y,-4.),c=max(cameraPosition.y,0.);
 float a=exp(-h*.030),b=exp(-c*.030),den=abs(h-c)<.5?b:(a-b)/((c-h)*.030); // height-integrated density
 float t=fogDensity*(d*.16+max(0.,d-150.)*den*2.4);
 vec3 l=fogColor*mix(.92,1.25,smoothstep(0.,120.,h)*.4);gl_FragColor.rgb=mix(gl_FragColor.rgb,l,(1.-exp(-t))*.96);}
#endif`;
}
