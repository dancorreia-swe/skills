#!/usr/bin/env python3
"""Watch a motion clip as frames: a catalog key, or a path to a screen recording.

  python3 -I clip.py transaction_list                 # download, list the motion bursts, one sheet per burst
  python3 -I clip.py "/path/CleanShot 2026….mp4"      # the same for a user's recording
  python3 -I clip.py <key|path> --from 2.1 --to 2.8   # every frame range you choose, evenly sampled

Needs ffmpeg. Writes to $TMPDIR/khagwal-clips (or --out). Read the printed .png files.
"""
import argparse, os, re, subprocess, sys, tempfile, urllib.request

BASE = "https://khagwal.com/interactions/static/video/%s.mp4"
SMALL = 120  # px, the size frames are compared at
FPS = 60


def run(*args):
    return subprocess.run(args, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout


def fetch(src, out):
    if os.path.exists(src):
        return os.path.abspath(src), re.sub(r"\W+", "_", os.path.splitext(os.path.basename(src))[0])
    if not re.fullmatch(r"[a-z0-9_]+", src):
        sys.exit(f"no such file, and not a catalog key: {src}")
    path = os.path.join(out, src + ".mp4")
    if not os.path.exists(path):
        req = urllib.request.Request(BASE % src, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        with open(path, "wb") as f:
            f.write(data)
    return path, src


def activity(path):
    """Per frame, how many of the small pixels changed since the one before (0..1)."""
    raw = run("ffmpeg", "-v", "error", "-i", path, "-vf", f"fps={FPS},scale={SMALL}:{SMALL},format=gray", "-f", "rawvideo", "-")
    n = SMALL * SMALL
    frames = [raw[i : i + n] for i in range(0, len(raw) - n + 1, n)]
    return [0.0] + [sum(1 for a, b in zip(p, q) if abs(a - b) > 5) / n for p, q in zip(frames, frames[1:])]


def bursts(act, floor, gap):
    """Runs of moving frames; a pause shorter than `gap` frames stays in the run."""
    out, start, last = [], None, None
    for i, a in enumerate(act):
        if a > floor:
            start = i if start is None else start
            last = i
        elif start is not None and i - last > gap:
            out.append((start, last))
            start = None
    if start is not None:
        out.append((start, last))
    return [(s, e) for s, e in out if e - s >= 4]


def sheet(path, a, b, dest, cells, width):
    b = max(b, a + 1 / FPS)
    rate = min(FPS, cells / (b - a))
    cols = min(4, cells)
    run("ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", path,
        "-vf", f"fps={rate:.3f},scale={width}:-2,tile={cols}x{-(-cells // cols)}:padding=4:color=red", "-frames:v", "1", dest)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("src")
    p.add_argument("--from", dest="a", type=float)
    p.add_argument("--to", dest="b", type=float)
    p.add_argument("--cells", type=int, default=12)
    p.add_argument("--width", type=int, default=300, help="px per frame")
    p.add_argument("--floor", type=float, default=0.006, help="share of pixels that must change; raise it if the cursor counts as motion")
    p.add_argument("--gap", type=int, default=5, help="still frames that end a burst")
    p.add_argument("--out", default=os.path.join(tempfile.gettempdir(), "khagwal-clips"))
    o = p.parse_args()
    os.makedirs(o.out, exist_ok=True)
    path, name = fetch(o.src, o.out)
    if o.a is not None or o.b is not None:
        a = o.a or 0.0
        b = o.b if o.b is not None else a + 0.6
        dest = os.path.join(o.out, f"{name}_{a:.2f}-{b:.2f}.png")
        sheet(path, a, b, dest, o.cells, o.width)
        print(dest)
        return
    act = activity(path)
    found = bursts(act, o.floor, o.gap)
    print(f"{path}: {len(act) / FPS:.1f}s, {len(found)} bursts (frames left to right, top to bottom)")
    for i, (s, e) in enumerate(found, 1):
        a, b = max(0, s - 2) / FPS, (e + 2) / FPS
        dest = os.path.join(o.out, f"{name}_{i}.png")
        sheet(path, a, b, dest, o.cells, o.width)
        half = sum(act[s : e + 1]) / 2
        mid, acc = s, 0.0
        while mid < e and acc < half:
            acc += act[mid]
            mid += 1
        print(f"  {i}. {s / FPS:5.2f}s → {e / FPS:5.2f}s  {(e - s + 1) * 1000 / FPS:4.0f} ms  half the change by {(mid - s) * 1000 / FPS:.0f} ms  {dest}")


main()
