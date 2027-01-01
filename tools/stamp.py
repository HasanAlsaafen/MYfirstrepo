#!/usr/bin/env python3
"""Writes the digest of the app's own files into sw.js. Run before every commit; with --check it only verifies."""
import hashlib, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
sw = root / 'sw.js'; text = sw.read_text()
names = re.findall(r"'([^']+)'", re.search(r"const SHELL = \[(.*?)\]", text).group(1))
digest = hashlib.sha256(b''.join((root / n).read_bytes() for n in names)).hexdigest()[:12]
new = re.sub(r"SUM = '[^']*'", f"SUM = '{digest}'", text, count=1)
if '--check' in sys.argv: sys.exit(0 if new == text else 'sw.js is not stamped: run tools/stamp.py')
sw.write_text(new); print(digest)
