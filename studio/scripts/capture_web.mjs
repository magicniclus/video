#!/usr/bin/env node
// Capture web pour les paniers de vie.
//   node capture_web.mjs explore <url> <preuve.png> [--wait=ms]
//       -> capture du haut de page (preuve du prix) + liste JSON des images de la page
//   node capture_web.mjs images <dossier> <prefixe> <url1> <url2> ...
//       -> télécharge les fichiers image eux-mêmes (pleine résolution, sans habillage du site)
// Ne contourne aucun blocage : si le site répond par un captcha ou un défi, le script le signale et s'arrête.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
import fs from 'node:fs';
import path from 'node:path';

const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy;
const REFUS = [
  'Continuer sans accepter', 'Tout refuser', 'Refuser tout', 'Refuser', 'Je refuse',
  'Reject all', 'Decline all', 'Decline', 'Refuse', 'Only necessary', 'Necessary only',
  'Uniquement les cookies nécessaires', 'Cookies essentiels uniquement',
];
const BLOCAGE = /captcha|just a moment|un instant|verify you are human|vérifiez que vous êtes|enable js and disable any ad blocker|access denied|datadome/i;

async function ouvrir() {
  const browser = await chromium.launch({ proxy: PROXY ? { server: PROXY } : undefined });
  const context = await browser.newContext({
    viewport: { width: 1080, height: 1920 },
    deviceScaleFactor: 2,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
  });
  return { browser, context };
}

async function refuserCookies(page) {
  for (const frame of page.frames()) {
    for (const libelle of REFUS) {
      const b = frame.getByRole('button', { name: libelle, exact: false }).first();
      try {
        if (await b.isVisible({ timeout: 300 })) { await b.click({ timeout: 2000 }); return libelle; }
      } catch {}
      const l = frame.getByText(libelle, { exact: true }).first();
      try {
        if (await l.isVisible({ timeout: 200 })) { await l.click({ timeout: 2000 }); return libelle; }
      } catch {}
    }
  }
  return null;
}

async function explore(url, preuve, attente) {
  const { browser, context } = await ouvrir();
  const page = await context.newPage();
  const vues = new Map();
  page.on('response', (r) => {
    const t = r.headers()['content-type'] || '';
    if (t.startsWith('image/') || t.startsWith('video/')) vues.set(r.url(), t);
  });
  let statut = 0;
  try {
    const rep = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    statut = rep ? rep.status() : 0;
  } catch (e) { console.log(JSON.stringify({ url, erreur: String(e).slice(0, 300) })); await browser.close(); return; }
  await page.waitForTimeout(attente);
  const cookies = await refuserCookies(page);
  await page.waitForTimeout(1500);
  const titre = await page.title();
  const texte = (await page.evaluate(() => document.body ? document.body.innerText : '')).slice(0, 200000);
  const bloque = statut === 403 || statut === 429 || (BLOCAGE.test(titre + ' ' + texte.slice(0, 600)) && texte.length < 2500);
  fs.mkdirSync(path.dirname(preuve), { recursive: true });
  await page.screenshot({ path: preuve });
  let images = [];
  if (!bloque) {
    // fait défiler pour déclencher le chargement différé
    for (let y = 0; y < 12; y++) { await page.mouse.wheel(0, 1600); await page.waitForTimeout(350); }
    await page.evaluate(() => window.scrollTo(0, 0));
    images = await page.evaluate(() => {
      const s = new Set();
      const add = (u) => { if (u && !u.startsWith('data:')) { try { s.add(new URL(u, location.href).href); } catch {} } };
      document.querySelectorAll('img').forEach((i) => {
        add(i.currentSrc || i.src); add(i.getAttribute('data-src')); add(i.getAttribute('data-lazy'));
        (i.getAttribute('srcset') || '').split(',').forEach((p) => add(p.trim().split(' ')[0]));
      });
      document.querySelectorAll('source').forEach((i) => { add(i.src); (i.getAttribute('srcset') || '').split(',').forEach((p) => add(p.trim().split(' ')[0])); });
      document.querySelectorAll('a[href]').forEach((a) => { if (/\.(jpe?g|png|webp|mp4)(\?|$)/i.test(a.href)) add(a.href); });
      document.querySelectorAll('video').forEach((v) => { add(v.currentSrc || v.src); add(v.poster); });
      return [...s];
    });
  }
  console.log(JSON.stringify({ url, statut, titre, cookies, bloque, preuve, texte, images, reseau: [...vues.keys()] }));
  await browser.close();
}

async function images(dossier, prefixe, urls) {
  const { browser, context } = await ouvrir();
  fs.mkdirSync(dossier, { recursive: true });
  let n = 0;
  for (const u of urls) {
    n += 1;
    try {
      const r = await context.request.get(u, { timeout: 60000 });
      const type = r.headers()['content-type'] || '';
      if (!r.ok() || !/^(image|video)\//.test(type)) { console.log(`ECHEC ${r.status()} ${type} ${u}`); continue; }
      const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : type.includes('mp4') ? 'mp4' : 'jpg';
      const f = path.join(dossier, `${prefixe}-${n}.${ext}`);
      fs.writeFileSync(f, await r.body());
      console.log(`OK ${f} ${u}`);
    } catch (e) { console.log(`ECHEC ${String(e).slice(0, 120)} ${u}`); }
  }
  await browser.close();
}

const [mode, ...reste] = process.argv.slice(2);
if (mode === 'explore') {
  const attente = Number((reste.find((a) => a.startsWith('--wait=')) || '--wait=5000').split('=')[1]);
  await explore(reste[0], reste[1], attente);
} else if (mode === 'images') {
  await images(reste[0], reste[1], reste.slice(2));
} else {
  console.error('usage: capture_web.mjs explore <url> <preuve.png> | images <dossier> <prefixe> <urls...>');
  process.exit(1);
}
