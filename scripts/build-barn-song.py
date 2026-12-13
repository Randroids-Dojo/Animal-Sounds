"""Render the five Old MacDonald verses offline.

Run with kokoro-onnx 0.4.9, onnx, scipy, NumPy and ffmpeg. Give the folder
with kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx
release model-files-v1.0 renamed to kokoro.onnx and voices.bin, then optional
animal names. Listen for clear words and check the timing
before keeping a new render. Neither model nor Python ships with the game.
"""
from functools import cache
from pathlib import Path
import subprocess
import sys

import numpy as np
import onnx
from onnx import helper, TensorProto
import onnxruntime as ort
from scipy.ndimage import gaussian_filter1d, uniform_filter1d
from scipy.signal import butter, sosfiltfilt
from kokoro_onnx.config import DEFAULT_VOCAB

RATE = 24000
TICK = 600  # 25 ms, the voice model's duration unit
BEAT = 14 * TICK  # 350 ms, shared with barn-song.js
LEAD = 3 * TICK  # keep consonants that start just before a sung note
ROOT = Path(__file__).resolve().parents[1]
ANIMALS = {
    "pig": ("pˈɪɡ", "ˈɔɪŋk"),
    "sheep": ("ʃˈiːp", "bˈɑː"),
    "cow": ("kˈaʊ", "mmˈuː"),
    "duck": ("dˈʌk", "kwˈæk"),
    "hen": ("hˈɛn", "klˈək"),
}


def singer(folder):
    # Give the duration and pitch predictors a score. Leave the consonants
    # unpitched where the original model would leave them unvoiced.
    model = onnx.load(folder / "kokoro.onnx")
    graph = model.graph
    durations = "/encoder/Cast_output_0"
    graph.node.remove(next(n for n in graph.node if n.output[0] == durations))
    graph.input.extend([
        helper.make_tensor_value_info(durations, TensorProto.INT64, [1, "sequence_length"]),
        helper.make_tensor_value_info("tune", TensorProto.FLOAT, [1, 1, "frames"]),
    ])
    f0 = "/encoder/F0_proj/Conv_output_0"
    i = next(i for i, n in enumerate(graph.node) if n.output[0] == f0)
    graph.node[i].output[0] = "speech"
    graph.initializer.append(helper.make_tensor("cutoff", TensorProto.FLOAT, [], [58]))
    graph.node.insert(i + 1, helper.make_node("Greater", ["speech", "cutoff"], ["voiced"]))
    graph.node.insert(i + 2, helper.make_node("Where", ["voiced", "tune", "speech"], [f0]))
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    voice = ort.InferenceSession(model.SerializeToString(), options, providers=["CPUExecutionProvider"])
    styles = np.load(folder / "voices.bin")["af_heart"]

    @cache  # Use the same take of the shared lines in all five verses.
    def sing(phones, notes, beats):
        # A slash starts a new syllable within a word. Give the vowels
        # the remaining time after the attacks and releases.
        syllables = phones.replace("/", " /").split()
        tokens, lengths, pitches = [0], [17], [notes[0]]
        for i, (syllable, note, length) in enumerate(zip(syllables, notes, beats, strict=True)):
            word = syllable.strip("/")
            if i + 1 < len(syllables) and not syllables[i + 1].startswith("/"):
                word += " "
            ticks = round(length * BEAT / TICK)
            parts = np.array([1 if x in "ˈˌ z" else 2 for x in word])
            vowels = [j for j, x in enumerate(word) if x in "eoʊɪiæəɛɐɑaɔʌuː"]
            while sum(parts) > ticks:
                parts[parts.argmax()] -= 1
            for j in range(ticks - sum(parts)):
                parts[vowels[j % len(vowels)]] += 1
            tokens.extend(DEFAULT_VOCAB[x] for x in word)
            lengths.extend(parts)
            pitches.extend([note] * len(word))
        tokens.extend([DEFAULT_VOCAB["."], 0])
        lengths.extend([11, 5])
        pitches.extend([notes[-1], notes[-1]])
        score = np.repeat(pitches, np.array(lengths) * 2)
        t = np.arange(len(score)) / 80
        midi = gaussian_filter1d(score.astype(float), 1.18) + 0.10 * np.sin(2 * np.pi * 5.3 * t)
        tune = 440 * 2 ** ((midi - 69) / 12)
        samples, = voice.run(None, {
            "tokens": np.array([tokens], np.int64), durations: np.array([lengths], np.int64),
            "tune": tune.astype(np.float32)[None, None, :],
            "speed": np.ones(1, np.float32), "style": styles[len(tokens) - 2],
        })
        result = samples.ravel()[17*TICK-LEAD:-10*TICK]
        result[:240] *= np.linspace(0, 1, 240)
        result[-800:] *= np.linspace(1, 0, 800)
        return result * (0.095 / np.sqrt(np.mean(result[LEAD:] ** 2)))

    return sing


def vocals(sing, animal):
    name, call = ANIMALS[animal]
    a = "ɐn" if animal == "pig" else "ɐ"
    reply = 66 if animal == "cow" else 62
    y = np.zeros(66 * BEAT)

    def phrase(at, text, notes, beats, until=None):
        audio = sing(text, tuple(notes), tuple(beats))
        i = round((1 + at) * BEAT) - LEAD
        if until is not None:
            # Let the last vowel ring, then make room for the next attack.
            audio = audio[:round((until - at) * BEAT)].copy()
            audio[-720:] *= np.linspace(1, 0, 720)
        y[i:i+len(audio)] += audio

    tune = [62, 62, 62, 57, 59, 59, 57]
    rhythm = [1, 1, 1, 1, 1, 1, 1.65]
    phrase(0, "ˈoʊld mˈæːk dˈɑː/nˈɐːld hˈæd ˈeːɪ fˈɑːɹm", tune, rhythm)
    for at in [8, 24]:
        phrase(at, "ˈiː ˈaɪ ˈiː ˈaɪ ˈoʊ", [66, 66, 64, 64, 62], [1, 1, 1, 1, 2.5])
    # Sustain the vowel in "his" with a short z. Give "a" its own sung
    # note and each animal a fresh attack instead of a fading speech ending.
    phrase(15.5, "ænd ˈɔn hˈɪːz fˈɑːɹm", [62] * 4, [0.5, 1, 1, 1.55], until=19)
    phrase(19, "hˈiː hˈæd ˈeːɪː", [57, 59, 59], [1, 1, 1.65], until=22)
    phrase(22, name, [57], [1.4])
    phrase(31, f"wɪð {a} {call} {call} hˈɪɹ", [57, 57, 62, reply, 62], [0.5, 0.5, 1, 1, 0.94])
    phrase(35, f"ænd {a} {call} {call} ðˈɛɹ", [57, 57, 62, reply, 62], [0.5, 0.5, 1, 1, 1.75])
    phrase(40, f"hˈɪɹ {a} {call} ðˈɛɹ {a} {call}", [62, 62, 62, 64, 64, 64], [0.5, 0.5, 1, 0.5, 0.5, 1])
    phrase(44, f"ˈɛv/ɹɪ/wˌɛɹ {a} {call} {call}", [66, 66, 64, 64, 62, reply], [0.5, 0.5, 0.5, 0.5, 1, 0.94])
    y[49*BEAT-LEAD:64*BEAT] = y[BEAT-LEAD:16*BEAT]
    # Separate repeated calls, especially the two sustained "moos".
    for beat in (33, 37, 47):
        cut = (beat + 1) * BEAT
        gap = 2170 if animal == "cow" else 1440
        y[cut-gap:cut] *= np.linspace(1, 0, gap)
        y[cut:cut+360] *= np.linspace(0, 1, 360)
    # Tame sharp sibilants (especially the end of "his") without turning
    # down the sustained vowel or the instruments behind it.
    highs = sosfiltfilt(butter(3, 4800, "highpass", fs=RATE, output="sos"), y)
    power = uniform_filter1d(highs**2, RATE // 50)
    return y - highs + highs / np.sqrt(1 + power / 0.052**2)


def band(animal):
    # Bass, strummed strings and a shaker. Bells sing along on the high
    # notes and answer the singer in the space at the end of each bar.
    y = np.zeros(66 * BEAT)
    rng = np.random.default_rng(9)
    key = list(ANIMALS).index(animal)
    chords = {"D": (50, 57, 62, 66), "G": (43, 55, 59, 62), "A": (45, 57, 61, 64)}

    def add(at, samples):
        i = round((1 + at) * BEAT)
        y[i:i+len(samples)] += samples[:len(y)-i]

    def pluck(at, note, level, length=0.49, bell=False):
        t = np.arange(round(length * RATE)) / RATE
        hz = 440 * 2 ** ((note - 69) / 12)
        phase = 2 * np.pi * hz * t
        env = np.minimum(1, 145*t) * np.exp(-4.2*t/length) * np.minimum(1, 80*(length-t))
        harmonics = np.sin(phase) + 0.37 * np.sin(2*phase) + 0.14 * np.sin(3*phase)
        if bell:
            harmonics = np.sin(phase) + 0.32 * np.sin(3.01*phase) * np.exp(-5*t)
        add(at, level * env * harmonics)

    def strum(at, chord):
        for i, note in enumerate(chord[1:]):
            pluck(at + i*0.029, note, 0.051, 0.55)
            pluck(at + i*0.029 + 0.01, note + 0.07, 0.018, 0.43)

    for beat in range(64):
        measure = beat % 16
        if 32 <= beat < 48:
            harmony = "A" if beat in (42, 43, 46, 47) else "D"
        else:
            harmony = "G" if measure in (4, 5) else "A" if measure in (10, 11) else "D"
        chord = chords[harmony]
        if beat % 2 == 0:
            pluck(beat, chord[0] - (5 if beat % 4 and beat != 62 else 12), 0.124, 0.72)
            if beat % 4 == 0:
                t = np.arange(RATE // 5) / RATE
                add(beat, 0.074 * np.sin(2*np.pi*(64*t + 1.7*(1-np.exp(-42*t)))) * np.exp(-18*t))
        else:
            strum(beat, chord)
        for step in (0, 0.54):
            t = np.arange(RATE // 9) / RATE
            grains = np.diff(rng.normal(size=len(t)+1))
            add(beat+step, grains * np.exp(-40*t) * (0.012 if step else 0.022))
        if measure in (8, 9, 10, 11, 12) and not 32 <= beat < 48:
            pluck(beat, [78, 78, 76, 76, 74][measure-8], 0.046, 0.72, True)
        if measure == 14 and beat != 46:
            for i, note in enumerate((69, 74, 78, 81)):
                pluck(beat + i*0.48, note if beat != 62 else [81, 78, 76, 74][i], 0.04, 0.48, True)
        if beat in (32, 33, 36, 37, 41, 43, 46, 47):
            pluck(beat + 0.18, [74, 66, 57, 81, 69][key], 0.048, 0.38, key % 2 == 0)
    strum(-1, chords["D"])
    strum(64, chords["D"])
    pluck(64, 74, 0.11, 0.65, True)
    return y


def render(folder, kinds):
    sing = singer(folder)
    target = ROOT / "audio/barn"
    target.mkdir(parents=True, exist_ok=True)
    for kind in kinds:
        dry = vocals(sing, kind)
        mix = dry + band(kind)
        for delay, gain in [(0.048, 0.09), (0.071, 0.055), (0.117, 0.04)]:
            n = int(delay * RATE)
            mix[n:] += gain * dry[:-n]
        pcm = (0.84 * np.tanh(mix * 1.28)).astype(np.float32)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE),
                        "-ac", "1", "-i", "-", "-b:a", "96k", str(target / (kind + ".mp3"))],
                       input=pcm.tobytes(), check=True)


if __name__ == "__main__":
    render(Path(sys.argv[1]), sys.argv[2:] or ANIMALS)
