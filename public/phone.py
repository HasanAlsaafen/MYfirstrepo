"""Downloads a video, its audio, or a whole playlist on the iPhone, inside a-Shell mini.

Usage: python3 phone.py video|audio <link in URL-safe base64> [list]
The result is kept in Files > On My iPhone > a-Shell mini > Videos.
A playlist gets its own folder there; running it again continues where it stopped.
"""
import base64
import glob
import hashlib
import importlib
import json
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
LIST_LIMIT = 500
MIN_FREE = 300 * 1024 * 1024
PAUSE = 10  # seconds between playlist videos, so YouTube is not flooded
REFUSED = re.compile(r"not a bot|429|too many requests|rate.?limit", re.I)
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


def safe_name(text, fallback):
    # Only letters, digits, _ and -: names are also handed to a shell command.
    return re.sub(r"[^\w-]+", "_", text or "").strip("_-")[:60] or fallback


def download(yt_dlp, mode, url, folder=OUT, prefix=""):
    work = os.path.join(BASE, "work", hashlib.md5((mode + url).encode()).hexdigest())
    os.makedirs(work, exist_ok=True)
    extract = {"postprocessors": [{"key": "FFmpegExtractAudio", "preferredcodec": "m4a"}]}
    # TikTok's "audio" is the song attached to the post, not what is heard in the video.
    own_sound = "ba[ext=m4a][format_id!=audio]/ba[ext=mp3][format_id!=audio]"
    attempts = {
        # H.264 + AAC is what Photos on the iPhone can store and play.
        "video": [
            ("bv*[vcodec^=avc1]+ba[ext=m4a]/b[vcodec~='^(avc|h264)']/b[ext=mp4]/bv*+ba/b", {}),
            ("b[ext=mp4]/b", {"fixup": "never"}),
        ],
        # The first two need no conversion, so they work even if ffmpeg does not.
        "audio": [
            (own_sound, {}),
            (own_sound, {"fixup": "never"}),
            ("ba[format_id!=audio]/b[ext=mp4]/b/ba", extract),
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

    name = prefix + safe_name(info.get("title"), "video")
    extension = os.path.splitext(result)[1]
    os.makedirs(folder, exist_ok=True)
    target = os.path.join(folder, name + extension)
    number = 2
    while os.path.exists(target):
        target = os.path.join(folder, f"{name}_{number}{extension}")
        number += 1
    shutil.move(result, target)
    shutil.rmtree(os.path.join(BASE, "work"), ignore_errors=True)
    return target


def explain_refusal():
    print("\nNOT NOW: YouTube is refusing downloads from this connection.")
    print("This is temporary. Wait a few hours before trying again.")
    print("If a VPN or iCloud Private Relay is on, turn it off.")


def read_list(yt_dlp, url):
    options = {
        "extract_flat": True, "playlistend": LIST_LIMIT, "quiet": True, "no_warnings": True,
        "logger": Quiet(), "cachedir": os.path.join(BASE, "cache"),
    }
    with yt_dlp.YoutubeDL(options) as ydl:
        info = ydl.extract_info(url, download=False)
        entries = [e for e in (info.get("entries") or []) if e and (e.get("url") or e.get("webpage_url"))]
    return info.get("title"), entries


def download_list(yt_dlp, mode, url):
    print("Reading the playlist...")
    try:
        title, entries = read_list(yt_dlp, url)
    except Exception as error:
        text = clean(error)
        if REFUSED.search(text):
            explain_refusal()
        elif re.search(r"private|does not exist|unviewable", text, re.I):
            print("\nFAILED: This playlist is private or was removed.")
            print("In YouTube, change it from Private to Unlisted, then try again.")
        else:
            print("\nFAILED:", text[:600])
            print("\nSend a screenshot of this page.")
        return
    if not entries:
        print("\nFAILED: No videos found. If the playlist is private, change it to Unlisted.")
        return

    folder = os.path.join(OUT, safe_name(title, "playlist"))
    record = os.path.join(BASE, "lists", hashlib.md5((mode + url).encode()).hexdigest() + ".json")
    os.makedirs(os.path.dirname(record), exist_ok=True)
    try:
        with open(record) as file:
            done = json.load(file)
    except (OSError, ValueError):
        done = {}

    total = len(entries)
    width = max(2, len(str(total)))
    new = kept = network = 0
    failed = []
    stopped = ""
    print(f"{total} videos in this playlist.")
    for number, entry in enumerate(entries, 1):
        link = entry.get("url") or entry.get("webpage_url")
        key = entry.get("id") or link
        name = entry.get("title") or "video"
        if key in done and os.path.exists(os.path.join(folder, done[key])):
            kept += 1
            continue
        if name in ("[Private video]", "[Deleted video]"):
            failed.append((number, name.strip("[]")))
            continue
        if shutil.disk_usage(HOME).free < MIN_FREE:
            stopped = "The phone is almost full. Free some space"
            break
        print(f"\n[{number}/{total}] {name[:60]}")
        try:
            target = download(yt_dlp, mode, link, folder, f"{number:0{width}d}_")
        except Exception as error:
            text = clean(error)
            if REFUSED.search(text):
                stopped = "YouTube is refusing this connection for now. Wait a few hours"
                break
            if re.search(r"resolve|timed out|network|connection|unreachable", text, re.I):
                network += 1
                if network == 2:
                    stopped = "The internet connection was lost. Reconnect"
                    break
            print("Skipped:", text[:160])
            failed.append((number, text[:80]))
            continue
        network = 0
        new += 1
        done[key] = os.path.basename(target)
        with open(record + ".tmp", "w") as file:
            json.dump(done, file)
        os.replace(record + ".tmp", record)
        if number < total:
            time.sleep(PAUSE)

    if kept:
        print(f"\n{kept} were already saved.")
    if failed:
        print(f"\n{len(failed)} could not be downloaded:")
        for number, reason in failed[:8]:
            print(f"  {number}: {reason}")
    if stopped:
        print(f"\nSTOPPED after {new} new files. {stopped}, then press the same button to continue.")
    else:
        print(f"\nDONE: {new} new files.")
    print(f"Saved in: Files > On My iPhone > {APP} > Videos > {os.path.basename(folder)}")


def main():
    mode = sys.argv[1]
    encoded = sys.argv[2]
    whole_list = sys.argv[3:4] == ["list"]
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

    if whole_list:
        download_list(yt_dlp, mode, url)
        return

    print("Looking for the video...")
    try:
        target = download(yt_dlp, mode, url)
    except Exception as error:
        if REFUSED.search(clean(error)):
            explain_refusal()
            return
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
