"""Record the Board Games tab's own lines (BoardGames.LINES in
board-games.js whose audio is in audio/boards/) in Randy's voice. "You
win!" and "I win!" are the Rock, Paper, Scissors tab's recordings, shared.

Run with the ChannelKnowledgeBase venv, which has the ElevenLabs key, numpy
and mlx_whisper:

    ../ChannelKnowledgeBase/.venv/bin/python scripts/build-board-voice.py [id ...]

With no ids it records only the lines whose file is missing; ids (x-wins,
tie) redo those. Each line is recorded as the Rock, Paper, Scissors lines
are (scripts/build-rps-voice.py): up to four takes until two are heard
right by Whisper, the one closest in pitch to the other recordings kept,
trimmed to start right away and levelled. Whisper writes a lone letter its
own way ("Oh wins", "Ex wins"), so those spellings count as heard right,
and "O wins!" is sent to be spoken as "Oh wins!" (said as written, the O
came out heard as "or").
"""
from pathlib import Path
import importlib.util, json, subprocess, sys, tempfile

ROOT = Path(__file__).resolve().parents[1]


def helpers(name):
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), ROOT / "scripts" / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


rps = helpers("build-rps-voice")
# What Whisper may write for a line that is still the line.
HEARD_AS = {
    "X wins!": ["ex wins", "x wins"],
    "O wins!": ["oh wins", "o wins", "oh, wins"],
}
# How a line is written for the voice, where that differs from its text.
SPOKEN = {"O wins!": "Oh wins!"}
heard_right = rps.pets.heard_right


def heard_right_or_as(path, text):
    written = next((line for line, spoken in SPOKEN.items() if spoken == text), text)
    right, heard = heard_right(path, written)
    text = written
    if not right and text in HEARD_AS:
        said = " ".join(rps.pets.words(heard))
        right = any(said == " ".join(rps.pets.words(other)) for other in HEARD_AS[text])
    return right, heard


rps.pets.heard_right = heard_right_or_as


def lines():
    out = subprocess.run(["node", "-e", 'console.log(JSON.stringify(require("./board-games.js").LINES))'],
                         cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return [line for line in json.loads(out) if line["audio"].startswith("audio/boards/")]


def main():
    wanted = set(sys.argv[1:])
    every = lines()
    todo = [line for line in every if line["id"] in wanted] if wanted else [line for line in every if not (ROOT / line["audio"]).exists()]
    print(f"Recording {len(todo)} lines", flush=True)
    failed = []
    with tempfile.TemporaryDirectory() as tmp:
        for line in todo:
            print(f"{line['id']}: {line['text']}", flush=True)
            seconds = rps.record({**line, "text": SPOKEN.get(line["text"], line["text"])}, Path(tmp))
            if seconds is None:
                failed.append(line["id"])
            else:
                print(f"  kept {seconds:.2f} s", flush=True)
    if failed:
        raise SystemExit(f"No take heard right for: {' '.join(failed)}")


if __name__ == "__main__":
    main()
