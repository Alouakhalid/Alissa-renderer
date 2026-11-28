"""Egyptian Arabic TTS on CPU with Nile-XTTS (Apache-2.0, ungated). Usage: tts_egy.py "text" out.wav
Reference voice: 6-30s wav at $EGY_REF."""
import os, sys, urllib.request, torch, torchaudio
from huggingface_hub import hf_hub_download
from TTS.tts.configs.xtts_config import XttsConfig
from TTS.tts.models.xtts import Xtts
import json

import soundfile as _sf
def _load(path, *a, **k):
    d, sr = _sf.read(path, dtype="float32", always_2d=True)
    return torch.from_numpy(d.T.copy()), sr
def _save(path, t, sr, *a, **k):
    _sf.write(path, t.detach().cpu().numpy().T, sr)
torchaudio.load = _load; torchaudio.save = _save
# usage: tts_egy.py "text" out.wav   OR   tts_egy.py --batch texts.json outdir   (model loaded once)
batch = sys.argv[1] == "--batch"
text, out = ("", "") if batch else (sys.argv[1], sys.argv[2])
R = "KickItLikeShika/NileTTS-XTTS"
d = {f: hf_hub_download(R, f) for f in ["config.json", "model.pth", "vocab.json", "dvae.pth", "mel_stats.pth"]}
ref = os.environ.get("EGY_REF", "/tmp/egy_ref.wav")  # 6-30s reference voice; default is made with Piper (see workflow)
cfg = XttsConfig(); cfg.load_json(d["config.json"])
m = Xtts.init_from_config(cfg)
m.load_checkpoint(cfg, checkpoint_path=d["model.pth"], vocab_path=d["vocab.json"], use_deepspeed=False)
m.eval()
lat, emb = m.get_conditioning_latents(audio_path=ref, gpt_cond_len=6, max_ref_length=30, sound_norm_refs=False)
import re, numpy as np
SR = 24000
def chunks(t):
    # sentence-level pieces, long ones split at commas, so XTTS never runs long enough to glitch
    parts = [p.strip() for p in re.split(r"(?<=[.!?؟،,؛])\s+", t.strip()) if p.strip()]
    out = []
    for p in parts:
        if len(p.split()) > 14:
            w = p.split(); out += [" ".join(w[i:i + 10]) for i in range(0, len(w), 10)]
        else: out.append(p)
    return out or [t]
def trim(x, thr=0.01, keep=int(0.04 * SR)):
    idx = np.where(np.abs(x) > thr)[0]
    return x if len(idx) == 0 else x[max(0, idx[0] - keep): idx[-1] + keep]
def synth(t):
    r = m.inference(text=t, language="ar", gpt_cond_latent=lat, speaker_embedding=emb, temperature=0.55, top_p=0.8, repetition_penalty=5.0, enable_text_splitting=False)
    return trim(np.asarray(r["wav"], dtype=np.float32))
def say(t, o):
    segs = [synth(c) for c in chunks(t)]
    xf = int(0.06 * SR); y = segs[0]
    for s2 in segs[1:]:
        gap = np.zeros(int(0.12 * SR), dtype=np.float32)
        a, b = y, np.concatenate([gap, s2])
        n = min(xf, len(a), len(b)); fade = np.linspace(0, 1, n, dtype=np.float32)
        y = np.concatenate([a[:-n], a[-n:] * (1 - fade) + b[:n] * fade, b[n:]])
    y = y / max(1e-6, np.abs(y).max()) * 0.89
    torchaudio.save(o, torch.tensor(y).unsqueeze(0), SR); print("ok", o, len(y) / SR, "s", flush=True)
if batch:
    texts = json.load(open(sys.argv[2])); os.makedirs(sys.argv[3], exist_ok=True)
    for i, t in enumerate(texts): say(t, f"{sys.argv[3]}/s{i}.wav")
else:
    say(text, out)
