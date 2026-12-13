import React from 'react';
import {AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, interpolate, spring, Easing} from 'remotion';

// Zone sûre : tout l'habillage tient entre y = 300 et y = 1500 (reste visible après recadrage 4:5 d'Instagram et sous l'interface des applis). L'image de fond, elle, peut déborder.
const HAUT = 286, BAS = 1500;
const ease = Easing.bezier(0.4, 0, 0.2, 1);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

const eur = (v) => {
  const ent = Math.floor(v + 1e-6), cts = Math.round((v - ent) * 100);
  const s = String(ent).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (cts ? `${s},${String(cts).padStart(2, '0')}` : s) + ' €';
};
const px = (a) => (a && a.approx ? '≈ ' : '') + eur(a.prix);
const prixCourt = (v) => v >= 1e6 ? `${(v / 1e6).toLocaleString('fr-FR', {maximumFractionDigits: 1})} M€` : eur(v);

const Polices = () => (
  <style>{`
    @font-face{font-family:'Anton';src:url(${staticFile('fonts/Anton.woff2')}) format('woff2');}
    @font-face{font-family:'Inter';src:url(${staticFile('fonts/Inter.woff2')}) format('woff2');font-weight:100 900;}
  `}</style>
);

// Média animé : plein écran recadré, ou image nette posée sur son propre fond flouté
const Media = ({plan, f, n}) => {
  const [x0, y0, z0, x1, y1, z1] = plan.mv || [0.5, 0.5, 1, 0.5, 0.5, 1];
  const p = interpolate(f, [0, Math.max(n - 1, 1)], [0, 1], {...clamp, easing: Easing.bezier(0.3, 0, 0.5, 1)});
  const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p, z = z0 + (z1 - z0) * p;
  const src = staticFile(plan.media);
  const video = plan.media.endsWith('.mp4');
  const pos = `${x * 100}% ${y * 100}%`;
  if (video) {
    return <AbsoluteFill style={{overflow: 'hidden'}}>
      <OffthreadVideo src={src} muted style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})`}} />
    </AbsoluteFill>;
  }
  if (plan.mode === 'pose') {
    return <AbsoluteFill style={{overflow: 'hidden', backgroundColor: '#000'}}>
      <Img src={src} style={{position: 'absolute', inset: -80, width: 1240, height: 2080, objectFit: 'cover', filter: 'blur(38px) brightness(0.55)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 470, height: 980, overflow: 'hidden', boxShadow: '0 30px 80px #000a'}}>
        <Img src={src} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${z})`, transformOrigin: pos}} />
      </div>
    </AbsoluteFill>;
  }
  return <AbsoluteFill style={{overflow: 'hidden'}}>
    <Img src={src} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${z})`, transformOrigin: pos, filter: plan.flou ? `blur(${plan.flou}px)` : 'none'}} />
  </AbsoluteFill>;
};

const Voile = () => <AbsoluteFill style={{background: 'linear-gradient(#000b 0%, #0000 26%, #0000 52%, #000c 82%, #000e 100%)'}} />;

const Compteur = ({tl, frame, etape}) => {
  const c = tl.marque.couleurs;
  const cp = tl.compteur || {sens: 'descend', libelle: 'RESTE', depart: tl.budget, entree: 170};
  let val = cp.depart, actif = null;
  for (const e of tl.etapes) {
    if (frame >= e.f) {
      const p = interpolate(frame, [e.f, e.f + 18], [0, 1], {...clamp, easing: ease});
      val = e.avant + (e.apres - e.avant) * p;
      if (p >= 1) val = e.apres;
      actif = frame < e.f + 48 ? e : null;
    }
  }
  const enBaisse = actif && frame < actif.f + 18;
  const nb = tl.comparatif ? tl.comparatif.biens.length : tl.nb;
  const entree = spring({frame: frame - cp.entree, fps: 30, config: {damping: 14}});
  return <div style={{position: 'absolute', top: HAUT + 14, left: 48, right: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    zIndex: 10, padding: cp.double ? '0 34px 80px' : '0 34px 16px', height: cp.double ? 216 : 136, boxSizing: 'border-box', background: c.fond + 'ee', border: `3px solid ${c.accent}`, borderRadius: 28, transform: `translateY(${(1 - entree) * -60}px)`, opacity: entree}}>
    <span style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 30, letterSpacing: 3, color: c.accent}}>{cp.libelle}<span style={{color: c.texte, marginLeft: 18, letterSpacing: 1}}>{Math.min(Math.max(etape, 1), nb)}/{nb}</span></span>
    <div style={{position: 'absolute', left: 34, right: 34, top: 112, height: 8, display: 'flex', gap: 8}}>
      {Array.from({length: nb}).map((_, i) => <div key={i} style={{flex: 1, borderRadius: 4, background: i < etape ? c.accent : '#ffffff2e'}} />)}
    </div>
    <span style={{fontFamily: 'Anton', fontSize: 74, color: actif ? c.depense : c.texte, fontVariantNumeric: 'tabular-nums', transform: `scale(${enBaisse ? 1.04 : 1})`}}>{eur(enBaisse ? Math.round(val) : val)}</span>
    {cp.double && <div style={{position: 'absolute', left: 34, right: 34, top: 136, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: `2px solid ${c.accent}55`}}>
      <span style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 30, letterSpacing: 3, color: c.depense}}>{cp.double}</span>
      <span style={{fontFamily: 'Anton', fontSize: 50, color: c.depense, fontVariantNumeric: 'tabular-nums'}}>{eur(enBaisse ? Math.round(Math.abs(cp.depart - val)) : Math.round(Math.abs(cp.depart - val) * 100) / 100)}</span>
    </div>}
    {actif && <div style={{position: 'absolute', right: 30, top: cp.double ? 228 : 148, fontFamily: 'Inter', fontWeight: 800, fontSize: 44, color: c.depense,
      background: c.fond + 'ee', padding: '6px 22px', borderRadius: 999, opacity: interpolate(frame, [actif.f, actif.f + 5, actif.f + 40, actif.f + 48], [0, 1, 1, 0], clamp)}}>{cp.sens === 'monte' ? '+' : '−'} {(tl.achats[actif.achat] || {}).approx ? '≈ ' : ''}{eur(actif.prix)}</div>}
  </div>;
};

const Etiquette = ({tl, plan, f}) => {
  const c = tl.marque.couleurs, a = plan.etiquette_libre || tl.achats[plan.achat];
  const etape = plan.etiquette_libre ? null : tl.etapes.find((e) => e.achat === plan.achat);
  const immediat = (tl.marque.affichage || {}).prix_immediat;
  const prixVisible = immediat || (etape && plan.de + f >= etape.f);
  // l'étiquette n'entre qu'une fois par achat : aux changements de photo suivants elle reste en place
  const premier = plan.etiquette_libre ? plan : tl.plans.find((p) => p.achat === plan.achat && !p.scene && !p.etiquette_libre);
  const fa = plan.de + f - (premier ? premier.de : plan.de);
  const pop = immediat ? spring({frame: fa - 3, fps: 30, config: {damping: 11, stiffness: 180}}) : prixVisible ? spring({frame: plan.de + f - etape.f, fps: 30, config: {damping: 11, stiffness: 180}}) : 0;
  const entree = spring({frame: fa, fps: 30, config: {damping: 16}});
  return <div style={{position: 'absolute', left: 0, top: plan.etiquette_haut || 1150, transform: `translateX(${(1 - entree) * -500}px)`, background: c.fond, borderLeft: `14px solid ${c.accent}`,
    padding: '18px 34px 20px 30px', borderRadius: '0 22px 22px 0', maxWidth: 900}}>
    <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 44, color: c.texte}}>{a.court}</div>
    {a.detail && a.detail.map((l, i) => <div key={i} style={{fontFamily: 'Inter', fontWeight: 600, fontSize: 30, color: c.texte, opacity: 0.85, marginTop: 2}}>{l}</div>)}
    {prixVisible && <div style={{fontFamily: 'Anton', fontSize: 78, color: c.accent, transform: `scale(${0.6 + 0.4 * pop})`, transformOrigin: 'left center', lineHeight: 1.15}}>{px(a)}</div>}
  </div>;
};

const usd = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' $';
const prixOrig = (b) => (b.prix_aed !== undefined ? String(Math.round(b.prix_aed)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' AED' : usd(b.prix_usd));

// Comparatif : étiquette d'un bien (prix exact en dollars, conversion en euros dessous, surface, point fort). Elle n'entre qu'une fois par série de plans du même bien.
const EtiquetteBien = ({tl, plan, f}) => {
  const c = tl.marque.couleurs, b = tl.comparatif.biens[plan.bien];
  // une seule entrée par bien sur toute la vidéo : au retour du bien (après le trio par exemple), l'étiquette est déjà en place
  const premier = tl.plans.find((p) => p.type === 'produit' && p.bien === plan.bien);
  const fa = plan.de + f - (premier ? premier.de : plan.de);
  const entree = spring({frame: fa, fps: 30, config: {damping: 16}}), pop = spring({frame: fa - 3, fps: 30, config: {damping: 11, stiffness: 180}});
  return <div style={{position: 'absolute', left: 0, top: 930, transform: `translateX(${(1 - entree) * -700}px)`, background: c.fond, borderLeft: `14px solid ${c.accent}`,
    padding: '18px 34px 18px 30px', borderRadius: '0 22px 22px 0', maxWidth: 960}}>
    <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 44, color: c.texte}}>{b.court}</div>
    <div style={{fontFamily: 'Inter', fontWeight: 600, fontSize: 32, color: c.texte, opacity: 0.9, marginTop: 2}}>{Math.round(b.m2).toLocaleString('fr-FR')} m² · {b.fort}</div>
    <div style={{fontFamily: 'Anton', fontSize: 84, color: c.accent, transform: `scale(${0.6 + 0.4 * pop})`, transformOrigin: 'left center', lineHeight: 1.15, whiteSpace: 'nowrap'}}>{prixOrig(b)}</div>
    <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 42, color: c.texte, fontVariantNumeric: 'tabular-nums'}}>= {eur(b.prix_eur)}</div>
    <div style={{fontFamily: 'Inter', fontWeight: 500, fontSize: 24, color: c.texte, opacity: 0.75, marginTop: 4}}>{tl.comparatif.taux_mention}</div>
  </div>;
};

// Comparatif : les trois biens côte à côte avec leur prix ; au choix, les deux écartés se grisent et le retenu s'ouvre en plein écran
const Trio = ({tl, plan, f}) => {
  const c = tl.marque.couleurs, B = tl.comparatif.biens, ch = tl.comparatif.choix, F = plan.de + f;
  const g = plan.gris_a_f !== undefined ? interpolate(F, [plan.gris_a_f, plan.gris_a_f + 8], [0, 1], clamp) : 0;
  const ouv = plan.plein_a_f !== undefined ? interpolate(F, [plan.plein_a_f, plan.plein_a_f + 10], [0, 1], {...clamp, easing: ease}) : 0;
  const q = spring({frame: f - 4, fps: 30, config: {damping: 12, stiffness: 170}}) * (1 - g);
  return <AbsoluteFill style={{background: c.fond}}>
    {B.map((b, i) => {
      const choisi = i === ch, gris = choisi ? 0 : g, s = spring({frame: f - i * 3, fps: 30, config: {damping: 15}});
      const left = choisi ? 360 * i * (1 - ouv) : 360 * i, width = choisi ? 360 + 720 * ouv : 360;
      return <div key={i} style={{position: 'absolute', left, width, top: 0, height: 1920, overflow: 'hidden', zIndex: choisi ? 2 : 1, transform: `scale(${1.04 - 0.04 * s})`,
        boxShadow: choisi && g > 0 ? `0 0 0 ${6 * g * (1 - ouv)}px ${c.accent}` : 'none'}}>
        <Img src={staticFile(b.image)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: b.cadre || '50% 50%', transform: `scale(${1.03 + f * 0.0010})`, filter: `grayscale(${gris}) brightness(${1 - 0.55 * gris})`}} />
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(#0008 0%, #0000 30%, #0000 45%, #000b 75%, #000d 100%)', boxShadow: 'inset -2px 0 0 #000, inset 2px 0 0 #000'}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 480, textAlign: 'center', fontFamily: 'Anton', fontSize: 150, lineHeight: 1, color: gris > 0.5 ? '#999' : c.texte, textShadow: '0 6px 24px #000', opacity: 1 - ouv}}>{i + 1}</div>
        <div style={{position: 'absolute', left: 0, width: 360, top: 1010, textAlign: 'center', opacity: (1 - 0.45 * gris) * (1 - ouv)}}>
          <div style={{fontFamily: 'Inter', fontWeight: 800, fontSize: 36, color: c.texte, textShadow: '0 3px 10px #000'}}>{b.mini}</div>
          <div style={{fontFamily: 'Anton', fontSize: 56, color: gris > 0.5 ? '#aaa' : c.accent, lineHeight: 1.2, whiteSpace: 'nowrap', textShadow: '0 3px 12px #000'}}>{prixOrig(b)}</div>
          <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 27, color: c.texte, textShadow: '0 3px 10px #000', whiteSpace: 'nowrap'}}>= {eur(Math.round(b.prix_eur))}</div>
        </div>
      </div>;
    })}
    <div style={{position: 'absolute', left: 0, right: 0, top: 720, display: 'flex', justifyContent: 'center', zIndex: 3}}>
      <div style={{background: c.accent, color: c.fond, fontFamily: 'Anton', fontSize: 104, padding: '10px 52px 16px', borderRadius: 999, transform: `scale(${q}) rotate(-2deg)`, boxShadow: '0 10px 30px #0009'}}>{plan.question}</div>
    </div>
  </AbsoluteFill>;
};

const Badge = ({tl, texte, f, haut = 484}) => {
  const c = tl.marque.couleurs, s = spring({frame: f, fps: 30, config: {damping: 12, stiffness: 170}});
  if (f < 0) return null;
  return <div style={{position: 'absolute', right: 48, top: haut, fontFamily: 'Inter', fontWeight: 800, fontSize: 46, color: c.fond, background: c.texte,
    padding: '12px 28px', borderRadius: 16, transform: `scale(${s}) rotate(-2deg)`, transformOrigin: 'right center', boxShadow: '0 10px 30px #0008'}}>{texte}</div>;
};

const Abonnement = ({tl, frame, de, a}) => {
  if (frame < de || frame > a) return null;
  const c = tl.marque.couleurs;
  const s = spring({frame: frame - de, fps: 30, config: {damping: 9, stiffness: 190}}) * interpolate(frame, [a - 7, a], [1, 0], clamp);
  return <div style={{position: 'absolute', left: 48, top: 484, display: 'flex', alignItems: 'center', gap: 16, fontFamily: 'Inter', fontWeight: 800, fontSize: 42,
    color: c.fond, background: c.accent, padding: '14px 30px 14px 22px', borderRadius: 999, transform: `scale(${s})`, transformOrigin: 'left center', boxShadow: '0 10px 30px #0008'}}>
    <svg width="44" height="44" viewBox="0 0 24 24"><path fill={c.fond} d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"/></svg>
    Abonne-toi
  </div>;
};

const SousTitres = ({tl, frame}) => {
  const g = tl.sous_titres.find((s) => frame >= s.de && frame < s.a);
  if (!g) return null;
  const c = tl.marque.couleurs;
  let courant = 0; g.mots.forEach((m, i) => { if (frame >= m.de) courant = i; });
  return <div style={{position: 'absolute', left: 60, right: 60, top: 1322, height: 130, zIndex: 10, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '0 18px',
    fontFamily: 'Inter', fontWeight: 800, fontSize: g.mots.map((m) => m.m).join(' ').length > 26 ? 52 : 62, lineHeight: 1.1, textAlign: 'center',
    textShadow: '0 4px 14px #000, 0 0 4px #000'}}>
    {g.mots.map((m, i) => <span key={i} style={{color: i === courant ? c.accent : c.texte, transform: `scale(${i === courant ? 1.06 : 1})`}}>{m.m}</span>)}
  </div>;
};

const Petit = ({children, style}) => <div style={{position: 'absolute', fontFamily: 'Inter', fontWeight: 500, fontSize: 26, color: '#fff', opacity: 0.85, textShadow: '0 2px 6px #000', ...style}}>{children}</div>;

const Accroche = ({tl, f}) => {
  const c = tl.marque.couleurs;
  const s1 = spring({frame: f - 2, fps: 30, config: {damping: 14}});
  const s2 = spring({frame: f - 14, fps: 30, config: {damping: 12}});
  const p = interpolate(f, [70, 120], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const montant = Math.round(tl.accroche.montant * p);
  const boules = [10, 11, 20, 26];
  return <AbsoluteFill style={{background: `radial-gradient(circle at 50% 42%, #3a2f10 0%, ${c.fond} 62%)`, alignItems: 'center', justifyContent: 'center'}}>
    <div style={{position: 'absolute', top: 470, fontFamily: 'Inter', fontWeight: 700, fontSize: 30, letterSpacing: 8, color: c.accent, opacity: s1}}>RÉSULTAT DU TIRAGE</div>
    <div style={{position: 'absolute', top: 540, fontFamily: 'Inter', fontWeight: 800, fontSize: 64, letterSpacing: 3, color: c.texte, opacity: s1, transform: `translateY(${(1 - s1) * 30}px)`}}>10 NOVEMBRE 2026</div>
    <div style={{position: 'absolute', top: 650, fontFamily: 'Anton', fontSize: 150, color: c.accent, transform: `scale(${s2})`}}>EUROMILLIONS</div>
    <div style={{position: 'absolute', top: 880, fontFamily: 'Anton', fontSize: 168, color: c.texte, fontVariantNumeric: 'tabular-nums', opacity: f >= 66 ? 1 : 0, whiteSpace: 'nowrap'}}>{eur(montant)}</div>
    <div style={{position: 'absolute', top: 1120, fontFamily: 'Inter', fontWeight: 700, fontSize: 44, color: c.texte, opacity: interpolate(f, [84, 96], [0, 1], clamp)}}>1 seul ticket gagnant</div>
  </AbsoluteFill>;
};

// Accroche courte : le montant seul, plein écran, puis le nom de la chaîne
// Accroche : une photo de l'épisode plein écran, le montant par-dessus, lisible dès la toute première image
const Montant = ({tl, plan, f, n}) => {
  const c = tl.marque.couleurs;
  const s = spring({frame: f + 5, fps: 30, config: {damping: 13, stiffness: 150}});
  const ombre = '0 6px 28px #000, 0 0 60px #000a';
  return <AbsoluteFill style={{background: `radial-gradient(circle at 50% 46%, #3a2f10 0%, ${c.fond} 62%)`, alignItems: 'center'}}>
    {plan.media && <><Media plan={plan} f={f} n={n} /><AbsoluteFill style={{background: 'linear-gradient(#0007 0%, #0002 28%, #0007 42%, #0007 56%, #0002 70%, #0009 100%)'}} /></>}
    <div style={{position: 'absolute', top: 700, fontFamily: 'Inter', fontWeight: 700, fontSize: 32, letterSpacing: 7, color: c.accent, textShadow: ombre}}>{tl.accroche.surtitre}</div>
    <div style={{position: 'absolute', top: 780, fontFamily: 'Anton', fontSize: tl.accroche.taille || (tl.accroche.texte ? 250 : 168), lineHeight: 1, color: c.texte, fontVariantNumeric: 'tabular-nums', whiteSpace: tl.accroche.taille ? 'normal' : 'nowrap', textAlign: 'center', width: 980, textShadow: ombre, transform: `scale(${0.9 + 0.1 * s})`}}>{tl.accroche.texte || eur(tl.accroche.montant)}</div>
    {tl.accroche.detail && <div style={{position: 'absolute', top: tl.accroche.taille ? 780 + 2 * tl.accroche.taille + 40 : 1070, fontFamily: 'Inter', fontWeight: 700, fontSize: 40, color: c.texte, textShadow: ombre, fontVariantNumeric: 'tabular-nums'}}>{tl.accroche.detail}</div>}
    {tl.accroche.detail2 && <div style={{position: 'absolute', top: 1136, fontFamily: 'Inter', fontWeight: 600, fontSize: 28, color: c.texte, textShadow: ombre, opacity: 0.9}}>{tl.accroche.detail2}</div>}
    {plan.illustration && (tl.marque.affichage || {}).mention_illustration && <div style={{position: 'absolute', left: 48, top: 1462, fontFamily: 'Inter', fontWeight: 700, fontSize: 26, color: c.fond, background: '#ffffffcc', padding: '4px 14px', borderRadius: 8}}>Image d'illustration</div>}
    {plan.credit && (tl.marque.affichage || {}).sources && <Petit style={{right: 48, top: 1466}}>Source : {plan.credit}</Petit>}
    {!tl.accroche.detail && tl.marque.nom_chaine && <div style={{position: 'absolute', top: 1040, fontFamily: 'Inter', fontWeight: 700, fontSize: 34, letterSpacing: 6, color: c.texte, textShadow: ombre, opacity: 0.9}}>{tl.marque.nom_chaine.toUpperCase()}</div>}
  </AbsoluteFill>;
};

// Carton de transition : une ligne en très grand sur le fond de la chaîne
const Carton = ({tl, plan, f}) => {
  const c = tl.marque.couleurs, o = interpolate(f, [0, 10], [0, 100], {...clamp, easing: ease});
  return <AbsoluteFill style={{background: `radial-gradient(circle at 50% 46%, #2a220c 0%, ${c.fond} 65%)`, alignItems: 'center'}}>
    <div style={{position: 'absolute', top: 800, left: 0, right: 0, textAlign: 'center', fontFamily: 'Anton', fontSize: 150, color: c.texte, clipPath: `inset(0 ${100 - o}% 0 0)`}}>{plan.carton}</div>
    <div style={{position: 'absolute', top: 1010, width: 220 * o / 100, height: 10, borderRadius: 5, background: c.accent}} />
  </AbsoluteFill>;
};

const CartePrix = ({tl, plan, f}) => {
  const c = tl.marque.couleurs, a = tl.achats[plan.achat];
  const s = spring({frame: f, fps: 30, config: {damping: 11, stiffness: 160}});
  return <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, #2a220c 0%, ${c.fond} 65%)`, alignItems: 'center', justifyContent: 'center'}}>
    <div style={{position: 'absolute', top: 700, fontFamily: 'Inter', fontWeight: 700, fontSize: 54, color: c.texte, textAlign: 'center', width: 960}}>{a.court}</div>
    <div style={{position: 'absolute', top: 800, fontFamily: 'Anton', fontSize: 150, color: c.accent, transform: `scale(${0.5 + 0.5 * s})`, whiteSpace: 'nowrap'}}>{eur(a.prix)}</div>
  </AbsoluteFill>;
};

const Split = ({tl, plan, f}) => {
  const c = tl.marque.couleurs, s = spring({frame: f, fps: 30, config: {damping: 15}});
  const bloc = (src, nom, prix, haut, dx) => <div style={{position: 'absolute', left: 0, right: 0, top: haut, height: 500, overflow: 'hidden', transform: `translateX(${(1 - s) * dx}px)`, background: '#000'}}>
    <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + f * 0.0012})`}} />
    <div style={{position: 'absolute', left: 0, bottom: 0, background: c.fond, borderLeft: `12px solid ${c.accent}`, padding: '10px 26px', borderRadius: '0 18px 0 0'}}>
      <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 34, color: c.texte}}>{nom}</div>
      <div style={{fontFamily: 'Anton', fontSize: 66, color: c.accent, lineHeight: 1.1}}>{eur(prix)}</div>
    </div>
  </div>;
  return <AbsoluteFill style={{background: c.fond}}>
    {bloc(plan.haut, tl.achats[5].court, tl.achats[5].prix, 400, -1080)}
    {bloc(plan.bas, tl.achats[4].court, tl.achats[4].prix, 912, 1080)}
    <div style={{position: 'absolute', left: 440, top: 856, width: 200, height: 100, borderRadius: 999, background: c.accent, color: c.fond, fontFamily: 'Anton', fontSize: 64,
      display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s})`}}>≈</div>
  </AbsoluteFill>;
};

// Duel : deux options réelles côte à côte, la question, puis l'option écartée se grise
const Duel = ({tl, plan, f}) => {
  const c = tl.marque.couleurs, s = spring({frame: f, fps: 30, config: {damping: 15}});
  const g = interpolate(plan.de + f, [plan.gris_a_f, plan.gris_a_f + 8], [0, 1], clamp);
  const a = tl.duel.choix || tl.achats[tl.duel.achat], b = tl.duel.autre;
  const bloc = (src, nom, prix, mention, haut, h, dx, gris) => <div style={{position: 'absolute', left: 0, right: 0, top: haut, height: h, overflow: 'hidden', background: '#000'}}>
    <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 50%', transform: `scale(${1.02 + f * 0.0012})`, filter: `grayscale(${gris}) brightness(${1 - 0.5 * gris})`}} />
    <div style={{position: 'absolute', left: 0, top: haut === 0 ? 700 : 560, background: c.fond, borderLeft: `14px solid ${gris > 0.5 ? '#777' : c.accent}`, padding: '12px 30px 14px', borderRadius: '0 20px 20px 0', opacity: 1 - 0.35 * gris}}>
      <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 40, color: c.texte}}>{nom}</div>
      <div style={{fontFamily: 'Anton', fontSize: 76, color: gris > 0.5 ? '#aaa' : c.accent, lineHeight: 1.12}}>{eur(prix)}</div>
      {mention && <div style={{fontFamily: 'Inter', fontWeight: 600, fontSize: 28, color: c.texte, opacity: 0.85}}>{mention}</div>}
    </div>
  </div>;
  return <AbsoluteFill style={{background: c.fond}}>
    {(() => { const o = plan.plein_a_f !== undefined ? interpolate(plan.de + f, [plan.plein_a_f, plan.plein_a_f + 10], [0, 1], {...clamp, easing: ease}) : 0;
      return <><div style={{position: 'absolute', inset: 0, opacity: 1 - o}}>{bloc(plan.haut, a.court, a.prix, a.mention, 0, 960, -1080, 0)}{bloc(plan.bas, b.court, b.prix, b.mention, 960, 960, 1080, g)}</div>
        {o > 0 && <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 960 + 960 * o, overflow: 'hidden'}}><Img src={staticFile(plan.haut)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.02 + f * 0.0012})`}} /></div>}</>; })()}
    <div style={{position: 'absolute', left: 0, right: 0, top: 900, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: c.accent, color: c.fond, fontFamily: 'Anton', fontSize: 84, padding: '10px 44px 14px', borderRadius: 999, transform: `scale(${s * (1 - (plan.gris_a_f !== undefined ? interpolate(plan.de + f, [plan.gris_a_f + 6, plan.gris_a_f + 14], [0, 1], clamp) : 0))}) rotate(-2deg)`, boxShadow: '0 10px 30px #0009'}}>{plan.question}</div>
    </div>
  </AbsoluteFill>;
};

// Versus : deux achats déjà dans le panier, côte à côte, sous une question au spectateur (aucun n'est grisé)
const Versus = ({tl, plan, f}) => {
  const c = tl.marque.couleurs, s = spring({frame: f, fps: 30, config: {damping: 15}}), q = spring({frame: f - 5, fps: 30, config: {damping: 12, stiffness: 170}});
  const bloc = (i, src, haut, dx) => { const a = tl.achats[i]; return <div style={{position: 'absolute', left: 0, right: 0, top: haut, height: 960, overflow: 'hidden', background: '#000'}}>
    <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: (plan.cadres || {})[i] || '50% 50%', transform: `scale(${1.02 + f * 0.0012})`}} />
    <div style={{position: 'absolute', left: 0, top: haut === 0 ? 560 : 420, background: c.fond, borderLeft: `14px solid ${c.accent}`, padding: '12px 30px 14px', borderRadius: '0 20px 20px 0'}}>
      <div style={{fontFamily: 'Inter', fontWeight: 700, fontSize: 40, color: c.texte}}>{a.court}</div>
      <div style={{fontFamily: 'Anton', fontSize: 76, color: c.accent, lineHeight: 1.12}}>{px(a)}</div>
    </div>
  </div>; };
  return <AbsoluteFill style={{background: c.fond}}>
    {bloc(plan.vs[0], plan.haut, 0, -1080)}{bloc(plan.vs[1], plan.bas, 960, 1080)}
    <div style={{position: 'absolute', left: 60, right: 60, top: 860, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: c.accent, color: c.fond, fontFamily: 'Anton', fontSize: 74, lineHeight: 1.08, textAlign: 'center', padding: '12px 44px 16px', borderRadius: 48, transform: `scale(${q}) rotate(-2deg)`, boxShadow: '0 10px 30px #0009'}}>{plan.question}</div>
    </div>
  </AbsoluteFill>;
};

// Ticket de caisse éclair : toutes les lignes, prix exacts, total
const Ticket = ({tl, f}) => {
  const c = tl.marque.couleurs, s = spring({frame: f, fps: 30, config: {damping: 14, stiffness: 200}});
  const total = tl.achats.reduce((t, a) => t + a.prix, 0);
  const ligne = {display: 'flex', justifyContent: 'space-between', gap: 24, fontFamily: 'Inter', fontWeight: 600, fontSize: 36, color: '#111', padding: '11px 0', fontVariantNumeric: 'tabular-nums'};
  return <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, #3a2f10 0%, ${c.fond} 70%)`}}>
    <div style={{position: 'absolute', left: 110, right: 110, top: tl.ticket_repere ? 400 : 520, background: '#f6f1e4', padding: '34px 44px 40px', borderRadius: 10, transform: `translateY(${(1 - s) * 260}px) rotate(-1.5deg)`, boxShadow: '0 30px 80px #000c'}}>
      <div style={{textAlign: 'center', fontFamily: 'Anton', fontSize: 58, color: '#111', letterSpacing: 2}}>{tl.ticket_titre || 'FACTURE'}</div>
      <div style={{textAlign: 'center', fontFamily: 'Inter', fontWeight: 600, fontSize: 24, color: '#555', letterSpacing: 4, marginBottom: 16}}>{(tl.marque.nom_chaine || '').toUpperCase()}</div>
      <div style={{borderTop: '3px dashed #999'}} />
      {tl.achats.map((a, i) => <div key={i} style={ligne}><span>{a.heure && <b style={{fontWeight: 800, marginRight: 14}}>{a.heure}</b>}{a.ticket || a.court}</span><span style={{whiteSpace: 'nowrap'}}>{px(a)}</span></div>)}
      <div style={{borderTop: '3px dashed #999', margin: '6px 0 10px'}} />
      <div style={{...ligne, fontFamily: 'Anton', fontSize: 62, fontWeight: 400}}><span>TOTAL</span><span style={{color: c.depense, whiteSpace: 'nowrap'}}>{tl.achats.some((a) => a.approx) ? '≈ ' : ''}{eur(total)}</span></div>
    </div>
    {tl.ticket_repere && <div style={{position: 'absolute', left: 0, right: 0, top: 1210, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${s})`}}>
      <div style={{fontFamily: 'Anton', fontSize: 96, color: c.fond, background: c.accent, padding: '6px 38px 12px', borderRadius: 22, transform: 'rotate(2deg)', boxShadow: '0 12px 36px #000a'}}>{tl.ticket_repere.texte}</div>
      <div style={{marginTop: 20, fontFamily: 'Inter', fontWeight: 600, fontSize: 26, color: '#fff', opacity: 0.85}}>{tl.ticket_repere.source}</div>
    </div>}
  </AbsoluteFill>;
};

const Revelation = ({tl, f, n}) => {
  const c = tl.marque.couleurs;
  const o = interpolate(f, [0, 14], [0, 100], {...clamp, easing: ease});
  return <AbsoluteFill style={{background: c.fond, alignItems: 'center', justifyContent: 'center'}}>
    <div style={{position: 'absolute', top: 760, left: 0, right: 0, height: 220, background: c.accent, clipPath: `inset(0 ${100 - o}% 0 0)`, display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'Anton', fontSize: 130, color: c.fond}}>DERNIER ACHAT</div>
    <div style={{position: 'absolute', top: 1010, fontFamily: 'Anton', fontSize: 200, color: c.texte, opacity: interpolate(f, [14, 22], [0, 1], clamp)}}>?</div>
  </AbsoluteFill>;
};

const Fin = ({tl, f, plan}) => {
  const c = tl.marque.couleurs;
  const s = spring({frame: f - 8, fps: 30, config: {damping: 11}});
  return <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, #3a2f10 0%, ${c.fond} 62%)`, alignItems: 'center', textShadow: plan.media ? '0 6px 28px #000, 0 0 50px #000' : 'none'}}>
    {plan.media && <><Media plan={plan} f={f} n={plan.a - plan.de} /><AbsoluteFill style={{background: '#000a'}} /></>}
    <div style={{position: 'absolute', top: 560, fontFamily: 'Inter', fontWeight: 800, fontSize: 80, color: c.texte}}>{tl.fin_texte[0]}</div>
    <div style={{position: 'absolute', top: 660, fontFamily: 'Anton', fontSize: tl.fin_texte[1].length > 13 ? 128 : tl.fin_texte[1].length > 9 ? 168 : 200, color: c.accent, transform: `scale(${s})`, whiteSpace: 'nowrap'}}>{tl.fin_texte[1]}</div>
    <div style={{position: 'absolute', top: 950, left: 70, right: 70, textAlign: 'center', lineHeight: 1.15, fontFamily: 'Inter', fontWeight: 800, fontSize: 84, color: c.texte, opacity: interpolate(f, tl.fin_question_f ? [tl.fin_question_f - plan.de, tl.fin_question_f - plan.de + 8] : [50, 60], [0, 1], clamp)}}>{tl.fin_texte[2]}</div>
    {(tl.marque.affichage || {numero_panier: true}).numero_panier && <div style={{position: 'absolute', top: 1110, fontFamily: 'Inter', fontWeight: 700, fontSize: 40, color: c.accent, letterSpacing: 4}}>PANIER N°{tl.numero}</div>}
  </AbsoluteFill>;
};

export const Panier = ({tl}) => {
  const frame = useCurrentFrame();
  if (!tl) return <AbsoluteFill style={{background: '#000'}} />;
  const c = tl.marque.couleurs;
  const abo = tl.plans.find((p) => p.abonnement);
  const planCourant = tl.plans.find((p) => frame >= p.de && frame < p.a) || tl.plans[tl.plans.length - 1];
  const habillage = !['accroche', 'fin', 'montant', 'duel', 'ticket', 'versus'].includes(planCourant.scene) || (planCourant.scene === 'duel' && planCourant.plein_a_f !== undefined && (frame >= planCourant.gris_a_f || tl.etapes.some((e) => e.achat === planCourant.achat && e.f <= planCourant.de)));
  const etapeCmp = planCourant.bien !== undefined ? planCourant.bien + 1 : 3;
  const stCache = planCourant.scene === 'trio' && frame < (planCourant.gris_a_f ?? planCourant.a);
  return <AbsoluteFill style={{backgroundColor: c.fond}}>
    <Polices />
    {tl.plans.map((plan, i) => {
      const n = plan.a - plan.de;
      return <Sequence key={i} from={plan.de} durationInFrames={n} layout="none">
        <Plan tl={tl} plan={plan} n={n} />
      </Sequence>;
    })}
    {habillage && <Compteur tl={tl} frame={frame} etape={tl.comparatif ? etapeCmp : planCourant.achat !== undefined ? planCourant.achat + 1 : tl.etapes.filter((e) => frame >= e.f).length} />}
    {abo && <Abonnement tl={tl} frame={frame} de={abo.abonnement[0]} a={abo.abonnement[1]} />}
    {planCourant.scene !== 'fin' && planCourant.scene !== 'ticket' && !stCache && planCourant.scene !== 'duel' && planCourant.scene !== 'versus' && <SousTitres tl={tl} frame={frame} />}
    <Audio src={staticFile(tl.voix)} />
  </AbsoluteFill>;
};

const Plan = ({tl, plan, n}) => {
  const f = useCurrentFrame();
  const aff = tl.marque.affichage || {sources: true, mention_illustration: true, numero_panier: true};
  if (plan.scene === 'accroche') return <Accroche tl={tl} f={f} />;
  if (plan.scene === 'fin') return <Fin tl={tl} f={f} plan={plan} />;
  if (plan.scene === 'montant') return <Montant tl={tl} plan={plan} f={f} n={n} />;
  if (plan.scene === 'duel') return <Duel tl={tl} plan={plan} f={f} />;
  if (plan.scene === 'versus') return <Versus tl={tl} plan={plan} f={f} />;
  if (plan.scene === 'trio') return <Trio tl={tl} plan={plan} f={f} />;
  if (plan.scene === 'ticket') return <Ticket tl={tl} f={f} />;
  if (plan.scene === 'carton') return <Carton tl={tl} plan={plan} f={f} />;
  if (plan.scene === 'prix') return <CartePrix tl={tl} plan={plan} f={f} />;
  if (plan.scene === 'split') return <><Split tl={tl} plan={plan} f={f} />{aff.sources && <Petit style={{right: 48, top: 1462}}>Source : {plan.credit}</Petit>}</>;
  if (plan.scene === 'revelation') return <Revelation tl={tl} f={f} n={n} />;
  const c = tl.marque.couleurs;
  return <AbsoluteFill>
    <Media plan={plan} f={f} n={n} />
    <Voile />
    {plan.type === 'produit' && plan.bien !== undefined && <EtiquetteBien tl={tl} plan={plan} f={f} />}
    {plan.type === 'produit' && plan.bien === undefined && (plan.achat !== undefined || plan.etiquette_libre) && <Etiquette tl={tl} plan={plan} f={f} />}
    {aff.mention_illustration && (plan.type === 'ambiance' || plan.illustration) && <div style={{position: 'absolute', left: 48, top: 1462, fontFamily: 'Inter', fontWeight: 700, fontSize: 26, color: c.fond, background: '#ffffffcc', padding: '4px 14px', borderRadius: 8}}>Image d'illustration</div>}
    {plan.texte && <div style={{position: 'absolute', left: 0, right: 0, top: plan.texte.length < 3 ? 560 : 640, textAlign: 'center', fontFamily: 'Anton', fontSize: plan.texte.length < 3 ? 420 : 120, lineHeight: 1, color: c.texte, textShadow: '0 6px 24px #000'}}>{plan.texte}</div>}
    {plan.badge && <Badge tl={tl} texte={plan.badge} f={plan.badge_a_f ? plan.de + f - plan.badge_a_f : f - 6} haut={plan.badge_haut || (plan.prix_a_f ? 584 : 484)} />}
    {aff.sources && plan.credit && <Petit style={{right: 48, top: 1466}}>Source : {plan.credit}</Petit>}
    {plan.repere && plan.de + f >= plan.repere_a_f && (() => { const r = spring({frame: plan.de + f - plan.repere_a_f, fps: 30, config: {damping: 11, stiffness: 170}}); return <div style={{position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${r})`}}>
      <div style={{fontFamily: 'Anton', fontSize: 104, color: c.fond, background: c.texte, padding: '8px 40px 14px', borderRadius: 22, transform: 'rotate(-2deg)', boxShadow: '0 12px 36px #000a'}}>{plan.repere.texte}</div>
      <div style={{marginTop: 22, fontFamily: 'Inter', fontWeight: 600, fontSize: 26, color: '#fff', background: '#000a', padding: '4px 16px', borderRadius: 8}}>{plan.repere.source}</div>
    </div>; })()}
    {plan.apercu && plan.de + f >= plan.apercu.de && plan.de + f < plan.apercu.a && (() => { const k = plan.de + f - plan.apercu.de, r = spring({frame: k, fps: 30, config: {damping: 12, stiffness: 190}}) * interpolate(plan.de + f, [plan.apercu.a - 5, plan.apercu.a], [1, 0], clamp); return <div style={{position: 'absolute', right: 48, top: 470, width: 400, transform: `scale(${r}) rotate(3deg)`, transformOrigin: 'right top'}}>
      <div style={{width: 400, height: 520, borderRadius: 26, overflow: 'hidden', border: `6px solid ${c.accent}`, boxShadow: '0 16px 44px #000b', background: '#000'}}>
        <Img src={staticFile(plan.apercu.media)} style={{width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(16px) brightness(0.9)', transform: 'scale(1.15)'}} />
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Anton', fontSize: 220, color: '#fff', textShadow: '0 6px 24px #000'}}>?</div>
      </div>
      <div style={{marginTop: 12, textAlign: 'center', fontFamily: 'Inter', fontWeight: 800, fontSize: 34, color: c.fond, background: c.accent, padding: '8px 10px', borderRadius: 14}}>{plan.apercu.texte}</div>
    </div>; })()}
  </AbsoluteFill>;
};
