"""Record the Rock, Paper, Scissors tab's lines (RpsGame.LINES in
rps-game.js) in Randy's voice, into audio/rps/.

Run with the ChannelKnowledgeBase venv, which has the ElevenLabs key, numpy
and mlx_whisper:

    ../ChannelKnowledgeBase/.venv/bin/python scripts/build-rps-voice.py [id ...]

With no ids it records only the lines whose file is missing; ids (rock,
you-win) redo those. Each line is spoken as the pets' lines are
(pipeline/say.py) and gets up to four takes, until two are heard right by
Whisper. The four words of the count ("Rock!", "Paper!", "Scissors!",
"Shoot!") are said one to a beat while the fists shake, so for them it
keeps the shortest take heard right; for the other lines, the one whose
pitch is closest to the other recordings (about 107 Hz). The kept take is
trimmed to start right away (as the letter names are) and levelled to the
other recordings. A word of the count must be over before the next one
starts, a beat later (rps-board.js's BEAT_MS, 0.6 s), so one whose speech
runs on is sped up a little, keeping its pitch, and ends in a short fade by
COUNT_MOST; it is checked with Whisper again after. It prints each kept
line's length.

    ../ChannelKnowledgeBase/.venv/bin/python scripts/build-rps-voice.py --fit

fits the count's recordings already in audio/rps/ the same way, without
recording anything.
"""
from pathlib import Path
import importlib.util, json, subprocess, sys, tempfile
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
CKB = ROOT.parent / "ChannelKnowledgeBase"


def helpers(name):
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), ROOT / "scripts" / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


letters = helpers("build-letter-voice")
pets = helpers("build-pet-voice")
COUNT = {"rock", "paper", "scissors", "shoot"}
# A word of the count lasts at most this long (seconds), and its speech
# (down to 36 dB under its peak) ends by SPEECH_BY.
COUNT_MOST = 0.54
SPEECH_BY = 0.48


def stretch(x, tempo):
    """x played `tempo` times as fast, at the same pitch."""
    out = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(letters.RATE), "-ac", "1", "-i", "-",
                          "-af", f"atempo={tempo:.4f}", "-f", "f32le", "-"],
                         input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(out, np.float32).copy()


def speech_ends(x):
    on = letters.voiced(x, 36)
    return (len(x) - int(np.argmax(on[::-1]))) / letters.RATE


def fit_count(x):
    """A word of the count sped up until its speech ends by SPEECH_BY (at
    most 1.3 times as fast), then cut at COUNT_MOST with a short fade."""
    ends = speech_ends(x)
    if ends > SPEECH_BY:
        x = stretch(x, min(1.3, ends / SPEECH_BY))
    most = int(COUNT_MOST * letters.RATE)
    if len(x) > most:
        x = x[:most].copy()
    fade = int(0.04 * letters.RATE)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x


def lines():
    out = subprocess.run(["node", "-e", 'console.log(JSON.stringify(require("./rps-game.js").LINES))'],
                         cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def record(line, folder):
    takes = []
    for take in range(1, 5):
        raw = folder / f"{line['id']}-{take}.mp3"
        subprocess.run([str(CKB / ".venv/bin/python"), "pipeline/say.py", "--voice-id-env", "ELEVENLABS_RANDY_VOICE_ID",
                        "--text", line["text"], "-o", str(raw)], cwd=CKB, check=True, capture_output=True)
        x = letters.finish(letters.decode(raw))
        if line["id"] in COUNT:
            x = fit_count(x)
        kept = folder / f"{line['id']}-{take}-kept.mp3"
        letters.encode(x, kept)
        right, heard = pets.heard_right(kept, line["text"])
        seconds = len(x) / letters.RATE
        hz = letters.pitch(x)
        print(f"  take {take}: {seconds:.2f} s {hz:5.1f} Hz {'ok ' if right else 'BAD'} {heard!r}", flush=True)
        if right:
            score = seconds if line["id"] in COUNT else abs(hz - letters.TARGET_HZ)
            takes.append((score, seconds, kept))
        if len(takes) >= 2:
            break
    if not takes:
        print(f"  NO TAKE of {line['id']} was heard right", flush=True)
        return None
    _, seconds, best = min(takes)
    destination = ROOT / line["audio"]
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(best.read_bytes())
    return seconds


def refit():
    """Fits the count's recordings already made, checking each again."""
    failed = []
    for line in lines():
        if line["id"] not in COUNT:
            continue
        path = ROOT / line["audio"]
        before = letters.decode(path)
        x = fit_count(before)
        with tempfile.TemporaryDirectory() as tmp:
            fitted = Path(tmp) / "fitted.mp3"
            letters.encode(x, fitted)
            right, heard = pets.heard_right(fitted, line["text"])
            print(f"{line['id']}: {len(before) / letters.RATE:.2f} s, speech to {speech_ends(before):.2f} s -> "
                  f"{len(x) / letters.RATE:.2f} s, speech to {speech_ends(x):.2f} s, heard {heard!r} {'ok' if right else 'BAD'}", flush=True)
            if right:
                path.write_bytes(fitted.read_bytes())
            else:
                failed.append(line["id"])
    if failed:
        raise SystemExit(f"Not heard right once fitted, left as they were: {' '.join(failed)}")


def main():
    if sys.argv[1:] == ["--fit"]:
        refit()
        return
    wanted = set(sys.argv[1:])
    every = lines()
    todo = [line for line in every if line["id"] in wanted] if wanted else [line for line in every if not (ROOT / line["audio"]).exists()]
    print(f"Recording {len(todo)} lines", flush=True)
    failed = []
    with tempfile.TemporaryDirectory() as tmp:
        for line in todo:
            print(f"{line['id']}: {line['text']}", flush=True)
            seconds = record(line, Path(tmp))
            if seconds is None:
                failed.append(line["id"])
            else:
                print(f"  kept {seconds:.2f} s", flush=True)
    if failed:
        raise SystemExit(f"No take heard right for: {' '.join(failed)}")


if __name__ == "__main__":
    main()
