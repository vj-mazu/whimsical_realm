// node tools/face-paint.mjs   paints the three faces (open eyes on the left half, closed on the right) into public/models/face_*.webp
import { chromium } from 'playwright-core'; import { writeFileSync } from 'node:fs';
const page = () => {
const lerp = (a, b, t) => a + (b - a) * t;
function paint(o) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 2048, 1024);
  for (const shut of [0, 1]) {
    g.save(); g.beginPath(); g.rect(shut * 1024 + 8, 0, 1016, 1024); g.clip(); g.fillStyle = o.skin; g.fillRect(shut * 1024 + 8, 0, 1016, 1024); g.translate(shut * 1024 + 512, 512); g.scale(465, -465); g.lineCap = g.lineJoin = 'round';
    const blob = (x, y, rx, ry, col, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    for (const s of [-1, 1]) blob(s * .6, -.42, .26, .15, '#f0705a', o.blush); blob(0, .62, 1.1, .5, '#b0603c', .1); blob(0, -1.0, .8, .22, '#a8583a', .22);
    const taper = (p, w0, w1, col) => { const n = 110; g.fillStyle = col; for (let i = 0; i <= n; i++) { const t = i / n, a = 1 - t, x = a * a * p[0] + 2 * a * t * p[2] + t * t * p[4], y = a * a * p[1] + 2 * a * t * p[3] + t * t * p[5]; g.beginPath(); g.arc(x, y, lerp(w0, w1, t) * Math.min(1, .45 + t * 7), 0, 7); g.fill(); } };
    for (const s of [-1, 1]) { g.save(); g.translate(s * o.ex, o.ey); g.scale(s, 1); const w = o.ew, h = o.eh; // drawn for the viewer's right eye, mirrored for the left; +x = outer corner
      if (!shut) {
        const shape = () => { g.beginPath(); g.moveTo(-w * .95, -h * .1); g.bezierCurveTo(-w * .85, h * .75, -w * .1, h * 1.12, w * .45, h * .98); g.bezierCurveTo(w * .85, h * .88, w * 1.02, h * .4, w * .95, h * .0); g.bezierCurveTo(w * .85, -h * .8, w * .35, -h * 1.02, -w * .1, -h * .98); g.bezierCurveTo(-w * .6, -h * .92, -w * .9, -h * .55, -w * .95, -h * .1); g.closePath(); };
        g.save(); shape(); g.fillStyle = '#fffaf6'; g.fill(); g.clip(); const iw = w * o.iris, ih = h * 1.0; g.save(); g.translate(-w * .06, -h * .02); g.scale(iw, ih); const q = g.createLinearGradient(0, 1, 0, -1); o.irisC.forEach((k, i) => q.addColorStop(i / (o.irisC.length - 1), k)); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fillStyle = o.irisC[0]; g.fill(); g.beginPath(); g.arc(0, -.03, .88, 0, 7); g.fillStyle = q; g.fill();
        for (let i = 0; i < 46; i++) { const t = i / 46 * 6.283, r0 = .42 + .1 * Math.sin(i * 5.3), r1 = .8 + .08 * Math.sin(i * 3.1); g.globalAlpha = .16 + .12 * Math.sin(i * 7.7); g.strokeStyle = i % 2 ? o.irisC.at(-1) : o.irisC[0]; g.lineWidth = .03; g.beginPath(); g.moveTo(Math.cos(t) * r0, Math.sin(t) * r0); g.lineTo(Math.cos(t) * r1, Math.sin(t) * r1); g.stroke(); } g.globalAlpha = 1;
        g.save(); g.scale(.34, .46); g.beginPath(); g.arc(0, .12, 1, 0, 7); g.fillStyle = o.pupil; g.fill(); g.restore(); { g.save(); g.beginPath(); g.arc(0, -.03, .86, 0, 7); g.clip(); const m = g.createRadialGradient(0, .32, .72, 0, .32, 1.25); m.addColorStop(0, o.irisC.at(-1) + '00'); m.addColorStop(.55, o.irisC.at(-1) + 'cc'); m.addColorStop(1, '#fff6dcee'); g.fillStyle = m; g.fillRect(-1, -1, 2, 1.1); g.restore(); } g.restore();
        g.fillStyle = '#5a2c3444'; g.fillRect(-w, h * .5, w * 2, h); g.fillStyle = '#fff'; g.save(); g.scale(s, 1); g.beginPath(); g.ellipse(-w * .3, h * .38, w * .22, h * .23, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w * .26, -h * .42, w * .11, h * .12, 0, 0, 7); g.fill(); g.restore(); g.restore();
        taper([-w * 1.0, h * .0, -w * .55, h * 1.12, w * .42, h * 1.0], .012, .04 * o.lash, o.ink); taper([w * .4, h * 1.0, w * .95, h * .95, w * 1.18, h * .42], .04 * o.lash, .014, o.ink); if (o.spike !== 0) { taper([w * .92, h * .72, w * 1.14, h * .82, w * 1.24, h * .74], .022 * o.lash, .003, o.ink);  } taper([w * .95, h * .1, w * 1.06, -h * .2, w * .8, -h * .62], .014, .006, o.ink); taper([-w * .45, -h * .97, w * .1, -h * 1.12, w * .6, -h * .84], .004, .009, '#8a4538'); taper([-w * .5, h * 1.32, w * .2, h * 1.5, w * .95, h * 1.12], .003, .007, '#b06a50');
      } else { taper([-w, -h * .35, 0, -h * .9, w * 1.1, -h * .2], .014, .032, o.ink); }
      const [bx0, by0, bx1, by1, bx2, by2] = o.brow; taper([bx0, by0, bx1, by1, bx2, by2], o.browW, o.browW * .3, o.browC); g.restore(); }
    blob(.02, o.ey - .2, .07, .06, '#c8694a', .75); o.extra?.(g, taper, blob);
    g.strokeStyle = '#7a2f2a'; g.lineWidth = .018;
    if (o.mouth === 'smile') { taper([-.15, -.58, 0, -.665, .19, -.555], .008, .011, '#8a3a32'); blob(0, -.72, .12, .04, '#c0644a', .5); }
    if (o.mouth === 'grin') { g.beginPath(); g.moveTo(-.2, -.53); g.quadraticCurveTo(.03, -.6, .26, -.47); g.quadraticCurveTo(.16, -.75, .0, -.73); g.quadraticCurveTo(-.14, -.7, -.2, -.53); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke(); taper([-.16, -.61, .02, -.66, .2, -.58], .003, .003, '#d8b0a8'); }
    if (o.mouth === 'clench') { g.beginPath(); g.moveTo(-.26, -.58); g.quadraticCurveTo(0, -.49, .26, -.58); g.quadraticCurveTo(.29, -.7, .2, -.74); g.quadraticCurveTo(0, -.69, -.2, -.74); g.quadraticCurveTo(-.29, -.7, -.26, -.58); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = .024; g.stroke(); g.lineWidth = .009; g.beginPath(); g.moveTo(-.25, -.645); g.quadraticCurveTo(0, -.59, .25, -.645); for (const x of [-.15, -.05, .05, .15]) { g.moveTo(x, -.55); g.lineTo(x, -.71); } g.stroke(); }
    g.restore();
  }
  return c.toDataURL('image/webp', .92);
}
return {
  kai: paint({ skin: '#ffdcc6', blush: .6, ex: .43, ey: -.16, ew: .235, eh: .262, iris: .7, irisC: ['#4a0c10', '#8f1a18', '#d8452c', '#ff9a62'], pupil: '#38060c', ink: '#33202c', lash: 1, brow: [-.2, .31, .02, .39, .26, .55], browW: .017, browC: '#8d8aa6', mouth: 'smile' }),
  agni: paint({ skin: '#ffd8bd', blush: .45, ex: .43, ey: -.13, ew: .225, eh: .235, iris: .72, irisC: ['#5a0808', '#b8140e', '#f0381e', '#ffb03c'], pupil: '#3a0406', ink: '#1c1418', lash: 1.15, brow: [-.24, .22, .02, .33, .3, .56], browW: .038, browC: '#1f171c', mouth: 'grin' }),
  vajra: paint({ skin: '#eab48c', blush: .2, ex: .4, ey: -.1, ew: .2, eh: .165, iris: .6, irisC: ['#1f120c', '#3e2415', '#6a4022', '#a06a34'], pupil: '#120a06', ink: '#1a1210', lash: 1.1, spike: 0, brow: [-.24, .17, .02, .2, .34, .47], browW: .058, browC: '#241c1c', mouth: 'clench', extra: (g, taper) => { for (const [a, w] of [[[-.34, .5, -.24, .3, -.2, .1], .014], [[-.12, .42, -.22, .32, -.34, .3], .012], [[.44, -.42, .56, -.38, .7, -.28], .014], [[.5, -.5, .6, -.48, .72, -.42], .011], [[-.6, -.5, -.52, -.42, -.42, -.4], .011]]) taper(a, w, .004, '#b0593f'); taper([-.07, .16, -.05, .24, -.09, .31], .012, .004, '#a8603f'); taper([.07, .16, .05, .24, .09, .31], .012, .004, '#a8603f'); } }),
}; };
const b = await chromium.launch({ channel: 'msedge', headless: true }), p = await b.newPage(), r = await p.evaluate(page); await b.close();
for (const k in r) writeFileSync(`public/models/face_${k}.webp`, Buffer.from(r[k].split(',')[1], 'base64')); console.log('faces painted');
