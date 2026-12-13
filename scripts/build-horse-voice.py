"""Make the horse's spoken lines locally with kokoro-onnx 0.4.9, Node and ffmpeg.

    python scripts/build-horse-voice.py MODEL_DIR [hungry-1 game-start ...]

Put kokoro-v1.0.onnx and voices-v1.0.bin in MODEL_DIR from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
With no line ids, only missing recordings are made.
"""
import argparse
import json
from pathlib import Path
import subprocess

from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("models", type=Path)
    parser.add_argument("ids", nargs="*")
    args = parser.parse_args()
    source = 'console.log(JSON.stringify(require("./pet-talk.js").all("horse")))'
    lines = json.loads(subprocess.check_output(["node", "-e", source], cwd=ROOT))
    unknown = set(args.ids) - {line["id"] for line in lines}
    if unknown:
        parser.error(f"Unknown lines: {', '.join(sorted(unknown))}")
    if args.ids:
        todo = [line for line in lines if line["id"] in args.ids]
    else:
        todo = [line for line in lines if not (ROOT / line["audio"]).exists()]
    if not todo:
        return
    synth = Kokoro(str(args.models / "kokoro-v1.0.onnx"), str(args.models / "voices-v1.0.bin"))
    for line in todo:
        out = ROOT / line["audio"]
        samples, rate = synth.create(line["text"], voice="af_heart", speed=0.95, lang="en-us")
        out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1",
            "-i", "pipe:0", "-af", "loudnorm=I=-18:LRA=7:TP=-2", "-ar", "44100",
            "-b:a", "96k", str(out),
        ], input=samples.astype("float32").tobytes(), check=True)
        print(line["audio"], flush=True)


if __name__ == "__main__":
    main()
