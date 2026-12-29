// Pictures for models. They are unpacked beside the game (not in the middle of a fight, which would stop the picture), and the unpacked copy is thrown away once the graphics card has it.
import * as THREE from 'three';
const raw = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
/** half: half as wide and high, for weak graphics */
export async function picture(url, { srgb = false, half = false } = {}) {
  let t; try { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); let b = await createImageBitmap(await r.blob(), raw); if (half) { const s = await createImageBitmap(b, { ...raw, resizeWidth: b.width >> 1, resizeHeight: b.height >> 1, resizeQuality: 'high' }); b.close(); b = s; } t = new THREE.Texture(b); t.onUpdate = () => { b.close(); t.onUpdate = null; }; t.needsUpdate = true; }
  catch { t = await new THREE.TextureLoader().loadAsync(url); } // old browsers
  t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const next = () => new Promise(r => { const k = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(k); r(); }); }); let line = Promise.resolve();
/** hands pictures to the graphics card, one in each frame; everybody waits in the same line */
export const upload = (renderer, list) => line = line.then(async () => { for (const t of list) if (t && !renderer.properties.get(t).__webglInit) { renderer.initTexture(t); await next(); } }).catch(() => { });
