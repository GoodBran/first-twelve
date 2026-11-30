"""Cut the board cues from a real recording of chess pieces on a wooden board. Requires ffmpeg.

Source: "chess pieces.wav" by simone_ds, https://freesound.org/s/366065/ (CC0 1.0). The pieces are put
down with different force, so the medium put-downs become the move takes and the hardest one, a bright
crack with a fast decay, becomes the capture. All four come from one board and microphone, so they match.
"""

from array import array
from pathlib import Path
from urllib.request import Request, urlopen
import math
import subprocess
import sys
import wave


DEST = Path(__file__).resolve().parents[1] / "src/audio"
SOURCE = "https://cdn.freesound.org/previews/366/366065_6040409-hq.mp3"
RATE = 32000
# (file, approximate onset in seconds, length in seconds, loudness relative to the move takes in dB)
TAKES = [
    ("move-1.wav", 2.575, 0.13, 0),
    ("move-2.wav", 12.206, 0.13, 0),
    ("move-3.wav", 14.478, 0.13, 0),
    ("capture.wav", 18.720, 0.12, 2.5),
]
MOVE_RMS_DB = -20  # Loudness of the first 10 ms of a move take, as loud as the previous move cue.


def decode(encoded):
    result = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", "pipe:0", "-af", "highpass=f=70",
                             "-ac", "1", "-ar", str(RATE), "-f", "f32le", "pipe:1"],
                            input=encoded, capture_output=True, check=True)
    return array("f", result.stdout)


def cut(samples, at, seconds, gain_db):
    # Search 40 ms either side of the marked time for the attack, then start 1 ms before it.
    lo, hi = round((at - 0.04) * RATE), round((at + 0.04) * RATE)
    peak = max(abs(v) for v in samples[lo:hi])
    onset = next(i for i in range(lo, hi) if abs(samples[i]) >= peak * 0.07)
    start = onset - round(RATE * 0.001)
    hit = samples[start:start + round(RATE * seconds)]
    head = hit[:round(RATE * 0.01)]
    rms = math.sqrt(sum(v * v for v in head) / len(head))
    scale = 10 ** ((MOVE_RMS_DB + gain_db) / 20) / rms
    if max(map(abs, hit)) * scale > 0.89:
        sys.exit(f"Take at {at}s would clip; lower MOVE_RMS_DB.")
    tail = len(hit) * 0.55  # Fade the room tail out over the last 45%.
    pcm = array("h")
    for i, value in enumerate(hit):
        fade = min(1, i / (RATE * 0.001))
        if i > tail:
            fade *= math.cos((i - tail) / (len(hit) - tail) * math.pi / 2) ** 2
        pcm.append(round(value * scale * fade * 32767))
    if sys.byteorder != "little":
        pcm.byteswap()
    return pcm


def main():
    request = Request(SOURCE, headers={"User-Agent": "first-twelve-sound-script"})
    with urlopen(request, timeout=60) as response:
        samples = decode(response.read())
    DEST.mkdir(exist_ok=True)
    for name, at, seconds, gain_db in TAKES:
        with wave.open(str(DEST / name), "wb") as output:
            output.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            output.writeframes(cut(samples, at, seconds, gain_db).tobytes())
        print(f"Wrote {name}")


if __name__ == "__main__":
    main()
