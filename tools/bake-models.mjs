import{NodeIO}from'@gltf-transform/core';import{ALL_EXTENSIONS}from'@gltf-transform/extensions';import{dedup,prune,weld,simplify,textureCompress,flatten,join}from'@gltf-transform/functions';
import{MeshoptSimplifier}from'meshoptimizer';import sharp from'sharp';import fs from'fs';const R=process.argv[2]+'/mod/';await MeshoptSimplifier.ready;
const max={carved_wooden_elephant:1e6,grass_medium_01:1e6,fern_02:3000,shrub_04:1e6,shrub_02:1e6,stone_fire_pit:1e6,mountainside:30000};
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const tris=d=>d.getRoot().listMeshes().reduce((s,m)=>s+m.listPrimitives().reduce((a,p)=>a+(p.getIndices()?.getCount()??0)/3,0),0);
await Promise.all(fs.readdirSync(R).map(async m=>{const d=await io.read(`${R}${m}/${m}.gltf`);const t=tris(d),lim=m.startsWith('rock_moss')?4800:max[m]??2600;
 const f=[dedup(),weld()];if(t>lim)f.push(simplify({simplifier:MeshoptSimplifier,ratio:lim/t,error:.05}));f.push(textureCompress({encoder:sharp,targetFormat:'webp',quality:82}),prune());
 await d.transform(...f);await io.write(`public/models/${m}.glb`,d);console.log(m,t|0,'->',tris(d)|0,'tris',(fs.statSync(`public/models/${m}.glb`).size/1e6).toFixed(1)+'MB',d.getRoot().listNodes().filter(n=>n.getMesh()).map(n=>n.getName()).join(','))}));
