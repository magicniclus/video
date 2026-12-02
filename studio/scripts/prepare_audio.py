#!/usr/bin/env python3
"""Voix -> WAV mono, silences > 0,4 s coupés (0,15 s de marge de chaque côté), normalisation ~ -14 LUFS.
usage: prepare_audio.py <voix> <dossier_sortie>"""
import json, re, subprocess, sys, os
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
brut = os.path.join(out, "voix_brut.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-ar", "48000", brut], check=True)
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", brut], capture_output=True, text=True).stdout)
log = subprocess.run(["ffmpeg", "-i", brut, "-af", "silencedetect=noise=-38dB:d=0.4", "-f", "null", "-"], capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
if len(ends) < len(starts): ends.append(dur)
M = 0.15
keep, pos = [], 0.0
for s, e in zip(starts, ends):
    a, b = s + M, e - M          # partie de silence retirée
    if b - a <= 0.01: continue
    if s <= 0.01: a = 0.0        # silence de tête : on garde seulement la marge avant le premier mot
    if a > pos: keep.append((pos, a))
    pos = b
if pos < dur: keep.append((pos, dur))
filt = "".join(f"[0]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS[s{i}];" for i, (a, b) in enumerate(keep))
filt += "".join(f"[s{i}]" for i in range(len(keep))) + f"concat=n={len(keep)}:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11[o]"
voix = os.path.join(out, "voix.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", brut, "-filter_complex", filt, "-map", "[o]", "-ar", "48000", voix], check=True)
d2 = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", voix], capture_output=True, text=True).stdout)
json.dump({"duree_origine": dur, "duree_coupee": d2, "segments_gardes": keep}, open(os.path.join(out, "coupes.json"), "w"), indent=1)
os.remove(brut)
print(f"{dur:.2f}s -> {d2:.2f}s, {len(keep)} segments")
