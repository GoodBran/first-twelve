"""Generate missing chess effects with ElevenLabs. Requires ELEVENLABS_API_KEY and ffmpeg."""

from array import array
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import json
import os
import shutil
import subprocess
import sys


DEST = Path(__file__).resolve().parents[1] / "src/audio"
API = "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128"
RATE = 44100
ROOM = "Close studio foley in a quiet chess club. Dry, intimate and centered. Start immediately. Silence after the sound. No voice, music or background noise. "

# Generation time, maximum edited length, mastered peak in dBFS, and direction.
CUES = {
    "move": (0.6, 0.24, -9, "One small felt-bottomed boxwood pawn set down on a solid walnut chessboard. One delicate, rounded tok with a light woody edge. A single touch."),
    "minor": (0.6, 0.30, -8, "One carved boxwood chess knight placed deftly on a walnut board. A compact hollow knock with a little midrange body, the felt pad damping the ring. A single touch."),
    "heavy": (0.7, 0.34, -8, "A single weighted ebony chess queen set squarely on a solid walnut board. One low, close wooden knock with a firm attack and short warm decay."),
    "capture": (0.8, 0.44, -8, "A chess capture in one practiced movement. Two pieces nick together with a small sharp clack, then the heavier one lands on walnut a split second later. A single tight tak-tok gesture."),
    "castle": (0.9, 0.65, -8, "Castling on a walnut chessboard. Precisely two separate wooden landings. First a deep padded king knock, then a smaller, higher rook tap about a fifth of a second later. Quiet room."),
    "check": (0.8, 0.55, -9, "A decisive wooden chess piece lands on walnut with one clear knock. A tiny bright pitched overtone rings briefly just above the wood, calling attention to the move. Understated, crisp."),
    "checkmate": (1.3, 1.05, -8, "Final move of a chess match. A weighty ebony king knock followed by a low, resolving pair of soft felt mallet tones. Calm, conclusive and spare. Let the tail die naturally."),
    "promotion": (1.0, 0.86, -9, "A weighted chess queen lands on walnut, followed by two light ascending struck-wood notes. Precise and quietly satisfying, like a small marimba beside the board."),
    "success": (1.2, 1.02, -10, "One compact three-note ascending wooden marimba cadence, played pianissimo with felt mallets. Warm clear pitches, short natural sustain, quietly rewarding the end of a chess lesson."),
    "retry": (0.6, 0.43, -12, "Two quiet, low, muted wooden mallet notes stepping gently downward. An encouraging try-again cue for chess practice, warm and unhurried, no harsh buzzer."),
}


FFMPEG = ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error"]

# Add a short midrange contact from the same set so bass-heavy landings translate to phone speakers.
# Castling has two contacts even when the generated take is one sustained knock.
CONTACTS = {
    "heavy": [("minor", 0.005, 0.85)],
    "capture": [("move", 0.085, 0.85)],
    "castle": [("move", 0, 0.85), ("minor", 0.185, 1.05)],
}


def decode(encoded):
    pcm = subprocess.run(FFMPEG + ["-i", "pipe:0", "-af", "highpass=f=75", "-ac", "1", "-ar", str(RATE),
                         "-f", "f32le", "pipe:1"], input=encoded, capture_output=True, check=True)
    return array("f", pcm.stdout)


def master(encoded, path, max_length, peak_db):
    samples = decode(encoded)
    peak = max(map(abs, samples), default=0)
    if peak < 0.001:
        raise ValueError("ElevenLabs returned silent audio")
    # Leave 5 ms ahead of the attack and retain low-level room decay after the last hit.
    first = next(i for i, s in enumerate(samples) if abs(s) >= peak * 0.07)
    last = len(samples) - next(i for i, s in enumerate(reversed(samples)) if abs(s) >= peak * 0.008)
    start = max(0, first - int(RATE * 0.005))
    end = min(len(samples), last + int(RATE * 0.035), start + int(RATE * max_length))
    clip = samples[start:end]
    base_peak = max(map(abs, clip))
    for name, delay, weight in CONTACTS.get(path.stem, []):
        contact = decode((DEST / (name + ".mp3")).read_bytes())
        offset = round(delay * RATE)
        length = min(len(contact), int(RATE * max_length) - offset)
        clip.extend([0.0] * max(0, offset + length - len(clip)))
        mix = base_peak * weight / max(map(abs, contact))
        for i in range(length):
            clip[offset + i] += contact[i] * mix
    scale = 10 ** (peak_db / 20) / max(map(abs, clip))
    for i, sample in enumerate(clip):
        fade = min(1, i / (RATE * 0.001), (len(clip) - 1 - i) / (RATE * 0.024))
        clip[i] = sample * scale * fade
    subprocess.run(FFMPEG + ["-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "pipe:0",
                   "-codec:a", "libmp3lame", "-b:a", "128k", "-y", str(path)],
                   input=clip.tobytes(), check=True)


def main():
    missing = [name for name in CUES if not (DEST / (name + ".mp3")).is_file()]
    if not missing:
        print("All ten chess effects are present.")
        return
    key = os.environ.pop("ELEVENLABS_API_KEY", None)
    if not key or not shutil.which("ffmpeg"):
        sys.exit("Set ELEVENLABS_API_KEY and install ffmpeg before generating sounds.")
    DEST.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=DEST) as temp:
        for name in missing:
            seconds, max_length, peak_db, prompt = CUES[name]
            body = {"text": ROOM + prompt, "duration_seconds": seconds, "prompt_influence": 0.55,
                    "model_id": "eleven_text_to_sound_v2", "loop": False}
            request = Request(API, data=json.dumps(body).encode(), headers={
                "Content-Type": "application/json", "Accept": "audio/mpeg",
            })
            request.add_unredirected_header("xi-api-key", key)
            with urlopen(request, timeout=120) as response:
                encoded = response.read()
            clip = Path(temp) / (name + ".mp3")
            master(encoded, clip, max_length, peak_db)
            clip.replace(DEST / clip.name)
            print("Generated", name, flush=True)


if __name__ == "__main__":
    try:
        main()
    except HTTPError as error:
        sys.exit(f"ElevenLabs returned HTTP {error.code}: {error.reason}")
