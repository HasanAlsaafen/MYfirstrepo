"""Searches YouTube for server.js: one JSON request per line in, one JSON answer per line out.

It stays running, because starting yt-dlp for every search takes seconds on a small server.
"""
import json
import sys

import yt_dlp

PAGE = 20  # what YouTube itself sends at a time


class Silent:
    def debug(self, message): pass
    info = warning = error = debug


def open_youtube():
    return yt_dlp.YoutubeDL({"quiet": True, "logger": Silent(), "extract_flat": True, "cachedir": False, "socket_timeout": 10})


def search(youtube, words, page):
    last = page * PAGE
    youtube.params["playlist_items"] = f"{last - PAGE + 1}-{last}"
    found = youtube.extract_info(f"ytsearch{last}:{words}", download=False)
    entries = [entry for entry in found.get("entries") or [] if entry and entry.get("id")]
    return {
        "more": len(entries) == PAGE,
        "items": [
            {
                "id": entry["id"],
                "title": entry.get("title") or "",
                "channel": entry.get("channel") or entry.get("uploader") or "",
                "duration": entry.get("duration"),
                "views": entry.get("view_count"),
            }
            for entry in entries
            # Nothing to download yet in a live or upcoming stream.
            if entry.get("live_status") not in ("is_live", "is_upcoming")
        ],
    }


def main():
    youtube = open_youtube()
    print("ready", flush=True)
    for line in sys.stdin:
        request = json.loads(line)
        try:
            answer = search(youtube, request["words"], request["page"])
        except Exception as error:  # the page needs an answer whatever went wrong
            answer = {"error": str(error)[:300]}
            youtube = open_youtube()
        print(json.dumps({"id": request["id"], **answer}), flush=True)


if __name__ == "__main__":
    main()
