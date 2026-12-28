// Pre-computes the terrain into public/terrain.bin. Called by vite.config.js whenever layout or terrain-data changed.
import fs from 'fs';import{compute}from'../src/terrain-data.js';const t=Date.now();const b=Buffer.concat(compute().map(a=>Buffer.from(a.buffer)));fs.writeFileSync('public/terrain.bin',b);console.log('terrain baked',b.length,'bytes',Date.now()-t,'ms');
