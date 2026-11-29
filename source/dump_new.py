# -*- coding: utf-8 -*-
"""按类型/题号区间打印新增题，供逐题校验。用法: python dump_new.py single 389 430 [--opts]"""
import json
import sys
from pathlib import Path

ROOT = Path(r"D:\6  题库")
new = json.loads((ROOT / "题库1-new.json").read_text(encoding="utf-8"))
subs = {}
for t, f in [("single", "single.tsv"), ("multiple", "multi.tsv"),
             ("blank", "blank.tsv"), ("judge", "judge.tsv")]:
    p = ROOT / "答案" / f
    if p.exists():
        for ln in p.read_text(encoding="utf-8").splitlines()[1:]:
            parts = ln.split("\t")
            if parts and parts[0].strip():
                subs[parts[0].strip()] = parts[1].strip()
p1 = ROOT / "答案1" / "single.tsv"
if p1.exists():
    for ln in p1.read_text(encoding="utf-8").splitlines()[1:]:
        parts = ln.split("\t")
        if parts and parts[0].strip():
            subs[parts[0].strip()] = parts[1].strip()

t = sys.argv[1]
a = int(sys.argv[2]) if len(sys.argv) > 2 else 0
b = int(sys.argv[3]) if len(sys.argv) > 3 else 10 ** 9
qs = [q for q in new if q["type"] == t and a <= q["no"] <= b]
for q in qs:
    print("[%s] %s" % (q["id"], q["stem"]))
    if q["type"] in ("single", "multiple"):
        print("    " + "  ".join("%s.%s" % (o["label"], o["text"]) for o in q["options"]))
    print("    -> 已有答案: %s" % subs.get(q["id"], "(无)"))
print("--- %d 题 ---" % len(qs))
