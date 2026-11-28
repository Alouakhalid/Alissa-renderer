"""html (window.seek/TOTAL) -> mp4 via headless Chrome frame capture + ffmpeg. Usage: render.py in.html out.mp4 [fps] [audio]"""
import json, subprocess, sys, time, base64, urllib.request, os, shutil, tempfile, glob
from websockets.sync.client import connect
src, out = os.path.abspath(sys.argv[1]), sys.argv[2]
fps = int(sys.argv[3]) if len(sys.argv) > 3 else 30
audio = sys.argv[4] if len(sys.argv) > 4 else None
port = 9333
prof = tempfile.mkdtemp()
chrome = shutil.which("google-chrome") or shutil.which("chromium") or "chromium-browser"
p = subprocess.Popen([chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", f"--remote-debugging-port={port}", f"--user-data-dir={prof}", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
for _ in range(40):
    try:
        tabs = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{port}/json").read()); break
    except Exception: time.sleep(.5)
ws = connect([t for t in tabs if t["type"] == "page"][0]["webSocketDebuggerUrl"], max_size=None)
i = [0]
def cmd(m, **pa):
    i[0] += 1; ws.send(json.dumps({"id": i[0], "method": m, "params": pa}))
    while True:
        r = json.loads(ws.recv())
        if r.get("id") == i[0]: return r.get("result")
cmd("Emulation.setDeviceMetricsOverride", width=1080, height=1920, deviceScaleFactor=1, mobile=False)
cmd("Page.navigate", url="file://" + src); time.sleep(2)
total = cmd("Runtime.evaluate", expression="window.TOTAL", returnByValue=True)["result"]["value"]
frames = tempfile.mkdtemp(); n = int(total * fps)
for k in range(n):
    cmd("Runtime.evaluate", expression=f"window.seek({k/fps})")
    d = cmd("Page.captureScreenshot", format="jpeg", quality=92)["data"]
    open(f"{frames}/f{k:05d}.jpg", "wb").write(base64.b64decode(d))
ws.close(); p.terminate()
args = ["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(fps), "-i", f"{frames}/f%05d.jpg"]
if audio: args += ["-i", audio, "-shortest"]
args += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart"] + (["-c:a", "aac"] if audio else []) + [out]
subprocess.run(args, check=True)
shutil.rmtree(frames); shutil.rmtree(prof, ignore_errors=True)
print("rendered", out, round(total, 1), "s", n, "frames")
