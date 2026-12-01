"""Free voice enhancement with ffmpeg only: rumble cut, denoise, gentle presence + compression, loudness normalise to -16 LUFS. Never changes speed or pitch.
Usage: enhance.py in.m4a out.m4a"""
import subprocess, sys
CHAIN = "highpass=f=90,afftdn=nr=14:nf=-38:tn=1,equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-21dB:ratio=3:attack=8:release=140:makeup=3,loudnorm=I=-16:TP=-1.5:LRA=9"
src, dst = sys.argv[1], sys.argv[2]
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-af", CHAIN, "-ar", "44100", "-c:a", "aac", "-b:a", "192k", dst], check=True)
print("enhanced", dst)
