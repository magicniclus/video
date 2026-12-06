// Storyboard fidèle : une image réelle de la composition par plan (plus les instants clés), assemblées en planche.
// usage (depuis studio/remotion) : node storyboard_images.mjs <dossier_episode>
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'fs'; import path from 'path'; import {execFileSync} from 'child_process';
const ep = path.resolve(process.argv[2]); const tl = JSON.parse(fs.readFileSync(`${ep}/sortie/timeline.json`));
const out = `${ep}/sortie/vignettes`; fs.rmSync(out, {recursive: true, force: true}); fs.mkdirSync(out, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.jsx'), publicDir: path.resolve('public')});
const inputProps = {tl};
const composition = await selectComposition({serveUrl, id: 'Panier', inputProps});
const cases = [];
tl.plans.forEach((p, i) => {
  const n = p.a - p.de; let f = p.de + Math.round(n * 0.6), note = '';
  if (p.apercu) { f = Math.round((p.apercu.de + p.apercu.a) / 2); note = ' [relance]'; }
  if (p.prix_a_f) f = Math.min(p.a - 1, p.prix_a_f + 22);
  if (p.repere_a_f) f = Math.min(p.a - 1, p.repere_a_f + 14);
  if (p.gris_a_f) { cases.push({f: p.gris_a_f - 4, t: p.de, titre: p.titre + ' (avant)', i}); f = Math.min(p.a - 1, p.gris_a_f + 14); }
  if (i === 0) f = 0;
  cases.push({f, t: p.de, titre: p.titre + note, i});
  if (p.abonnement) cases.push({f: p.abonnement[0] + 14, t: p.abonnement[0], titre: '« Abonne-toi » (' + (p.abonnement[0] / tl.fps).toFixed(1) + ' s)', i});
});
for (const [k, c] of cases.entries()) {
  c.file = `${out}/${String(k).padStart(2, '0')}.jpg`;
  await renderStill({composition: {...composition, durationInFrames: tl.duree}, serveUrl, output: c.file, frame: Math.min(c.f, tl.duree - 1), inputProps, imageFormat: 'jpeg', jpegQuality: 80, scale: 0.3});
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const html = `<meta charset=utf-8><style>body{margin:0;background:#111;color:#fff;font:15px/1.25 sans-serif;width:2040px}h1{font-size:26px;margin:16px 20px}
.g{display:grid;grid-template-columns:repeat(6,324px);gap:14px 16px;padding:0 20px 20px}.c img{width:324px;display:block;border-radius:6px}.c b{color:#D4AF37}.c div{padding:6px 2px 0;min-height:76px}</style>
<h1>Épisode ${tl.numero} : storyboard, ${(tl.duree / tl.fps).toFixed(1)} s, ${tl.plans.length} plans (images réelles de la composition)</h1><div class=g>` +
  cases.map((c) => `<div class=c><img src="file://${c.file}"><div><b>${(c.t / tl.fps).toFixed(1)} s</b> · image à ${(c.f / tl.fps).toFixed(1)} s<br>${esc(c.titre)}</div></div>`).join('') + '</div>';
fs.writeFileSync(`${ep}/sortie/storyboard.html`, html);
const pw = (await import(process.env.PLAYWRIGHT_MODULE + '/index.js')).default ?? (await import(process.env.PLAYWRIGHT_MODULE + '/index.js'));
const b = await pw.chromium.launch(); const pg = await b.newPage({viewport: {width: 2040, height: 1000}});
await pg.goto(`file://${ep}/sortie/storyboard.html`); await pg.screenshot({path: `${ep}/sortie/storyboard.png`, fullPage: true}); await b.close();
console.log(cases.length, 'images ->', `${ep}/sortie/storyboard.png`);
