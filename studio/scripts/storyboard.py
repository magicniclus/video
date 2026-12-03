#!/usr/bin/env python3
"""Planche de validation : une vignette par plan (image réelle de la composition), mouvement, étiquette, compteur, bruitage, horodatage.
usage: storyboard.py <dossier_episode>"""
import json, sys, os, subprocess, html
from concurrent.futures import ThreadPoolExecutor
ep = os.path.abspath(sys.argv[1]); studio = os.path.dirname(os.path.dirname(ep)); rem = os.path.join(studio, "remotion")
tl = json.load(open(f"{ep}/sortie/timeline.json")); fps = tl["fps"]
json.dump({"tl": tl}, open(f"{rem}/props.json", "w"), ensure_ascii=False)
vig = f"{ep}/sortie/vignettes"; os.makedirs(vig, exist_ok=True)
def image(i_pl):
    i, pl = i_pl
    f = pl["de"] + int((pl["a"] - pl["de"]) * 0.6)
    if "prix_a_f" in pl: f = min(pl["a"] - 2, pl["prix_a_f"] + 22)
    if "badge_a_f" in pl: f = min(pl["a"] - 2, pl["badge_a_f"] + 12)
    if "abonnement" in pl: f = pl["abonnement"][0] + 20
    if pl.get("scene") in ("prix", "accroche", "fin", "montant", "carton"): f = pl["a"] - 4
    out = f"{vig}/plan-{i + 1:02d}.png"
    cmd = ["npx", "remotion", "still", "src/index.jsx", "Panier", out, "--props=props.json", f"--frame={f}", "--scale=0.3334", "--log=error"]
    for essai in range(3):  # un navigateur qui ne répond pas est relancé au lieu de bloquer la planche
        try:
            subprocess.run(cmd, cwd=rem, check=True, capture_output=True, timeout=120); break
        except (subprocess.TimeoutExpired, subprocess.CalledProcessError):
            if essai == 2: raise
    return out, f
with ThreadPoolExecutor(3) as ex: res = list(ex.map(image, enumerate(tl["plans"])))
def val(frame):
    v = tl.get("compteur", {}).get("depart", tl["budget"])
    for e in tl["etapes"]:
        if frame >= e["f"]: v = e["apres"]
    s = f"{v:,.2f}".replace(",", " ").replace(".", ",")
    return (s[:-3] if s.endswith(",00") else s) + " €"
def mv(pl):
    if "mv" not in pl: return "animation graphique"
    x0, y0, z0, x1, y1, z1 = pl["mv"]
    if pl["media"].endswith(".mp4"): return "extrait vidéo" + (", zoom lent" if z1 != z0 else "")
    if abs(z1 - z0) > 0.04 and (abs(x1 - x0) > 0.05 or abs(y1 - y0) > 0.05): return "zoom ciblé"
    if z1 > z0 + 0.04: return "zoom avant"
    if z1 < z0 - 0.04: return "dézoom"
    if abs(x1 - x0) > abs(y1 - y0): return "travelling " + ("→" if x1 > x0 else "←")
    return "travelling vertical"
cartes = ""
for i, (pl, (png, f)) in enumerate(zip(tl["plans"], res)):
    typ = {"produit": "PRODUIT", "ambiance": "ILLUSTRATION"}.get(pl.get("type"), "GRAPHIQUE")
    et = tl["achats"][pl["achat"]]["court"] if "achat" in pl else "—"
    extra = "".join(f"<div class=x>{html.escape(t)}</div>" for t in ([f"Incrustation : {pl['badge']}"] if pl.get("badge") else []) + ([f"ABONNE-TOI : {pl['abonnement'][0] / fps:.1f} s → {pl['abonnement'][1] / fps:.1f} s"] if pl.get("abonnement") else []))
    cartes += f"""<div class=c><img src="file://{png}"><div class=n>{i + 1} · {pl['de'] / fps:.1f} s → {pl['a'] / fps:.1f} s <span class="t {typ}">{typ}</span></div>
<div class=h>{html.escape(pl.get('titre', ''))}</div><div>Mouvement : {mv(pl)}</div><div>Étiquette : {html.escape(et)}</div><div>Compteur : {val(pl['a'] - 1)}</div><div>Son : {html.escape(pl.get('bruitage', '—'))}</div>{extra}</div>"""
page = f"""<meta charset=utf-8><style>body{{margin:0;padding:24px;background:#111;color:#eee;font:15px/1.35 Inter,Arial,sans-serif;width:2440px}}
h1{{font-size:30px;margin:0 0 6px}}p{{margin:0 0 18px;color:#bbb;font-size:18px}}.g{{display:grid;grid-template-columns:repeat(8,1fr);gap:16px}}
.c{{background:#1c1c1e;border-radius:10px;padding:8px;font-size:14px}}.c img{{width:100%;border-radius:6px;display:block}}.n{{font-weight:700;margin:6px 0 2px;font-size:15px}}
.h{{color:#D4AF37;font-weight:700;margin-bottom:4px}}.t{{font-size:11px;padding:1px 6px;border-radius:4px;background:#444;float:right}}.PRODUIT{{background:#1f6f3f}}.ILLUSTRATION{{background:#7a5a12}}
.x{{color:#ff8a8a;font-weight:700}}</style>
<h1>Storyboard · Panier n°{tl['numero']} · {tl['duree'] / fps:.1f} s · {len(tl['plans'])} plans · compteur final {val(tl['duree'])}</h1>
<p>{'MINUTAGE PROVISOIRE : voix non reçue, durées estimées d’après le texte. Les plans sont accrochés aux mots et se recaleront seuls sur la vraie voix.' if tl.get('provisoire') else 'Calé sur la voix réellement prononcée dans le fichier fourni.'} Vert = image du bien, ocre = image d'illustration, gris = animation de la chaîne.</p><div class=g>{cartes}</div>"""
open(f"{ep}/sortie/storyboard.html", "w").write(page)
js = f"""const {{chromium}}=require(process.env.PLAYWRIGHT_MODULE||'playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:2488,height:1000}}}});
await p.goto('file://{ep}/sortie/storyboard.html');await p.waitForTimeout(800);await p.screenshot({{path:'{ep}/sortie/storyboard.png',fullPage:true}});await b.close();}})();"""
subprocess.run(["node", "-e", js], check=True, env={**os.environ, "PLAYWRIGHT_MODULE": subprocess.run(["npm", "root", "-g"], capture_output=True, text=True).stdout.strip() + "/playwright"})
print(f"{ep}/sortie/storyboard.png")
