# Alissa video engine

Scene spec JSON -> `compose.py` -> one HTML file with a paused GSAP timeline -> `render.py` (headless Chrome frame capture + ffmpeg) -> 1080x1920 MP4.

Put a spec in `videos/queue/<id>.json`; the `render-video` workflow renders it to `videos/out/<id>.mp4` on GitHub's free runners.
Silent by default (the voice is recorded by the owner); pass an audio file as the 4th arg of `render.py` to mux it.
Motion rules: no linear moves, anticipation and overshoot, squash and stretch, crossfades instead of hard cuts, camera drift, expression symbols, animated text exits.
Posting is a separate approved step. Nothing here publishes.
