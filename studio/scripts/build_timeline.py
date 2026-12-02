#!/usr/bin/env python3
"""panier.json + plan_montage.json + transcription -> sortie/timeline.json (lu par la composition Remotion « Panier »).
usage: build_timeline.py <dossier_episode>"""
import json, sys, os, re
ep = sys.argv[1].rstrip("/"); FPS = 30
P = json.load(open(f"{ep}/panier.json")); M = json.load(open(f"{ep}/plan_montage.json"))
T = json.load(open(f"{ep}/sortie/transcription_brute.json"))["mots"]
brand = json.load(open(os.path.join(os.path.dirname(ep.rstrip("/")), "..", "brand.json")))
achats = [dict(nom=a["nom"], prix=a["prix"]) for a in P["achats"]] + [dict(nom=P["objet_mystere"]["nom"], prix=P["objet_mystere"]["prix"])]
NOMS = ["Appartement, Tour Odéon", "Chalet Courchevel 1850", "Yacht Princess 30M", "Cirrus Vision Jet G2+", "Ferrari 12Cilindri", "Richard Mille RM 65-01", "Grille EuroMillions"]
for a, n in zip(achats, NOMS): a["court"] = n
def fr(x): return int(round(x * FPS))
plans, fin = M["plans"], M["fin"]
# instants de prix par achat -> étapes du compteur
etapes, reste = [], P["budget"]
for i, pl in enumerate(plans):
    t = pl.get("prix_a", pl["t"] if pl.get("prix") else None)
    if t is not None and not any(e["achat"] == pl["achat"] for e in etapes):
        avant = reste; reste = round(reste - achats[pl["achat"]]["prix"], 2)
        etapes.append(dict(achat=pl["achat"], f=fr(t), avant=avant, apres=reste, prix=achats[pl["achat"]]["prix"]))
total = round(sum(a["prix"] for a in achats), 2)
assert abs(reste - (P["budget"] - total)) < 0.001 and reste > 0, "reste incohérent"
out_plans = []
for i, pl in enumerate(plans):
    d = dict(pl); d["de"] = fr(pl["t"]); d["a"] = fr(plans[i + 1]["t"] if i + 1 < len(plans) else fin)
    for k in ("prix_a", "badge_a"):
        if k in d: d[k + "_f"] = fr(d[k])
    if "abonnement" in d: d["abonnement"] = [fr(x) for x in d["abonnement"]]
    m = d.get("media")
    if m and not m.startswith("clips/"): d["media"] = f"ep/{os.path.basename(ep)}/sortie/medias/{m}"
    for k in ("haut", "bas"):
        if k in d: d[k] = f"ep/{os.path.basename(ep)}/sortie/medias/{d[k]}"
    out_plans.append(d)
# sous-titres : recolle apostrophes et traits d'union, corrige les noms propres, groupes de 3 à 5 mots
import difflib, unicodedata
def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))
mots = []
for w in T:
    m = w["mot"]
    if mots and (m[:1] in "'-,?"): mots[-1]["mot"] += m; mots[-1]["fin"] = w["fin"]
    else: mots.append(dict(w))
# texte réellement prononcé (ponctué, noms propres justes) : chaque mot reçoit l'horodatage du mot reconnu
ref = open(f"{ep}/texte_prononce.txt", encoding="utf-8").read().replace(" ?", "§?").split()
ref = [r.replace("§", "\u00a0") for r in ref]
sm = difflib.SequenceMatcher(None, [norm(m["mot"]) for m in mots], [norm(r) for r in ref], autojunk=False)
fus = []
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1): fus.append(dict(mot=ref[j1 + k], debut=mots[i1 + k]["debut"], fin=mots[i1 + k]["fin"]))
    elif j2 > j1:
        t0 = mots[i1]["debut"] if i2 > i1 else fus[-1]["fin"]; t1 = mots[i2 - 1]["fin"] if i2 > i1 else t0 + 0.2; n = j2 - j1
        for k in range(n): fus.append(dict(mot=ref[j1 + k], debut=t0 + (t1 - t0) * k / n, fin=t0 + (t1 - t0) * (k + 1) / n))
groupes, g = [], []
for j, w in enumerate(fus):
    g.append(w); f = w["mot"][-1:]
    if f in ".?!" or (f == "," and len(g) >= 3) or len(g) >= 5 or j + 1 == len(fus):
        groupes.append(g); g = []
# évite un mot orphelin : rattache un groupe d'un seul mot non terminal au suivant s'il reste court
st = [dict(de=fr(g[0]["debut"]), a=fr(g[-1]["fin"]) + 4, mots=[dict(m=w["mot"], de=fr(w["debut"])) for w in g]) for g in groupes]
for a, b in zip(st, st[1:]): a["a"] = min(max(a["a"], b["de"] - 1), b["de"])
def parle(v):
    return f"{int(v // 1_000_000)} millions"
tl = dict(fps=FPS, largeur=1080, hauteur=1920, duree=fr(fin), marque=brand, numero=P["numero"], budget=P["budget"], achats=achats, nb=len(achats),
          etapes=etapes, reste=reste, reste_parle=parle(reste), accroche=dict(date="10 novembre 2026", jeu="EuroMillions", montant=P["budget"]),
          fin_texte=["Il reste", parle(reste) + ".", "Je les file à qui ?"], voix=f"ep/{os.path.basename(ep)}/sortie/voix.wav", plans=out_plans, sous_titres=st)
json.dump(tl, open(f"{ep}/sortie/timeline.json", "w"), ensure_ascii=False, indent=1)
print("plans", len(out_plans), "| durée", fin, "s | reste", reste, "| étapes", [(e["achat"], e["f"] / FPS, e["apres"]) for e in etapes])
print(" / ".join(" ".join(w["m"] for w in g["mots"]) for g in st))
