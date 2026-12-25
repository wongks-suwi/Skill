"""Puts feeling into a spoken line: bigger melody, higher or lower, faster or slower, a lift at the end, a tremble.
Works on any wav, keeps the speaker's own voice colour and the Thai tones (needs: pip install pyworld)."""
import numpy as np
import pyworld as pw

#            semitones up, melody size, pace, lift at the end (semitones), tremble (semitones), energy
MOODS = {
    "calm": (0, 1.0, 1.0, 0, 0, 0),
    "shock": (4.5, 1.65, 1.18, 2.0, .35, .35),    # "Uncle! The computer is cooking!"
    "panic": (4.0, 1.55, 1.24, 1.0, .6, .35),
    "excited": (3.5, 1.7, 1.12, 2.5, 0, .3),
    "curious": (1.5, 1.4, 1.04, 2.5, 0, .1),
    "sad": (-1.5, .75, .88, -1.5, .1, -.1),
}


def feel(wav, rate, mood):
    up, size, pace, lift, shake, energy = MOODS[mood]
    x = np.asarray(wav, dtype=np.float64)
    f0, t = pw.harvest(x, rate, f0_floor=90, f0_ceil=600)
    sp, ap = pw.cheaptrick(x, f0, t, rate), pw.d4c(x, f0, t, rate)
    on = f0 > 0
    if on.sum() < 5:
        return x
    mid, n = np.exp(np.log(f0[on]).mean()), len(f0)
    semi = np.zeros(n)
    semi[on] = np.clip(12 * np.log2(f0[on] / mid) * size, -11, 11)
    k = np.linspace(0, 1, n)
    semi += up + lift * np.clip((k - .6) / .4, 0, 1) ** 1.5 + shake * np.sin(2 * np.pi * 6.5 * t)
    new = np.where(on, np.clip(mid * 2 ** (semi / 12), 80, 620), 0)
    if energy:  # a raised voice is brighter: more of the upper partials, not only louder
        hz = np.linspace(0, rate / 2, sp.shape[1])
        sp = sp * (10 ** (energy * 12 * np.clip((hz - 900) / 3000, 0, 1) / 10))[None, :]
    y = pw.synthesize(new, sp, ap, rate, frame_period=5.0 / pace)
    return y / max(1e-6, np.abs(y).max()) * .9
