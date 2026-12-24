"""Cuts Arsen's sounds out of "Weapon Master 5": his cutscene into client/src/audio/arsen.mp3, his moves into arsen-moves.mp3 and cuts.ts.

    python scripts/arsen_sound.py <the clip as .mp4>        needs numpy, scipy and ffmpeg

MOVES says which moment of the clip belongs to which move. The music under it is filtered down (it holds its notes, a blow doesn't), and every
piece is made equally loud. They lie one after the other in one file; cuts.ts is written along with it and says where each of them starts.

FILM says which seconds of the clip go where; `at` is the clock scenes/arsen.ts is drawn to. A piece can overlap the one before it by a few
hundredths. Between them, where a new weapon is shown, STINGS adds a ring of steel at its own pitch over a low thud.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import median_filter
from scipy.signal import butter, istft, sosfilt, stft

RATE = 44100
OUT = Path(__file__).parent.parent / 'client' / 'src' / 'audio'
#        from    to     at     gain
FILM = [(12.40, 16.36, 0.00, 1.00),   # quiet, then the longsword
        (17.20, 19.34, 4.48, 0.95),   # daggers
        (21.43, 23.55, 7.16, 1.00),   # chain sticks
        (34.50, 36.46, 9.73, 1.00),   # motorbike
        (40.55, 42.90, 12.25, 1.35),  # long gun
        (53.60, 55.86, 15.13, 1.00),  # scythe
        (85.84, 89.12, 17.37, 1.15),  # katana
        (176.45, 181.06, 20.61, 1.05),  # greatsword
        (243.40, 246.40, 25.21, 1.10)]  # and quiet again
STINGS = [(3.90, 740), (6.58, 980), (9.23, 330), (11.65, 440), (14.55, 620)]
#  what the simulation reports, and the move:   from, for how long, and how much of the bass stays
MOVES = {'hit a1': (100.19, 0.42, 0.7),    # a long blade, high and clean
         'hit a2': (18.415, 0.26, 0.8),     # two short ones
         'hit a3': (151.555, 0.42, 1),      # the trident
         'hit a4': (55.092, 0.5, 1),       # the scythe
         'hit up': (69.955, 0.3, 0.9),     # claws
         'hit low': (107.318, 0.38, 1),        # the half moon
         'hit rush': (228.935, 0.55, 1.2),  # something heavy on wheels
         'hit air': (145.575, 0.2, 0.9),
         'hit dive': (15.255, 0.62, 1),     # the longsword rings on
         'hit m1': (65.032, 0.38, 1),
         'hit m2t': (72.765, 0.75, 1.1),
         'hit m3': (221.26, 0.7, 1.1),
         'hit m4': (178.725, 0.85, 1.2),
         'attack rush': (77.3, 0.62, 1.1),  # the engine
         'attack air': (94.435, 0.4, 1),    # two shots
         'attack m1': (66.55, 0.5, 1),
         'attack m3': (40.55, 0.42, 1),     # it loads
         'attack m4': (176.525, 0.6, 1),
         'attack ult': (12.55, 0.86, 1),    # steel comes out of the ground
         'shoot': (41.815, 0.85, 1.2),
         'grab m2t': (21.507, 0.4, 1)}
LAYERS = [(176.52, 177.10, 13.39, 0.55), (40.20, 40.62, 9.23, 0.5)]  # more weight for the shot, and an engine that starts


def clip(path: str) -> np.ndarray:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vn', '-ac', '2', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)


def piece(x: np.ndarray, a: float, b: float, fade_in=0.012, fade_out=0.05) -> np.ndarray:
    s = x[int(a * RATE):int(b * RATE)].copy()
    for n, side in ((int(fade_in * RATE), 1), (int(fade_out * RATE), -1)):
        s[::side][:n] *= np.linspace(0, 1, n)[:, None] ** 0.7
    return s


def sting(pitch: float) -> np.ndarray:
    """Steel: tones that don't fit together, each dying at its own speed, over a thud."""
    t = np.arange(int(0.9 * RATE)) / RATE
    ring = sum(g * np.sin(2 * np.pi * pitch * m * t + m) * np.exp(-t * d) for m, g, d in ((1, 0.5, 5), (2.76, 0.4, 6), (5.4, 0.35, 8), (8.93, 0.25, 11), (13.3, 0.16, 15)))
    thud = np.sin(2 * np.pi * (46 * t + 34 * (1 - np.exp(-t * 26)) / 26 * 2)) * np.exp(-t * 7)
    air = sosfilt(butter(2, [2500, 9000], 'band', fs=RATE, output='sos'), np.random.default_rng(3).normal(size=len(t))) * np.exp(-t * 24)
    s = 0.17 * ring * np.minimum(1, t / 0.002) + 0.5 * thud + 0.35 * air
    return np.stack([s, s], 1)


def add(y: np.ndarray, s: np.ndarray, at: float, gain: float) -> None:
    i = int(at * RATE)
    y[i:i + len(s)] += gain * s[:len(y) - i]


def save(y: np.ndarray, name: str, rate: int, loud: float) -> None:
    y = np.tanh(y * loud) if loud else y
    raw = (np.clip(y, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', str(y.shape[1]), '-i', '-', '-map_metadata', '-1', '-b:a', f'{rate}k', str(OUT / name)], input=raw, check=True)


def film(x: np.ndarray) -> None:
    end = FILM[-1][2] + FILM[-1][1] - FILM[-1][0]
    y = np.zeros((int(end * RATE), 2))
    for a, b, at, gain in FILM:
        add(y, piece(x, a, b), at, gain)
    for at, pitch in STINGS:
        add(y, sting(pitch), at, 0.62)
        add(y, piece(x, 244.6, 245.5, 0.05, 0.3), at, 0.9)  # the room, so it is never empty
    for a, b, at, gain in LAYERS:
        add(y, piece(x, a, b, 0.005, 0.3), at, gain)
    y[:int(0.25 * RATE)] *= np.linspace(0, 1, int(0.25 * RATE))[:, None]
    n = int(1.1 * RATE)
    y[-n:] *= np.linspace(1, 0, n)[:, None]
    save(y, 'arsen.mp3', 128, 0.5)


def blow(x: np.ndarray, at: float, long: float, bass: float) -> np.ndarray:
    """One hit without most of its music: what stands still over 0.35 s is a note, what is spread over all pitches at once is a blow."""
    a = int((at - 1.2) * RATE)
    s = x[max(0, a):a + int((2.4 + long) * RATE)].mean(1)
    _, _, z = stft(s, RATE, nperseg=2048, noverlap=1536)
    m = np.abs(z)
    held, struck = median_filter(m, (1, 31)) ** 2, median_filter(m, (17, 1)) ** 2
    _, y = istft(z * (0.22 + 0.78 * struck / (struck + held + 1e-9)), RATE, nperseg=2048, noverlap=1536)
    y = y[int(1.2 * RATE):int((1.2 + long) * RATE)]
    y = sosfilt(butter(2, 70, 'high', fs=RATE, output='sos'), y) + (bass - 1) * sosfilt(butter(2, 180, 'low', fs=RATE, output='sos'), y)
    t = np.arange(len(y)) / RATE
    y *= np.minimum(1, t / 0.002) * np.minimum(1, (long - t) / (0.45 * long)) ** 1.5
    n = int(0.05 * RATE)
    loudest = np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'same').max())
    return np.tanh(y * 0.34 / loudest * 1.25) / np.tanh(1.25)


def moves(x: np.ndarray) -> None:
    gap, y, table = np.zeros(int(0.15 * RATE)), [np.zeros(int(0.15 * RATE))], []
    for name, (at, long, bass) in MOVES.items():
        table.append(f"  '{name}': [{sum(map(len, y)) / RATE:.3f}, {long}],")
        y += [blow(x, at, long, bass), gap]
    save(np.concatenate(y)[:, None], 'arsen-moves.mp3', 96, 0)
    (OUT / 'cuts.ts').write_text('// Written by scripts/arsen_sound.py. Where the sounds of his moves are in arsen-moves.mp3: when they start and how long they last.\nexport const CUTS: Record<string, [start: number, long: number]> = {\n' + '\n'.join(table) + '\n};\n', encoding='utf8', newline='\n')


video = clip(sys.argv[1])
film(video)
moves(video)
