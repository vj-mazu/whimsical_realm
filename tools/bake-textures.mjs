// Packs CC0 Poly Haven sources: <name>_c = albedo*AO, <name>_n = normal.xy + roughness.  usage: node bake-textures.mjs <rawdir>
import sharp from 'sharp';import fs from 'fs';
const R=process.argv[2],O='public/tex/';
// [out, source, target mean sRGB, amount of desaturation]
const L=[['snow','snow_02',[226,232,240],.6],['rock','rock_face_03',[122,120,118],.8],['redrock','cliff_side',[178,130,104],.3],['grass','leafy_grass',[98,112,52],.1],
['dirt','rocky_trail',[146,126,102],.2],['redsoil','red_laterite_soil_stones',[178,118,82],.2],['paving','monastery_stone_floor',[150,140,124],.55],['blocks','large_sandstone_blocks_01',[196,190,180],.85],
['slatewall','castle_wall_slates',[140,134,124],.3],['plaster','red_plaster_weathered',[190,122,92],.1],['thatch','thatch_roof_angled',[156,126,82],.6],['shingle','roof_slates_02',[104,104,108],.7],
['planks','weathered_planks',[128,96,68],.1],['darkplanks','dark_wooden_planks',[92,62,42],.1],['bark','bark_willow',[112,92,74],.3],['moss','aerial_grass_rock',[92,104,48],.1]];
const raw=async p=>(await sharp(p).resize(1024,1024).removeAlpha().toColourspace('srgb').raw().toBuffer());
await Promise.all(L.map(async([o,s,t,ds])=>{
 const[d,n,a]=await Promise.all(['d','n','a'].map(k=>raw(`${R}/tex/${s}_${k}.jpg`)));const N=1024*1024,m=[0,0,0];
 for(let i=0;i<N;i++){const l=(d[i*3]+d[i*3+1]+d[i*3+2])/3;for(let c=0;c<3;c++){d[i*3+c]+=(l-d[i*3+c])*ds;m[c]+=d[i*3+c]}}
 for(let i=0;i<N;i++){const ao=.45+.55*a[i*3]/255;for(let c=0;c<3;c++)d[i*3+c]=Math.min(255,d[i*3+c]*t[c]/(m[c]/N)*ao);n[i*3+2]=a[i*3+1]}
 const q={raw:{width:1024,height:1024,channels:3}};
 await sharp(d,q).webp({quality:82}).toFile(O+o+'_c.webp');await sharp(n,q).webp({quality:88}).toFile(O+o+'_n.webp')}));
// ---------- foliage cards
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
async function cut(file,x,y,w,h,th=26){const im=await sharp(file).extract({left:x|0,top:y|0,width:w|0,height:h|0}).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const n=im.info.width*im.info.height,b=Buffer.alloc(n*4);for(let i=0;i<n;i++){const r=im.data[i*3],g=im.data[i*3+1],B=im.data[i*3+2],l=Math.max(r,g,B);b[i*4]=r;b[i*4+1]=g;b[i*4+2]=B;b[i*4+3]=Math.max(0,Math.min(255,(l-th)*9))}
 return{b,w:im.info.width,h:im.info.height}}
async function place(c,s,rot,cx,cy,br=1){ // rotate about centre
 let p=sharp(c.b,{raw:{width:c.w,height:c.h,channels:4}}).resize(Math.max(2,c.w*s|0),Math.max(2,c.h*s|0),{fit:'fill'});
 const q=await p.linear([br,br,br,1],[0,0,0,0]).png().toBuffer();const r=await sharp(q).rotate(rot,{background:{r:0,g:0,b:0,alpha:0}}).png().toBuffer({resolveWithObject:true});
 return{input:r.data,left:Math.round(cx-r.info.width/2),top:Math.round(cy-r.info.height/2)}}
async function finish(list,out,bg,W=1024,size=512,gain=[1,1,1],snow=0){
 const pad=600,big=await sharp({create:{width:W+2*pad,height:W+2*pad,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(list.map(l=>({...l,left:l.left+pad,top:l.top+pad}))).png().toBuffer();
 const{data:b}=await sharp(big).extract({left:pad,top:pad,width:W,height:W}).resize(size,size).raw().toBuffer({resolveWithObject:true});
 const save=(f,sn)=>{const o=Buffer.from(b);for(let i=0;i<size*size;i++){const a=o[i*4+3]/255,x=(i%size)/2,y=(i/size|0)/2,lm=(o[i*4]+o[i*4+1]+o[i*4+2])/3;
  const bl=Math.sin(x*.035+Math.sin(y*.021)*2)+Math.sin(y*.041+Math.sin(x*.017)*3);const w=sn?Math.min(1,Math.max(0,(bl*.22+.42+(lm-62)/75)*1.25))*.93:0;
  for(let c=0;c<3;c++){let v=Math.min(255,o[i*4+c]*gain[c]);v=v*a+bg[c]*(1-a);o[i*4+c]=v+([232,238,246][c]*(.82+.18*o[i*4+1]/160)-v)*w}
  o[i*4+3]=Math.max(3,o[i*4+3])}return sharp(o,{raw:{width:size,height:size,channels:4}}).png({compressionLevel:9}).toFile(O+f)};
 await save(out+'.png',0);if(snow)await save(out+'_snow.png',1)}
const T=R+'/treetex/',fir=T+'fir_sapling_medium/fir_sapling_medium_twigs_diff_1k.jpg';
const k=1024/400,tw=await Promise.all([[122,160,136,152],[262,180,122,152],[262,15,118,135]].map(r=>cut(fir,...r.map(v=>v*k),14)));
{const l=[];// bough: stem runs bottom centre -> top
 for(let i=0;i<13;i++){const t=i/12,y=960-t*760,s=(1.05-.55*t)*1.0;for(const sd of[-1,1])l.push(await place(tw[i%3],s*(.85+rnd()*.3),sd*(58-t*22+rnd()*10),512+sd*(190*(1-t*.6)),y-70,.85+rnd()*.4))}
 for(let i=0;i<5;i++)l.push(await place(tw[i%3],.95-.08*i,rnd()*14-7,512,860-i*165,1));
 await finish(l,'bough',[52,66,34],1024,1024,[1.15,1.2,1.05],1)}
const lf=T+'island_tree_01/island_tree_01_leaves_diff_1k.jpg',lv=await Promise.all([[5,5,56,156],[64,5,74,152],[204,14,58,132],[4,248,72,140],[84,230,62,160]].map(r=>cut(lf,...r.map(v=>v*k))));
{const l=[];for(let i=0;i<150;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*400,x=512+Math.cos(a)*r,y=512+Math.sin(a)*r;l.push(await place(lv[i%5],.3+rnd()*.14,a*57.3+90+rnd()*80-40,x,y,.55+.6*i/150))}
 await finish(l,'leaves',[60,84,30],1024,1024,[.8,1.0,.75])}
console.log(fs.readdirSync(O).length,'textures');
