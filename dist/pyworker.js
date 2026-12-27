// يشغّل حلول Python داخل Worker معزول. app.js ينهيه إذا تجاوز الزمن المسموح.
const BASE = new URL('py/0.26.4/', self.location.href).href;
importScripts(BASE + 'pyodide.js');
const HARNESS = `
import ast, json, sys, traceback

class Node:
    def __init__(self, v=0, l=None, r=None):
        self.v, self.l, self.r = v, l, r
    def __repr__(self):
        return f"Node({self.v!r}, {self.l!r}, {self.r!r})"

_PRE = """
from typing import *
import bisect, collections, functools, heapq, itertools, math
from collections import Counter, OrderedDict, defaultdict, deque
from functools import cache, lru_cache
from heapq import heapify, heappop, heappush
from bisect import bisect_left, bisect_right
from itertools import accumulate, combinations, permutations, product
from math import gcd, inf
"""

class _Out:
    n = 0
    def write(self, s):
        # حد للمخرجات حتى لا تملأ الطباعة داخل حلقة ذاكرة الهاتف
        if self.n < 6000: _send(json.dumps({"log": s[:6000 - self.n]}))
        self.n += len(s)
        return len(s)
    def flush(self): pass

def _val(x):
    if isinstance(x, dict): return Node(x["v"], _val(x["l"]), _val(x["r"]))
    if isinstance(x, list): return [_val(i) for i in x]
    return x

def _same(a, b):
    if isinstance(a, (list, tuple)) and isinstance(b, list):
        return len(a) == len(b) and all(_same(i, j) for i, j in zip(a, b))
    return isinstance(a, bool) == isinstance(b, bool) and a == b

def _line(e):
    if isinstance(e, SyntaxError): return e.lineno
    at = [f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename == "solution.py"]
    return at[-1] if at else None

def _msg(e): return f"{type(e).__name__}: {e.msg if isinstance(e, SyntaxError) else e}"[:400]

def _run(code, fn, tests):
    env = {"__name__": "solution", "Node": Node}
    exec(_PRE, env)
    old = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = _Out()
    try:
        try: exec(compile(code, "solution.py", "exec"), env)
        except BaseException as e: return _send(json.dumps({"fail": _msg(e), "line": _line(e)}))
        f = env.get(fn)
        if not callable(f): return _send(json.dumps({"missing": True}))
        for i, t in enumerate(json.loads(tests)):
            *args, want = t
            r = {"i": i, "ok": False}
            try:
                got = f(*[_val(a) for a in args])
                r["ok"], r["got"] = _same(got, want), repr(got)[:400]
            except BaseException as e: r["error"], r["line"] = _msg(e), _line(e)
            _send(json.dumps({"r": r}))
        _send(json.dumps({"end": True}))
    finally: sys.stdout, sys.stderr = old
`;
const ready = loadPyodide({ indexURL: BASE }).then(py => {
  py.globals.set('_send', s => postMessage(JSON.parse(s)));
  py.runPython(HARNESS);
  postMessage({ ready: true });
  return py;
});
ready.catch(e => postMessage({ broken: String(e).slice(0, 200) }));
onmessage = async ({ data: { code, fn, tests } }) => { const py = await ready; postMessage({ started: true }); py.globals.get('_run')(code, fn, tests); };
