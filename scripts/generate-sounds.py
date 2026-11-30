"""Make the two board cues from a single ElevenLabs wooden tap. Editing requires ffmpeg."""

from array import array
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import json
import os
import subprocess
import sys
import wave


DEST = Path(__file__).resolve().parents[1] / "src/audio"
RATE = 24000
API = "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128"
PROMPT = "One felt-bottomed boxwood chess pawn placed on a walnut chessboard. A single close, dry wooden tap with a rounded attack and a very short decay. Quiet studio."


def request_tap():
    key = os.environ.pop("ELEVENLABS_API_KEY", None)
    if not key:
        sys.exit("Set ELEVENLABS_API_KEY to generate a new move recording.")
    body = {"text": PROMPT, "duration_seconds": 0.6, "prompt_influence": 0.55,
            "model_id": "eleven_text_to_sound_v2", "loop": False}
    request = Request(API, data=json.dumps(body).encode(), headers={"Content-Type": "application/json",
                      "Accept": "audio/mpeg"})
    request.add_unredirected_header("xi-api-key", key)
    with urlopen(request, timeout=120) as response:
        return response.read()


def cut_hit(encoded, path, filters, seconds, peak_db):
    result = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", "pipe:0", "-af", filters,
                             "-ac", "1", "-ar", str(RATE), "-f", "f32le", "pipe:1"],
                            input=encoded, capture_output=True, check=True)
    samples = array("f", result.stdout)
    peak = max(map(abs, samples), default=0)
    if peak < 0.001:
        raise ValueError("Silent recording")
    onset = next(i for i, value in enumerate(samples) if abs(value) >= peak * 0.07)
    start = max(0, onset - round(RATE * 0.001))
    hit = samples[start:start + round(RATE * seconds)]
    scale = 32767 * 10 ** (peak_db / 20) / max(map(abs, hit))
    pcm = array("h")
    for i, value in enumerate(hit):
        fade = min(1, i / (RATE * 0.001), (len(hit) - 1 - i) / (RATE * 0.018))
        pcm.append(round(value * scale * fade))
    if sys.byteorder != "little":
        pcm.byteswap()
    with wave.open(str(path), "wb") as output:
        output.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        output.writeframes(pcm.tobytes())


def main():
    DEST.mkdir(exist_ok=True)
    move = DEST / "move.wav"
    capture = DEST / "capture.wav"
    with TemporaryDirectory(dir=DEST) as temp:
        if not move.exists():
            raw = request_tap()
            edited = Path(temp) / move.name
            cut_hit(raw, edited, "highpass=f=100,lowpass=f=5500", 0.088, -8.5)
            edited.replace(move)
        if not capture.exists():
            # A firmer, brighter contact from the same hit, with one attack.
            edited = Path(temp) / capture.name
            cut_hit(move.read_bytes(), edited, "asetrate=29280,aresample=24000,treble=g=5:f=1700", 0.069, -6)
            edited.replace(capture)


if __name__ == "__main__":
    try:
        main()
    except HTTPError as error:
        sys.exit(f"ElevenLabs returned HTTP {error.code}: {error.reason}")
