// node tools/bake-sky.mjs <4k.hdr> : rolls the sky so its sun matches the scene sun; writes sky.webp (upper half, sqrt encoded /4) and env.bin (256x128 RGBE)
import fs from 'fs';import sharp from 'sharp';import{HDRLoader}from'three/addons/loaders/HDRLoader.js';import{FloatType}from'three';import{SUN}from'../src/layout.js';
const f=fs.readFileSync(process.argv[2]),l=new HDRLoader();l.setDataType(FloatType);const{data:d,width:W,height:H}=l.parse(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength));
let m=0,mi=0;for(let i=0;i<W*H;i++){const v=d[i*4+1];if(v>m){m=v;mi=i}}const u0=(mi%W)/W,want=Math.atan2(SUN[2],SUN[0])/(2*Math.PI)+.5,sh=Math.round((want-u0)*W);console.log('sun u',u0,'elev',90-180*((mi/W|0)/H),'shift',sh);
const at=(x,y,c)=>d[(y*W+((x-sh)%W+W)%W)*4+c];const o=Buffer.alloc(W*H/2*3);for(let y=0;y<H/2;y++)for(let x=0;x<W;x++)for(let c=0;c<3;c++)o[(y*W+x)*3+c]=Math.min(255,Math.sqrt(at(x,y,c)/4)*255);
await sharp(o,{raw:{width:W,height:H/2,channels:3}}).webp({quality:88}).toFile('public/sky.webp');
const w=256,h=128,k=W/w,e=Buffer.alloc(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=[0,0,0];for(let j=0;j<k;j+=2)for(let i=0;i<k;i+=2)for(let c=0;c<3;c++)s[c]+=Math.min(12,at(x*k+i,y*k+j,c));const n=(k/2)**2;for(let c=0;c<3;c++)s[c]/=n;const M=Math.max(...s,1e-6),E=Math.ceil(Math.log2(M)),q=256/2**E;for(let c=0;c<3;c++)e[(y*w+x)*4+c]=Math.min(255,s[c]*q);e[(y*w+x)*4+3]=E+128}
fs.writeFileSync('public/env.bin',e);console.log('sky',fs.statSync('public/sky.webp').size,'env',e.length);
