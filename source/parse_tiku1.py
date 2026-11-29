# -*- coding: utf-8 -*-
"""解析 D:\\6  题库\\题库1\\题库.txt -> 题库1-src.json，并与线上已有 set 比对，产出新增题清单。"""
import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

SRC = Path(r"D:\6  题库\题库1\题库.txt")
OUT = Path(r"D:\6  题库\题库1-src.json")
SITE = Path(r"D:\6  题库\site")

SEC_RE = re.compile(r"^(单选题|多选题|填空题|判断题)（共\s*(\d+)\s*道）")
ITEM_RE = re.compile(r"^(\d{3})\.\s*(.*)$")
OPT_RE = re.compile(r"^([A-H])[.、]\s*(.*)$")
TYPE_KEY = {"单选题": "single", "多选题": "multiple", "填空题": "blank", "判断题": "judge"}


def norm(s):
    return re.sub(r"[\s\W_]+", "", s or "")


def parse():
    text = SRC.read_text(encoding="utf-8")
    cur_type, cur, out = None, None, []
    for raw in text.splitlines():
        line = raw.rstrip()
        if not line.strip():
            continue
        m = SEC_RE.match(line.strip())
        if m:
            if cur:
                out.append(cur)
            cur_type, cur = TYPE_KEY[m.group(1)], None
            continue
        m = ITEM_RE.match(line.strip())
        if m and cur_type:
            if cur:
                out.append(cur)
            cur = {"type": cur_type, "no": int(m.group(1)), "stem": m.group(2).strip(), "options": []}
            continue
        m = OPT_RE.match(line.strip())
        if m and cur is not None:
            cur["options"].append({"label": m.group(1), "text": m.group(2).strip()})
            continue
        if cur is not None:
            if cur["options"]:
                cur["options"][-1]["text"] += " " + line.strip()
            else:
                cur["stem"] += " " + line.strip()
    if cur:
        out.append(cur)
    for i, q in enumerate(out, 1):
        q["id"] = "%s%03d" % ({"single": "s", "multiple": "m", "blank": "b", "judge": "j"}[q["type"]], q["no"])
        q["seq"] = i
    return out


def main():
    qs = parse()
    from collections import Counter
    print("total", len(qs), dict(Counter(q["type"] for q in qs)))

    existing = []
    mf = json.loads((SITE / "data/manifest.json").read_text(encoding="utf-8"))
    for name in mf["sets"]:
        d = json.loads((SITE / "data/sets" / name).read_text(encoding="utf-8"))
        for q in d["questions"]:
            existing.append((norm(q["stem"]), name, q["no"]))
    print("线上已有", len(existing))

    ex_norm = [e[0] for e in existing]
    new, old = [], []
    for q in qs:
        n = norm(q["stem"])
        hit = None
        for i, e in enumerate(ex_norm):
            if SequenceMatcher(None, n, e).ratio() >= 0.86:
                hit = existing[i]
                break
        if hit:
            old.append((q["id"], q["stem"][:30], hit[1], hit[2]))
        else:
            new.append(q)

    OUT.write_text(json.dumps(qs, ensure_ascii=False, indent=1), encoding="utf-8")
    (Path(r"D:\6  题库\题库1-new.json")).write_text(json.dumps(new, ensure_ascii=False, indent=1), encoding="utf-8")
    print("与线上重复", len(old), "新增", len(new), dict(Counter(q["type"] for q in new)))
    print("新增样例:")
    for q in new[:5]:
        print(" ", q["id"], q["stem"][:50])


if __name__ == "__main__":
    sys.exit(main())
