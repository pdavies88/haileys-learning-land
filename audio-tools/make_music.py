"""Composes the gentle background melody for the menu screens: assets/audio/music/meadow.m4a.

    .tts/venv/bin/python audio-tools/make_music.py

A slow lullaby in C major at 66 beats a minute: soft piano chords and a warm pad underneath, a
music-box melody on top, and four bars of chords only in the middle, so it never gets busy. It is
16 bars long (about a minute) and loops without a seam: notes still ringing at the end are folded
back onto the start. Everything is synthesised here, so there is nothing to license.
"""

from __future__ import annotations

import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "audio" / "music" / "meadow.m4a"
SR = 24000
BPM = 66
BEAT = 60 / BPM
BARS = 16

NAMES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def freq(note: str) -> float:
    """'A4' -> 440 Hz."""
    semis = NAMES[note[0]] + 12 * (int(note[1:]) + 1)
    return 440.0 * 2 ** ((semis - 69) / 12)


def piano(f: float, seconds: float = 3.0) -> np.ndarray:
    t = np.arange(int(SR * seconds)) / SR
    out = np.zeros_like(t)
    for k, amp in ((1, 1.0), (2, 0.4), (3, 0.18), (4, 0.08)):
        out += amp * np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (1.1 + 0.8 * k))
    return out * np.minimum(1, t / 0.006)


def music_box(f: float, seconds: float = 2.4) -> np.ndarray:
    """A soft music-box tine: a pure tone with a faint bright overtone and a long, gentle fade."""
    t = np.arange(int(SR * seconds)) / SR
    out = np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 6)
    return out * np.exp(-t * 1.5) * np.minimum(1, t / 0.004)


def pad(freqs: list[float], seconds: float) -> np.ndarray:
    """A warm held chord that swells in and out, for the bed under everything."""
    t = np.arange(int(SR * seconds)) / SR
    out = sum(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t) for f in freqs)
    swell = np.sin(np.pi * np.clip(t / seconds, 0, 1)) ** 2
    return out * swell


CHORDS = {
    "C": ["C3", "G3", "E4"],
    "Am": ["A2", "E3", "C4"],
    "F": ["F2", "C3", "A3"],
    "G": ["G2", "D3", "B3"],
    "Dm": ["D3", "A3", "F4"],
}
# One chord a bar (two in bar 7 and bar 15).
PROGRESSION = ["C", "Am", "F", "G", "C", "Am", ("Dm", "G"), "C"] * 2

# The melody: (bar, beat, note, beats it lasts). Bars 9 to 12 are chords only.
MELODY = [
    (0, 0, "E5", 1), (0, 1, "G5", 1), (0, 2, "E5", 2),
    (1, 0, "C5", 1), (1, 1, "E5", 1), (1, 2, "A4", 2),
    (2, 0, "C5", 1), (2, 1, "A4", 1), (2, 2, "C5", 1), (2, 3, "D5", 1),
    (3, 0, "D5", 1), (3, 1, "B4", 1), (3, 2, "G4", 2),
    (4, 0, "E5", 1), (4, 1, "G5", 1), (4, 2, "C6", 2),
    (5, 0, "A5", 1), (5, 1, "G5", 1), (5, 2, "E5", 2),
    (6, 0, "F5", 1), (6, 1, "E5", 1), (6, 2, "D5", 1), (6, 3, "B4", 1),
    (7, 0, "C5", 4),
    # Bars 9 to 12: a few far-apart bells over the chords.
    (8, 2, "G5", 2), (10, 2, "A5", 2),
    (12, 0, "E5", 1), (12, 1, "G5", 1), (12, 2, "C6", 2),
    (13, 0, "A5", 1), (13, 1, "G5", 1), (13, 2, "E5", 2),
    (14, 0, "F5", 1), (14, 1, "E5", 1), (14, 2, "D5", 1), (14, 3, "B4", 1),
    (15, 0, "C5", 4),
]


def place(buf: np.ndarray, at_seconds: float, sound: np.ndarray) -> None:
    """Adds a sound at a time; anything past the end wraps to the start, so the loop is seamless."""
    start = int(at_seconds * SR)
    idx = (np.arange(len(sound)) + start) % len(buf)
    np.add.at(buf, idx, sound)


def main() -> None:
    length = int(BARS * 4 * BEAT * SR)
    chords = np.zeros(length)
    bed = np.zeros(length)
    tune = np.zeros(length)
    for bar, chord in enumerate(PROGRESSION):
        halves = chord if isinstance(chord, tuple) else (chord, chord)
        for half, name in enumerate(halves):
            notes = [freq(n) for n in CHORDS[name]]
            for beat in (0, 1, 2, 3)[half * 2 : half * 2 + 2]:
                # A gentle broken chord: low note on the beat, the others on the off-beats.
                at = (bar * 4 + beat) * BEAT
                place(chords, at, piano(notes[0]) * 0.55)
                place(chords, at + BEAT / 2, piano(notes[1 + beat % 2]) * 0.35)
            # The pad holds the whole bar, or each half when the bar has two chords.
            if isinstance(chord, tuple):
                place(bed, (bar * 4 + half * 2) * BEAT, pad(notes, BEAT * 2 + 1.0) * 0.05)
            elif half == 0:
                place(bed, bar * 4 * BEAT, pad(notes, BEAT * 4 + 1.0) * 0.05)
    for bar, beat, note, beats in MELODY:
        place(tune, (bar * 4 + beat) * BEAT, music_box(freq(note), max(2.0, beats * BEAT + 1.2)) * 0.5)
    mix = chords * 0.6 + bed + tune
    # A touch of warmth: roll off the brightest top end with a gentle moving average.
    mix = np.convolve(mix, np.ones(3) / 3, mode="same")
    mix = mix / (np.max(np.abs(mix)) + 1e-9) * 10 ** (-3 / 20)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "music.wav"
        sf.write(wav, mix.astype(np.float32), SR, subtype="PCM_16")
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "64000", str(wav), str(OUT)], check=True)
    print(f"wrote {OUT.relative_to(ROOT)} ({length / SR:.1f}s)")


if __name__ == "__main__":
    main()
