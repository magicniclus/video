#!/usr/bin/env python3
"""panier.json + plan_montage.json + transcription -> sortie/timeline.json (lu par la composition Remotion « Panier »).
usage: build_timeline.py <dossier_episode>"""
import json, sys, os, re
ep = sys.argv[1].rstrip("/"); FPS = 30
P = json.load(open(f"{ep}/panier.json")); M = json.load(open(f"{ep}/plan_montage.json"))
TR = json.load(open(f"{ep}/sortie/transcription_brute.json")); T = TR["mots"]
if not os.path.exists(f"{ep}/sortie/transcription_brute.json"): sys.exit("pas de transcription")
brand = json.load(open(os.path.join(os.path.dirname(ep.rstrip("/")), "..", "brand.json")))
achats = [dict(nom=a["nom"], prix=a["prix"], **{k: a[k] for k in ("court", "detail", "approx", "heure", "ticket") if k in a}) for a in P["achats"]]
CMP = P.get("comparatif")
if CMP:  # format comparatif : prix en dollars convertis par script au cours BCE, un seul achat (le bien choisi)
    TX = json.load(open(os.path.join(os.path.dirname(ep), "..", "reperes.json")))[CMP["taux_cle"]]["valeur"]
    PEG = CMP.get("aed_par_usd")  # prix en dirhams : AED -> USD au peg officiel (Banque centrale des Émirats), puis USD -> EUR au cours BCE
    for b in CMP["biens"]:
        if PEG and "prix_aed" in b: b["prix_usd"] = round(b["prix_aed"] / PEG, 2)
        b["prix_eur"] = round(b["prix_usd"] / TX, 2); b["m2"] = b["sqft"] * 0.09290304
        b["image"] = f"ep/{os.path.basename(ep)}/sortie/medias/{b['image']}"
    ch = CMP["biens"][CMP["choix"]]
    achats = [dict(nom=ch["nom"], court=ch["court"], prix=ch["prix_eur"])]
    assert abs(P["budget"] * TX - CMP["budget_usd"]) < 0.005 and all(b["prix_usd"] <= CMP["budget_usd"] for b in CMP["biens"]), "budget en dollars incohérent"
if P.get("objet_mystere", {}).get("nom"): achats.append(dict(nom=P["objet_mystere"]["nom"], prix=P["objet_mystere"]["prix"]))
NOMS = ["Appartement, Tour Odéon", "Chalet Courchevel 1850", "Yacht Princess 30M", "Cirrus Vision Jet G2+", "Ferrari 12Cilindri", "Richard Mille RM 65-01", "Grille EuroMillions"]
for a, n in zip(achats, NOMS): a.setdefault("court", n)
def fr(x): return int(round(x * FPS))
import difflib, unicodedata
# sous-titres : recolle apostrophes et traits d'union, corrige les noms propres, groupes de 3 à 5 mots
def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))
mots = []
for w in T:
    m = w["mot"]
    if mots and (m[:1] in "'-,?"): mots[-1]["mot"] += m; mots[-1]["fin"] = w["fin"]
    else: mots.append(dict(w))
# texte réellement prononcé (ponctué, noms propres justes) : chaque mot reçoit l'horodatage du mot reconnu
ref = open(f"{ep}/texte_prononce.txt", encoding="utf-8").read().replace(" ?", "§?").replace(" :", "§:").split()
ref = [r.replace("§", "\u00a0") for r in ref]
sm = difflib.SequenceMatcher(None, [norm(m["mot"]) for m in mots], [norm(r) for r in ref], autojunk=False)
fus = []
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1): fus.append(dict(mot=ref[j1 + k], debut=mots[i1 + k]["debut"], fin=mots[i1 + k]["fin"]))
    elif j2 > j1:
        t0 = mots[i1]["debut"] if i2 > i1 else fus[-1]["fin"]; t1 = mots[i2 - 1]["fin"] if i2 > i1 else t0 + 0.2; n = j2 - j1
        for k in range(n): fus.append(dict(mot=ref[j1 + k], debut=t0 + (t1 - t0) * k / n, fin=t0 + (t1 - t0) * (k + 1) / n))
# instants désignés par un mot du texte : "sur" (+ "occ", "fin", "dec") -> secondes sur la voix
def instant(v):
    if not isinstance(v, dict): return v
    cible = [norm(x) for x in v["sur"].split()]
    n = [norm(w["mot"]) for w in fus]; vus = 0
    for a in range(len(n) - len(cible) + 1):
        if all(n[a + b] == cible[b] or (b == 0 and n[a + b].endswith(cible[b]) and len(cible[b]) > 3) for b in range(len(cible))):
            vus += 1
            if vus == v.get("occ", 1):
                w = fus[a + len(cible) - 1] if v.get("fin") else fus[a]
                return round((w["fin"] if v.get("fin") else w["debut"]) + v.get("dec", 0), 3)
    sys.exit(f"déclencheur introuvable dans la voix : {v}")
M["fin"] = instant(M["fin"])
for pl in M["plans"]:
    for cle in [k for k in pl if k == "t" or k.endswith("_a")]:
        pl[cle] = instant(pl[cle])
    if "apercu" in pl: pl["apercu"]["de"], pl["apercu"]["a"] = instant(pl["apercu"]["de"]), instant(pl["apercu"]["a"])
    if "abonnement" in pl: pl["abonnement"] = [instant(x) for x in pl["abonnement"]]
    if "t" not in pl: sys.exit(f"plan sans instant : {pl}")
plans, fin = M["plans"], M["fin"]
# instants de prix par achat -> étapes du compteur
CP = P.get("compteur", dict(sens="descend", libelle="RESTE", depart=P["budget"]))
monte = CP["sens"] == "monte"
etapes, reste = [], CP["depart"]
for i, pl in enumerate(plans):
    t = pl.get("prix_a", pl["t"] if pl.get("prix") else None)
    if t is not None and not any(e["achat"] == pl["achat"] for e in etapes):
        avant = reste; reste = round(reste + (1 if monte else -1) * achats[pl["achat"]]["prix"], 2)
        etapes.append(dict(achat=pl["achat"], f=fr(t), avant=avant, apres=reste, prix=achats[pl["achat"]]["prix"]))
total = round(sum(a["prix"] for a in achats), 2)
assert abs(reste - (CP["depart"] + total if monte else P["budget"] - total)) < 0.001 and reste > 0 and total <= P["budget"], "compteur incohérent"
assert len(etapes) == len(achats), "un achat n'a pas d'instant de prix"
out_plans = []
for i, pl in enumerate(plans):
    d = dict(pl); d["de"] = fr(pl["t"]); d["a"] = fr(plans[i + 1]["t"] if i + 1 < len(plans) else fin)
    for k in [k for k in d if k.endswith("_a")]: d[k + "_f"] = fr(d[k])
    if "apercu" in d: d["apercu"] = dict(d["apercu"], de=fr(d["apercu"]["de"]), a=fr(d["apercu"]["a"]), media=f"ep/{os.path.basename(ep)}/sortie/medias/{d['apercu']['media']}")
    if "plein_a" in d: d["plein_a_f"] = fr(d["plein_a"])
    if "repere" in d:  # repère d'échelle : valeur officielle de reperes.json, calcul arrondi vers le bas
        R = json.load(open(os.path.join(os.path.dirname(ep), "..", "reperes.json")))[d["repere"]["cle"]]
        if d["repere"].get("au_m2"):  # prix au m² du bien choisi rapporté au repère, une décimale
            n = f"{achats[d['achat']]['prix'] / CMP['biens'][CMP['choix']]['m2'] / R['valeur']:.1f}".replace(".", ",")
        else: n = int(achats[d["achat"]]["prix"] // R["valeur"])
        d["repere"] = dict(texte=d["repere"]["modele"].format(n=n), source=d["repere"]["source"])
    if "abonnement" in d: d["abonnement"] = [fr(x) for x in d["abonnement"]]
    m = d.get("media")
    if m and not m.startswith("clips/"): d["media"] = f"ep/{os.path.basename(ep)}/sortie/medias/{m}"
    for k in ("haut", "bas"):
        if k in d: d[k] = f"ep/{os.path.basename(ep)}/sortie/medias/{d[k]}"
    out_plans.append(d)
groupes, g = [], []
for j, w in enumerate(fus):
    g.append(w); f = w["mot"][-1:]
    if f in ".?!" or (f == "," and len(g) >= 3) or len(g) >= 5 or j + 1 == len(fus):
        groupes.append(g); g = []
# évite un mot orphelin : rattache un groupe d'un seul mot non terminal au suivant s'il reste court
st = [dict(de=fr(g[0]["debut"]), a=fr(g[-1]["fin"]) + 4, mots=[dict(m=w["mot"], de=fr(w["debut"])) for w in g]) for g in groupes]
for a, b in zip(st, st[1:]): a["a"] = min(max(a["a"], b["de"] - 1), b["de"])
def parle(v):
    if v < 1_000_000:
        e = int(v); c = round((v - e) * 100)
        return f"{e:,}".replace(",", "\u00a0") + (f",{c:02d}" if c else "") + "\u00a0€"
    return f"{int(v // 1_000_000)}\u00a0millions"
aff = {**brand.get("affichage", {}), **P.get("affichage", {})}
if aff: brand["affichage"] = aff
accroche = P["accroche_ecran"] if "accroche_ecran" in P else dict(date="10 novembre 2026", jeu="EuroMillions", montant=P["budget"])
reste_budget = round(P["budget"] - total, 2)  # ce qui reste du budget, quel que soit le sens du compteur
def eur_txt(v): e = int(v); c = round((v - e) * 100); return f"{e:,}".replace(",", "\u00a0") + (f",{c:02d}" if c else "") + "\u00a0€"
if P.get("fin_exacte"): P["fin_ecran"] = ["Il reste", ("≈\u00a0" if any(a.get("approx") for a in achats) else "") + eur_txt(reste_budget), P.get("fin_question_texte", "Je les file à qui ?")]
fin_texte = P.get("fin_ecran") or ["Il reste", parle(reste_budget) + ("" if reste_budget < 1_000_000 else "."), P.get("fin_question_texte", "Je les file à qui ?")]
entree = next((d["a"] for d in out_plans if d.get("scene") in ("accroche", "montant")), 170) if "compteur" in P else next((d["de"] for d in out_plans if d.get("achat") is not None or d.get("scene") == "duel"), 170)  # sans compteur explicite : il entre avec le premier achat, pas au milieu d'un plan
tr = None
if "repere_total" in P:  # repère d'échelle sur le total : valeur officielle de reperes.json, arrondi vers le bas
    R = json.load(open(os.path.join(os.path.dirname(ep), "..", "reperes.json")))[P["repere_total"]["cle"]]
    tr = dict(texte=P["repere_total"]["modele"].format(n=int(total // R["valeur"])), source=P["repere_total"]["source"])
# garde-fous d'affichage : rien ne doit apparaître trop brièvement ni être coupé par un changement de plan
_err = []
for d in out_plans:
    dur = (d["a"] - d["de"]) / FPS
    if d.get("type") != "rappel" and dur < 0.6: _err.append(f"plan trop court ({dur:.2f} s) : {d.get('titre', '')}")
    if "apercu" in d:
        ap = d["apercu"]
        if ap["a"] > d["a"] or ap["de"] < d["de"]: _err.append(f"aperçu coupé par un changement de plan : {d.get('titre', '')}")
        if (ap["a"] - ap["de"]) / FPS < 1.5: _err.append(f"aperçu trop bref ({(ap['a'] - ap['de']) / FPS:.2f} s, 1,5 s minimum) : {d.get('titre', '')}")
    if d.get("scene") in ("trio", "duel", "versus"):
        lu = ((d.get("gris_a_f") or d["a"]) - d["de"]) / FPS
        if lu < 1.5: _err.append(f"choix lisible {lu:.2f} s seulement avant que les options se grisent (1,5 s minimum) : {d.get('titre', '')}")
if _err: sys.exit("Affichage refusé :\n- " + "\n- ".join(_err))
tl = dict(fps=FPS, ticket_titre=P.get("ticket_titre"), comparatif=CMP, duel=P.get("duel"), ticket_repere=tr, largeur=1080, hauteur=1920, duree=fr(fin), marque=brand, numero=P["numero"], budget=P["budget"], achats=achats, nb=len(achats),
          etapes=etapes, reste=reste_budget, reste_parle=parle(reste_budget), accroche=accroche, fin_texte=fin_texte, compteur=dict(CP, entree=entree), provisoire=bool(TR.get("provisoire")),
          **({"fin_question_f": fr(instant(P["fin_question"]))} if "fin_question" in P else {}), voix=f"ep/{os.path.basename(ep)}/sortie/voix.wav", plans=out_plans, sous_titres=st)
json.dump(tl, open(f"{ep}/sortie/timeline.json", "w"), ensure_ascii=False, indent=1)
print("plans", len(out_plans), "| durée", fin, "s | reste", reste, "| étapes", [(e["achat"], e["f"] / FPS, e["apres"]) for e in etapes])
print(" / ".join(" ".join(w["m"] for w in g["mots"]) for g in st))
