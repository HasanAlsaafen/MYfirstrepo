"""Downloads one video or its audio on the iPhone, inside a-Shell mini.

Usage: python3 phone.py video|audio <link in URL-safe base64>
The result is kept in Files > On My iPhone > a-Shell mini > Videos.
"""
import base64
import glob
import hashlib
import importlib
import os
import re
import shutil
import subprocess
import sys
import time

HOME = os.environ["HOME"]
DOCS = os.path.join(HOME, "Documents")
OUT = os.path.join(DOCS, "Videos")
BASE = os.path.join(HOME, "Library", "video-downloader")
LIB = os.path.join(BASE, "lib")
PACKAGES = ["yt-dlp", "yt-dlp-ejs", "yt-dlp-apple-webkit-jsi", "certifi", "requests", "mutagen"]
MAX_AGE_DAYS = 14
APP = os.environ.get("APPNAME") or "a-Shell mini"


def add_paths():
    # Our own copy first, then the one SW-DLT may already have installed.
    others = sorted(glob.glob(os.path.join(DOCS, "SW-DLT", "SW-DLT-ENV", "lib", "python3*", "site-packages")))
    for path in [LIB, *others]:
        if path in sys.path:
            sys.path.remove(path)
    sys.path[:0] = [p for p in [LIB, *others] if os.path.isdir(p)]
    importlib.invalidate_caches()


def load():
    add_paths()
    try:
        return importlib.import_module("yt_dlp")
    except ImportError:
        return None


def install():
    os.makedirs(BASE, exist_ok=True)
    fresh = LIB + ".new"
    shutil.rmtree(fresh, ignore_errors=True)
    args = ["install", "-q", "--disable-pip-version-check", "--no-warn-script-location",
            "--upgrade", "--target", fresh, *PACKAGES]
    ready = lambda: os.path.isdir(os.path.join(fresh, "yt_dlp"))
    try:
        subprocess.run(["python3", "-m", "pip", *args], check=False)
    except Exception as error:
        print(error)
    if not ready():
        try:
            from pip._internal.cli.main import main as pip_main
            pip_main(args)
        except (Exception, SystemExit) as error:
            print(error)
    if not ready():
        return False
    shutil.rmtree(LIB, ignore_errors=True)
    os.rename(fresh, LIB)
    # a-Shell can keep modules loaded between runs: drop the old copy.
    for name in list(sys.modules):
        if name.split(".")[0] in ("yt_dlp", "yt_dlp_ejs", "yt_dlp_plugins"):
            del sys.modules[name]
    return True


def is_old(module):
    try:
        from yt_dlp.version import __version__
        released = time.mktime(time.strptime(".".join(__version__.split(".")[:3]), "%Y.%m.%d"))
    except Exception:
        return False
    stamp = os.path.join(BASE, "checked")
    last = os.path.getmtime(stamp) if os.path.exists(stamp) else 0
    limit = time.time() - MAX_AGE_DAYS * 86400
    return released < limit and last < limit


def mark_checked():
    os.makedirs(BASE, exist_ok=True)
    with open(os.path.join(BASE, "checked"), "w") as stamp:
        stamp.write(str(int(time.time())))


def clean(text):
    return re.sub(r"\x1b\[[0-9;]*m", "", str(text))


class Quiet:
    """Errors are reported once, at the end."""
    def debug(self, message): pass
    def info(self, message): pass
    def warning(self, message): pass
    def error(self, message): pass


def progress(state):
    if state["status"] == "downloading":
        print("\rDownloading " + clean(state.get("_percent_str", "")).strip() + "   ", end="", flush=True)
    elif state["status"] == "finished":
        print("\rDownloaded. Preparing the file...", flush=True)


def download(yt_dlp, mode, url):
    work = os.path.join(BASE, "work", hashlib.md5((mode + url).encode()).hexdigest())
    os.makedirs(work, exist_ok=True)
    extract = {"postprocessors": [{"key": "FFmpegExtractAudio", "preferredcodec": "m4a"}]}
    attempts = {
        # H.264 + AAC is what Photos on the iPhone can store and play.
        "video": [
            ("bv*[vcodec^=avc1]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b", {}),
            ("b[ext=mp4]/b", {"fixup": "never"}),
        ],
        # The first two need no conversion, so they work even if ffmpeg does not.
        "audio": [
            ("ba[ext=m4a]/ba[ext=mp3]", {}),
            ("ba[ext=m4a]/ba[ext=mp3]", {"fixup": "never"}),
            ("ba/b[ext=mp4]/b", extract),
        ],
    }[mode]
    for attempt, (wanted, extra) in enumerate(attempts):
        options = {
            "format": wanted,
            "noplaylist": True,
            "playlist_items": "1",
            "outtmpl": os.path.join(work, "file.%(ext)s"),
            "merge_output_format": "mp4",
            "quiet": True,
            "no_warnings": True,
            "noprogress": True,
            "logger": Quiet(),
            "progress_hooks": [progress],
            "cachedir": os.path.join(BASE, "cache"),
            **extra,
        }
        try:
            with yt_dlp.YoutubeDL(options) as ydl:
                info = ydl.extract_info(url, download=True)
            info = (list(info.get("entries") or []) or [info])[0]
            result = info["requested_downloads"][0]["filepath"]
            if not os.path.isfile(result):
                raise FileNotFoundError("The finished file is missing.")
            break
        except Exception as error:
            # Another format only helps with format, conversion or refused-file errors.
            fixable = re.search(r"requested format|ffmpeg|ffprobe|postprocess|convers|missing|403", clean(error), re.I)
            if attempt == len(attempts) - 1 or not fixable:
                raise
            print("\nTrying another way...")

    # Only letters, digits, _ and -: the name is also handed to a shell command.
    name = re.sub(r"[^\w-]+", "_", info.get("title") or "video").strip("_-")[:60] or "video"
    extension = os.path.splitext(result)[1]
    os.makedirs(OUT, exist_ok=True)
    target = os.path.join(OUT, name + extension)
    number = 2
    while os.path.exists(target):
        target = os.path.join(OUT, f"{name}_{number}{extension}")
        number += 1
    shutil.move(result, target)
    shutil.rmtree(os.path.join(BASE, "work"), ignore_errors=True)
    return target


def main():
    mode = sys.argv[1]
    encoded = sys.argv[2]
    url = base64.urlsafe_b64decode(encoded + "=" * (-len(encoded) % 4)).decode()
    if mode not in ("video", "audio") or not re.match(r"https?://", url):
        print("This link is not valid.")
        return
    print("Keep this app open until you see DONE.\n")

    yt_dlp = load()
    if yt_dlp is None or is_old(yt_dlp):
        print("Setting up (first time only, about a minute)...")
        installed = install()
        mark_checked()
        yt_dlp = load()
        if yt_dlp is None:
            print("\nSETUP FAILED. Send a screenshot of this page." if not installed else "\nSETUP INCOMPLETE. Try again.")
            return

    print("Looking for the video...")
    try:
        target = download(yt_dlp, mode, url)
    except Exception as error:
        print("\nFAILED:", clean(error)[:600])
        print("\nSend a screenshot of this page.")
        return

    print("\nDONE:", os.path.basename(target))
    print(f"Saved in: Files > On My iPhone > {APP} > Videos")
    try:
        # Opens the preview, where the share button can send it to Photos.
        os.chdir(OUT)
        subprocess.run(["view", os.path.basename(target)], check=False)
    except Exception:
        pass


main()
