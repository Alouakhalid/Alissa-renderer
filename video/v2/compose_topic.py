"""Topic-only video: beats JSON -> real TTS (edge-tts, Egyptian voice, word timestamps) -> v2 spec + audio.
Usage: compose_topic.py beats.json outdir [--avoid theme,layout,buddy] [--voice ar-EG-ShakirNeural]
beats.json: {"topic":..., "beats":[{"say":"...", "title":"... *kw* ...", "kind":"hero|cards|compare|bars|steps",
  "icon":"brain", "items":[...], "left":{title,items}, "right":{title,items}, "kw":["word",...]}]}
Audio is the clock: every start/end comes from the real word boundaries. Voice is never sped up."""
import asyncio, hashlib, json, pathlib, subprocess, sys
import edge_tts

THEMES = ["night_lab", "ocean", "sunrise", "forest", "paperlight"]
LAYOUTS = ["classic", "flip", "broadcast", "bigtop"]
BUDDIES = ["nuro", "blob"]
GAP = 0.3


def pick_style(topic, avoid):
    h = int(hashlib.sha256(topic.encode()).hexdigest(), 16)
    av = (avoid + ["", "", ""])[:3]
    def pk(opts, i, last):
        c = [o for o in opts if o != last] or opts
        return c[(h >> (8 * i)) % len(c)]
    narrator = "none" if (h >> 40) % 4 == 0 else "sami"
    return {"theme": pk(THEMES, 0, av[0]), "layout": pk(LAYOUTS, 1, av[1]), "buddy": pk(BUDDIES, 2, av[2]), "narrator": narrator}


async def tts(text, voice, mp3):
    c = edge_tts.Communicate(text, voice, boundary="WordBoundary")
    ev = []
    with open(mp3, "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary": ev.append((ch["offset"] / 1e7, ch["duration"] / 1e7, ch["text"]))
    return ev


def dur(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]).decode().strip())


def star(text, kws):
    for k in kws or []:
        if k and k in text and "*" + k + "*" not in text:
            text = text.replace(k, "*" + k + "*", 1)
    return text


def stage_for(b, t0, t1):
    k = b.get("kind", "hero"); span = t1 - t0
    a = t0 + 0.3; a2 = t0 + max(0.9, span * 0.5)
    icon = b.get("icon", "bulb")
    items = [({"t": str(x.get("t") or x.get("title") or ""), "sub": str(x.get("sub") or x.get("s") or "")} if isinstance(x, dict) else str(x)) for x in (b.get("items") or [])][:4]
    if k != "cards":  # only the cards scene takes {t, sub}; everything else needs plain strings
        items = [x["t"] if isinstance(x, dict) else x for x in items]
    if k == "cards" and items:
        # stagger the cards across the first ~60% of the scene so a long scene has no dead middle, plus a late pulse
        return [{"k": "cards", "at": a, "stagger": True, "step": max(0.5, span * 0.18), "pulse2": t0 + span * 0.62, "items": items}], []
    if k == "compare" and b.get("left") and b.get("right"):
        return [{"k": "compare", "at": a, "at2": t0 + max(0.9, span * 0.45), "verdict": bool(b.get("verdict")), "left": {"title": b["left"]["title"], "items": b["left"].get("items", [])[:3]}, "right": {"title": b["right"]["title"], "items": b["right"].get("items", [])[:3]}}], []
    if k == "bars" and b.get("bars"):
        return [{"k": "bars", "at": a, "items": [{"l": str(x[0]), "v": int(x[1])} for x in b["bars"][:5]], "hl": [len(b["bars"][:5]) - 1]}], []
    if k == "steps" and len(items) >= 2:
        st, ar = [], []
        for i, it in enumerate(items[:3]):
            st.append({"k": "box", "id": f"s{i}", "at": a + i * span * 0.25, "text": it, "tone": ["glass", "glass", "accent"][i % 3], "icon": icon if i == 0 else None})
            if i: ar.append({"from": f"s{i-1}", "to": f"s{i}", "at": a + i * span * 0.25 + 0.2})
        for s in st:
            if s["icon"] is None: del s["icon"]
        return st, ar
    st = [{"k": "box", "id": "h", "at": a, "text": items[0] if items else b.get("title", "").replace("*", ""), "tone": "accent", "icon": icon, "size": "lg", "pulse2": t0 + span * 0.58}]
    ar = []
    if len(items) > 1:
        st.append({"k": "box", "id": "h2", "at": a2, "text": items[1], "tone": "glass"})
        ar.append({"from": "h", "to": "h2", "at": a2 + 0.3})
    return st, ar


def main():
    src = json.load(open(sys.argv[1])); out = pathlib.Path(sys.argv[2]).resolve(); out.mkdir(parents=True, exist_ok=True)
    avoid = sys.argv[sys.argv.index("--avoid") + 1].split(",") if "--avoid" in sys.argv else []
    voice = sys.argv[sys.argv.index("--voice") + 1] if "--voice" in sys.argv else "ar-EG-ShakirNeural"
    beats = src["beats"]; style = pick_style(src.get("topic", "x"), avoid)
    st = src.get("style") or {}
    for k, opts in (("theme", THEMES), ("layout", LAYOUTS), ("buddy", BUDDIES), ("narrator", ["sami", "none"])):
        if st.get(k) in opts: style[k] = st[k]
    t = 0.0; scenes = []; caps = []; wavs = []
    for i, b in enumerate(beats):
        mp3 = out / f"b{i}.mp3"; wav = out / f"b{i}.wav"
        ev = None
        for attempt, vv in enumerate([voice, voice, "ar-EG-SalmaNeural", "ar-SA-HamedNeural"]):
            try:
                ev = asyncio.run(tts(b["say"], vv, str(mp3))); break
            except Exception as ex:
                print("tts retry", i, attempt, type(ex).__name__, file=sys.stderr)
        if ev is None: raise SystemExit("tts failed for beat %d" % i)
        subprocess.check_call(["ffmpeg", "-loglevel", "error", "-y", "-i", str(mp3), "-ar", "44100", "-ac", "1", "-af", f"apad=pad_dur={GAP}", str(wav)])
        d = dur(str(wav)); t0, t1 = t, t + d
        # captions: groups of up to 5 real words, timed by the real word boundaries
        words = ev or [(0, d - GAP, b["say"])]
        for j in range(0, len(words), 5):
            g = words[j:j + 5]; s = t0 + g[0][0]; e = t0 + (words[j + 5][0] if j + 5 < len(words) else d)
            caps.append({"t": star(" ".join(w[2] for w in g), b.get("kw")), "start": round(s if j else t0, 3), "end": round(e, 3), "words": [[w[2], round(t0 + w[0], 3), round(t0 + w[0] + w[1], 3)] for w in g]})
        stage, arrows = stage_for(b, t0, t1)
        sc = {"start": round(t0, 3), "end": round(t1, 3), "title": b.get("title") or star(b["say"][:40], b.get("kw")), "narrator": "wave" if i == 0 else ("cheer" if i == len(beats) - 1 else ("think" if b.get("kind") == "compare" else "point")),
              "buddy": "wave" if i == 0 else ("cheer" if i == len(beats) - 1 else "think"), "stage": stage, "arrows": arrows}
        scenes.append(sc); wavs.append(str(wav)); t = t1
    lst = out / "list.txt"; lst.write_text("".join(f"file '{w}'\n" for w in wavs))
    subprocess.check_call(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c:a", "aac", "-b:a", "160k", str(out / "audio.m4a")])
    spec = {"duration": round(t, 3), "brand": {"top": src.get("brand", "ALISSA")}, "chars": {"narrator": style["narrator"], "buddy": style["buddy"]},
            "theme": style["theme"], "layout": style["layout"], "fx": src.get("fx", True), "gl": bool(src.get("gl", False)), "captions": caps, "scenes": scenes}
    (out / "spec.json").write_text(json.dumps(spec, ensure_ascii=False))
    print(json.dumps({"style": style, "duration": spec["duration"], "scenes": len(scenes)}))


if __name__ == "__main__":
    main()
