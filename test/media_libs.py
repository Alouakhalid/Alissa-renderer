"""Import smoke test for the media library stack (wishlist items 54,56,57,58,61,63,64).
Each lib imports on its own; report per-lib, fail only if a CORE lib is missing."""
import importlib, sys
CORE = ["faster_whisper", "scenedetect", "librosa", "yt_dlp", "silero_vad", "cv2", "moviepy", "speechbrain"]
OPTIONAL = ["whisperx"]
ok, fail = [], []
for m in CORE:
    try:
        importlib.import_module(m); ok.append(m)
    except Exception as e:
        fail.append((m, f"{type(e).__name__}: {e}"))
for m in OPTIONAL:
    try:
        importlib.import_module(m); ok.append(m + " (optional)")
    except Exception as e:
        print(f"OPTIONAL MISS {m}: {type(e).__name__}")
print("OK:", ", ".join(ok))
for m, e in fail: print("FAIL", m, e)
sys.exit(1 if fail else 0)
