"""render2.py page.html out.mp4 [--audio file] [--fps 30] [--frames t1,t2,..  -> PNG files next to out] [--force]
Fails (exit 3) when window.QA() reports layout problems (text outside box, arrow not attached, box outside art area)."""
import argparse, base64, json, os, shutil, subprocess, sys, tempfile, time, urllib.request
from websockets.sync.client import connect
ap = argparse.ArgumentParser(); ap.add_argument("html"); ap.add_argument("out"); ap.add_argument("--audio"); ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--frames"); ap.add_argument("--range"); ap.add_argument("--framesdir"); ap.add_argument("--force", action="store_true"); ap.add_argument("--port", type=int, default=9444)
a = ap.parse_args()
prof = tempfile.mkdtemp(); chrome = shutil.which("google-chrome") or shutil.which("chromium") or "chromium-browser"
p = subprocess.Popen([chrome, "--headless=new", "--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars", f"--remote-debugging-port={a.port}", f"--user-data-dir={prof}", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
tabs = None
for _ in range(60):
    try: tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{a.port}/json").read()); break
    except Exception: time.sleep(.5)
ws = connect([t for t in tabs if t["type"] == "page"][0]["webSocketDebuggerUrl"], max_size=None); i = [0]
def cmd(m, **pa):
    i[0] += 1; ws.send(json.dumps({"id": i[0], "method": m, "params": pa}))
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == i[0]: return r.get("result")
def ev(x): return cmd("Runtime.evaluate", expression=x, returnByValue=True, awaitPromise=True)["result"].get("value")
cmd("Emulation.setDeviceMetricsOverride", width=1080, height=1920, deviceScaleFactor=1, mobile=False)
cmd("Page.navigate", url="file://" + os.path.abspath(a.html)); time.sleep(2.5)
total = ev("window.TOTAL"); probs = ev("window.QA()") or []
print("QA problems:", len(probs))
for _x in probs: print(" - QA:", _x)
if os.environ.get("DBG"): print(ev(os.environ["DBG"]))
if probs and not a.force: ws.close(); p.terminate(); sys.exit(3)
if a.frames:
    base = os.path.splitext(a.out)[0]
    for t in [float(x) for x in a.frames.split(",")]:
        ev(f"window.seek({t})"); time.sleep(.15)
        open(f"{base}_{t:06.2f}.png", "wb").write(base64.b64decode(cmd("Page.captureScreenshot", format="png")["data"]))
    ws.close(); p.terminate(); sys.exit(0)
n = int(total * a.fps)
if a.range:  # parallel worker: render frames [lo,hi) into --framesdir and stop (assemble with stitch.py)
    lo, hi = [int(x) for x in a.range.split(",")]; os.makedirs(a.framesdir, exist_ok=True)
    for k in range(lo, min(hi, n)):
        if os.path.exists(f"{a.framesdir}/f{k:05d}.jpg") and os.path.getsize(f"{a.framesdir}/f{k:05d}.jpg") > 5000: continue
        ev(f"window.seek({k / a.fps})")
        open(f"{a.framesdir}/f{k:05d}.jpg", "wb").write(base64.b64decode(cmd("Page.captureScreenshot", format="jpeg", quality=90)["data"]))
    ws.close(); p.terminate(); sys.exit(0)
frames = tempfile.mkdtemp()
for k in range(n):
    ev(f"window.seek({k / a.fps})")
    open(f"{frames}/f{k:05d}.jpg", "wb").write(base64.b64decode(cmd("Page.captureScreenshot", format="jpeg", quality=90)["data"]))
ws.close(); p.terminate()
args = ["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(a.fps), "-i", f"{frames}/f%05d.jpg"]
if a.audio: args += ["-i", a.audio]
args += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart"] + (["-c:a", "aac", "-b:a", "192k", "-t", f"{total:.3f}"] if a.audio else []) + [a.out]
subprocess.run(args, check=True); shutil.rmtree(frames); shutil.rmtree(prof, ignore_errors=True); print("rendered", a.out, round(total, 1), "s")
