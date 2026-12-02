#!/usr/bin/env python3
"""Transcription française mot par mot (faster-whisper) sur l'audio déjà coupé.
Si un texte exact est fourni, chaque mot reconnu est remplacé par le mot du texte (alignement),
les horodatages viennent de l'audio.
usage: transcribe.py <voix.wav> <transcription.json> [texte_exact.txt]"""
import json, sys, re, unicodedata, difflib
from faster_whisper import WhisperModel
wav, out = sys.argv[1], sys.argv[2]
texte = open(sys.argv[3], encoding="utf-8").read() if len(sys.argv) > 3 else None
def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))
model = WhisperModel("medium", device="cpu", compute_type="int8")
# décodage par ffmpeg (16 kHz mono), indépendant de la version de PyAV
import subprocess, numpy as np
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
audio = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
segs, _ = model.transcribe(audio, language="fr", word_timestamps=True, vad_filter=False,
                           initial_prompt=(texte[:800] if texte else None), condition_on_previous_text=True)
mots = [{"mot": w.word.strip(), "debut": round(w.start, 3), "fin": round(w.end, 3)} for s in segs for w in s.words]
res = {"mots_reconnus": mots}
if texte:
    ref = texte.split()
    a, b = [norm(m["mot"]) for m in mots], [norm(r) for r in ref]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    cal = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1): cal.append({"mot": ref[j1 + k], "debut": mots[i1 + k]["debut"], "fin": mots[i1 + k]["fin"]})
        elif j2 > j1:
            # répartit les mots du texte sur l'intervalle des mots reconnus (ou entre voisins)
            t0 = mots[i1]["debut"] if i2 > i1 else (cal[-1]["fin"] if cal else 0.0)
            t1 = mots[i2 - 1]["fin"] if i2 > i1 else (mots[i1]["debut"] if i1 < len(mots) else t0)
            n = j2 - j1
            for k in range(n):
                cal.append({"mot": ref[j1 + k], "debut": round(t0 + (t1 - t0) * k / n, 3), "fin": round(t0 + (t1 - t0) * (k + 1) / n, 3), "approx": True})
    res["mots"] = cal
else:
    res["mots"] = mots
json.dump(res, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(res["mots"]), "mots,", sum(1 for m in res["mots"] if m.get("approx")), "approximés")
