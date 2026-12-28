import fs from 'fs'; import { createHash } from 'crypto'; import { execFileSync } from 'child_process';
const SRC = ['src/layout.js', 'src/terrain-data.js'], stamp = 'node_modules/.terrain-hash';
const bake = () => { const h = createHash('md5').update(SRC.map(f => fs.readFileSync(f, 'utf8')).join()).digest('hex'); if (fs.existsSync('public/terrain.bin') && fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === h) return; execFileSync(process.execPath, ['tools/bake-terrain.mjs'], { stdio: 'inherit' }); fs.writeFileSync(stamp, h); };
export default { base: './', build: { chunkSizeWarningLimit: 1500 }, plugins: [{ name: 'bake-terrain', buildStart: bake, handleHotUpdate({ file }) { if (SRC.some(f => file.endsWith(f))) bake(); } }] };
