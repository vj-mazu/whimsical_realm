// node tools/shot.mjs <outdir> view1 view2 ...   (needs `npm run dev -- --port 5199` running)
import{chromium}from'playwright-core';const[out,...views]=process.argv.slice(2);
const b=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu']});const p=await b.newPage({viewport:{width:1344,height:756}});
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('['+m.type()+']',m.text().slice(0,1500))});p.on('pageerror',e=>console.log('[pageerror]',e.stack?.slice(0,800)));
const t=Date.now();await p.goto('http://localhost:'+(process.env.PORT??5173)+'/?view='+views[0]+(process.env.LABELS?'':'&nolabels'));
try{await p.waitForFunction(()=>window.MAPGAME?.ready,null,{timeout:50000})}catch{console.log('NOT READY:',await p.textContent('#msg'));await b.close();process.exit(1)}
console.log('load',Date.now()-t,'ms',await p.evaluate(()=>MAPGAME.gpu));await p.waitForTimeout(900);
for(const v of views){await p.evaluate(v=>MAPGAME.setView(v,true),v);await p.waitForTimeout(350);const f=await p.evaluate(()=>new Promise(r=>{let n=0,t0;const k=t=>{t0??=t;if(++n>40)r((40000/(t-t0)).toFixed(0));else requestAnimationFrame(k)};requestAnimationFrame(k)}));
await p.screenshot({path:`${out}/${v}.png`});console.log(v,f,'fps',await p.evaluate(()=>{const i=MAPGAME.renderer.info;return i.memory.geometries+' geos, dpr '+MAPGAME.renderer.getPixelRatio().toFixed(2)}))}
await b.close();
