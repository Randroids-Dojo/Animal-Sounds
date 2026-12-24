"""Render Santa's sleigh bells: the first line of the Jingle Bells chorus
(James Lord Pierpont, 1857, public domain) on little bells, over a jingling
harness.

Run with Python 3 and ffmpeg: python3 scripts/build-jingle-bells.py
"""
from array import array
from math import exp, pi, sin
from pathlib import Path
from random import Random
import subprocess

RATE = 32000
BEAT = 0.27
LEAD = 0.35
LENGTH = 6.2
C, D, E, G = 1046.5, 1174.7, 1318.5, 1568.0
# (note, beats): jingle bells, jingle bells, jingle all the way.
TUNE = [(E, 1), (E, 1), (E, 2), (E, 1), (E, 1), (E, 2), (E, 1), (G, 1), (C, 1.5), (D, 0.5), (E, 4)]
OUT = Path(__file__).resolve().parents[1] / "audio" / "pets" / "jingle-bells.mp3"

random = Random(25)
mix = [0.0] * int(RATE * LENGTH)


def ring(start, partials, volume):
    """Partials as (frequency, level, decay in seconds)."""
    first = int(start * RATE)
    for frequency, level, decay in partials:
        turn = 2 * pi * frequency / RATE
        for i in range(min(int(decay * 7 * RATE), len(mix) - first)):
            t = i / RATE
            mix[first + i] += volume * level * sin(turn * i) * exp(-t / decay) * min(1, t / 0.002)


# The harness: a shake on each half beat, the ones on the beat stronger, and
# fading in and out as the sleigh comes and goes.
shakes = int((LENGTH - 0.5) / (BEAT / 2))
for k in range(shakes):
    along = k / shakes
    near = min(1, along / 0.12, (1 - along) / 0.3)
    bells = [(random.uniform(3400, 9200), random.uniform(0.4, 1), random.uniform(0.018, 0.05)) for _ in range(9)]
    ring(k * BEAT / 2 + random.uniform(0, 0.008), bells, near * (0.05 if k % 2 == 0 else 0.028))

at = LEAD
for note, beats in TUNE:
    long = 1.5 if beats > 1 else 1
    ring(at, [(note, 1, 0.32 * long), (note * 2.0, 0.45, 0.2 * long), (note * 2.76, 0.3, 0.11), (note * 5.4, 0.12, 0.04)], 0.3)
    at += beats * BEAT

peak = max(abs(v) for v in mix)
fade = int(0.4 * RATE)
samples = array("h", (int(v / peak * 26000 * min(1, (len(mix) - i) / fade)) for i, v in enumerate(mix)))
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
                "-codec:a", "libmp3lame", "-b:a", "64k", str(OUT)], input=samples.tobytes(), check=True)
print(OUT, round(LENGTH, 1), "s")
