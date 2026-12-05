#!/usr/bin/env python3
"""Resserre les pauses de sortie/voix.wav (déjà coupée et normalisée) et décale d'autant sortie/transcription_brute.json.
usage: resserre_voix.py <dossier_episode> [pause_gardee=0.18] [pause_ouverture=0.12]
Les pauses des 5 premières secondes sont ramenées à pause_ouverture : le premier achat doit arriver avant la 4e seconde."""
import json, re, subprocess, sys, shutil, os
ep = sys.argv[1].rstrip("/"); G = float(sys.argv[2]) if len(sys.argv) > 2 else 0.18; G0 = float(sys.argv[3]) if len(sys.argv) > 3 else 0.12
v = f"{ep}/sortie/voix.wav"; tr = f"{ep}/sortie/transcription_brute.json"
if os.path.exists(f"{ep}/sortie/resserrage.json"): sys.exit("déjà resserrée")
log = subprocess.run(["ffmpeg", "-i", v, "-af", "silencedetect=noise=-38dB:d=0.22", "-f", "null", "-"], capture_output=True, text=True).stderr
S = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]; E = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", v], capture_output=True, text=True).stdout)
coupes = []
for s, e in zip(S, E):
    g = G0 if s < 5 else G
    if e - s > g + 0.03 and e < dur - 0.05: coupes.append((round(s + g / 2, 3), round(e - g / 2, 3)))
keep, pos = [], 0.0
for a, b in coupes: keep.append((pos, a)); pos = b
keep.append((pos, dur))
filt = "".join(f"[0]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st={b-a-0.008:.3f}:d=0.008[s{i}];" for i, (a, b) in enumerate(keep))
filt += "".join(f"[s{i}]" for i in range(len(keep))) + f"concat=n={len(keep)}:v=0:a=1[o]"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", v, "-filter_complex", filt, "-map", "[o]", "-ar", "48000", v + ".tmp.wav"], check=True)
shutil.move(v + ".tmp.wav", v)
def dec(t): return round(t - sum(min(max(t - a, 0), b - a) for a, b in coupes), 3)
T = json.load(open(tr))
for k in ("mots", "mots_reconnus"):
    for w in T.get(k, []): w["debut"], w["fin"] = dec(w["debut"]), dec(w["fin"])
json.dump(T, open(tr, "w"), ensure_ascii=False, indent=1)
json.dump({"coupes": coupes, "gagne": round(sum(b - a for a, b in coupes), 3)}, open(f"{ep}/sortie/resserrage.json", "w"), indent=1)
print(len(coupes), "pauses resserrées,", round(sum(b - a for a, b in coupes), 2), "s gagnées ->", dec(dur), "s")
