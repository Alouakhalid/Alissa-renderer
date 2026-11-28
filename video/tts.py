"""spec.json -> narration track (wav) using Piper (free, offline, open voices). Usage: tts.py spec.json out.wav [lang en|ar|ar-eg]
Per scene text = scene["voice"] if present, else title + items. Each line starts at its scene start; if longer than the scene it is sped up (max 1.35x)."""
import json, os, subprocess, sys, tempfile, urllib.request
spec, out = sys.argv[1], sys.argv[2]
d = json.load(open(spec))
lang = sys.argv[3] if len(sys.argv) > 3 else d.get("voice", "en")
B = "https://huggingface.co/rhasspy/piper-voices/resolve/main/"
egy = lang == "ar-eg"
V = None if egy else {"en": "en/en_US/lessac/medium/en_US-lessac-medium", "ar": "ar/ar_JO/kareem/medium/ar_JO-kareem-medium"}[lang]
cache = os.environ.get("PIPER_CACHE", "/tmp/piper-voices"); os.makedirs(cache, exist_ok=True)
if not egy:
    name = os.path.basename(V)
    for e in (".onnx", ".onnx.json"):
        p = f"{cache}/{name}{e}"
        if not os.path.exists(p): urllib.request.urlretrieve(B + V + e, p)
tmp = tempfile.mkdtemp(); parts = []; t0 = 0.0
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).strip())
texts = [sc.get("voice") or (sc.get("title", "") + ". " + ". ".join(sc.get("items", []))) for sc in d["scenes"]]
if egy:  # Nile-XTTS (Egyptian Arabic), one model load for all scenes; needs EGY_REF and the coqui deps
    json.dump(texts, open(f"{tmp}/texts.json", "w"), ensure_ascii=False)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "tts_egy.py"), "--batch", f"{tmp}/texts.json", tmp], check=True)
for i, sc in enumerate(d["scenes"]):
    text = texts[i]
    w = f"{tmp}/s{i}.wav"
    if not egy:
        subprocess.run([sys.executable, "-m", "piper", "-m", f"{cache}/{name}.onnx", "-f", w], input=text.encode(), check=True, stderr=subprocess.DEVNULL)
    L, room = dur(w), max(1.0, sc["dur"] - 0.4)
    if L > room:
        r = min(1.35, L / room); w2 = f"{tmp}/s{i}f.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w, "-filter:a", f"atempo={r:.3f}", w2], check=True); w = w2
    parts.append((w, int((t0 + 0.2) * 1000))); t0 += sc["dur"]
cmd = ["ffmpeg", "-y", "-loglevel", "error"]
for w, _ in parts: cmd += ["-i", w]
fc = ";".join(f"[{i}]adelay={ms}|{ms}[a{i}]" for i, (_, ms) in enumerate(parts)) + ";" + "".join(f"[a{i}]" for i in range(len(parts))) + f"amix=inputs={len(parts)}:normalize=0[o]"
cmd += ["-filter_complex", fc, "-map", "[o]", "-t", f"{t0:.2f}", out]
subprocess.run(cmd, check=True); print("narration", out, round(t0, 1), "s")
