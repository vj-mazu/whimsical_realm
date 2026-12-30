// Pictures for models. They are unpacked beside the game (not in the middle of a fight, which would stop the picture), and the unpacked copy is thrown away once the graphics card has it.
import * as THREE from 'three'; import { lite, tiny } from './materials.js';
const raw = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
/** colours keep more detail than relief and shine; weak graphics get smaller pictures, phones the smallest. up: first row at the bottom, as TextureLoader does it */
export async function picture(url, { srgb = false, up = false, div = tiny ? srgb ? 2 : 4 : lite && !srgb ? 2 : 1 } = {}) {
  let t; try { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); let b = await createImageBitmap(await r.blob(), up ? { ...raw, imageOrientation: 'flipY' } : raw); if (div > 1) { const s = await createImageBitmap(b, { ...raw, resizeWidth: b.width / div | 0, resizeHeight: b.height / div | 0, resizeQuality: 'high' }); b.close(); b = s; } t = new THREE.Texture(b); t.onUpdate = () => { b.close(); t.onUpdate = null; }; t.needsUpdate = true; }
  catch { t = await new THREE.TextureLoader().loadAsync(url); } // old browsers
  if (t.image instanceof ImageBitmap || !up) t.flipY = false; t.anisotropy = tiny ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const next = () => new Promise(r => { const k = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(k); r(); }); }); let line = Promise.resolve();
/** hands pictures to the graphics card, one in each frame; everybody waits in the same line */
export const upload = (renderer, list) => line = line.then(async () => { for (const t of list) if (t && !renderer.properties.get(t).__webglInit) { renderer.initTexture(t); await next(); } }).catch(() => { });
