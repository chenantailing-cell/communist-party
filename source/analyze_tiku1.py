# -*- coding: utf-8 -*-
"""题库1 新增题分析：与已答题库/线上套题做相似度对照，输出候选答案参考与内部重复组。"""
import json
import re
import sys
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(r"D:\6  题库")
SITE = ROOT / "site"
WORK = ROOT / "校验-题库1"

TYPE_KEY = {"单选题": "single", "多选题": "multiple", "填空题": "blank", "判断题": "judge"}
TAG = {"single": "s", "multiple": "m", "blank": "b", "judge": "j"}


def norm(s):
    return re.sub(r"[\s\W_]+", "", s or "")


def load_answers(path):
    out = {}
    if not path.exists():
        return out
    lines = path.read_text(encoding="utf-8").splitlines()
    for ln in lines[1:]:
        parts = ln.split("\t")
        if len(parts) >= 2 and parts[0].strip():
            out[parts[0].strip()] = {"answer": parts[1].strip(),
                                     "basis": parts[2].strip() if len(parts) > 2 else "",
                                     "note": parts[3].strip() if len(parts) > 3 else ""}
    return out


def main():
    src = json.loads((ROOT / "题库1-src.json").read_text(encoding="utf-8"))
    new = json.loads((ROOT / "题库1-new.json").read_text(encoding="utf-8"))
    old = json.loads((ROOT / "题库-src.json").read_text(encoding="utf-8"))
    ans = {}
    for t, f in [("single", "single.tsv"), ("multiple", "multi.tsv"),
                 ("blank", "blank.tsv"), ("judge", "judge.tsv")]:
        ans.update(load_answers(ROOT / "答案" / f))
    ans.update(load_answers(ROOT / "答案1" / "single.tsv"))

    oldmap = {q["id"]: q for q in old}
    refs = []  # (normstem, answer, source, id, stem)
    for q in old:
        a = ans.get(q["id"])
        if a:
            refs.append((norm(q["stem"]), a["answer"], "old", q["id"], q["stem"]))

    site = []
    for name in json.loads((SITE / "data/manifest.json").read_text(encoding="utf-8"))["sets"]:
        d = json.loads((SITE / "data/sets" / name).read_text(encoding="utf-8"))
        for q in d["questions"]:
            site.append((norm(q["stem"]), q.get("answer", ""), name, q.get("id", ""), q["stem"]))
    refs.extend(site)

    report = {"counts": {}, "best": [], "dup_groups": [], "no_ref": []}
    report["counts"] = dict(Counter(q["type"] for q in new))

    best_rows = []
    for q in new:
        n = norm(q["stem"])
        scored = []
        for rn, ra, rsrc, rid, rst in refs:
            if abs(len(rn) - len(n)) > max(6, len(n) * 0.35):
                continue
            ratio = SequenceMatcher(None, n, rn).ratio()
            if ratio >= 0.72:
                scored.append((ratio, ra, rsrc, rid, rst))
        scored.sort(reverse=True)
        top = scored[:3]
        best_rows.append({"id": q["id"], "type": q["type"], "no": q["no"],
                          "stem": q["stem"], "options": q["options"],
                          "top": [{"ratio": round(s[0], 3), "answer": s[1], "src": s[2],
                                   "ref": s[3], "stem": s[4]} for s in top]})
    report["best"] = best_rows

    # 内部重复（阈值 0.88，且同类型）
    used = set()
    for i, q in enumerate(new):
        if i in used:
            continue
        gi = [i]
        n = norm(q["stem"])
        for j in range(i + 1, len(new)):
            if j in used:
                continue
            if new[j]["type"] != q["type"]:
                continue
            rj = norm(new[j]["stem"])
            if abs(len(rj) - len(n)) > max(6, len(n) * 0.3):
                continue
            if SequenceMatcher(None, n, rj).ratio() >= 0.86:
                gi.append(j)
                used.add(j)
        if len(gi) > 1:
            report["dup_groups"].append([new[k]["id"] for k in gi])

    WORK.mkdir(parents=True, exist_ok=True)
    (WORK / "analysis.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")

    strong = [b for b in best_rows if b["top"] and b["top"][0]["ratio"] >= 0.88]
    medium = [b for b in best_rows if b["top"] and 0.72 <= b["top"][0]["ratio"] < 0.88]
    print("新增", len(new), report["counts"])
    print("强参考(>=0.88):", len(strong), " 弱参考(0.72-0.88):", len(medium),
          " 无参考:", len(best_rows) - len(strong) - len(medium))
    print("内部重复组:", len(report["dup_groups"]))
    for g in report["dup_groups"]:
        print("  ", g)


if __name__ == "__main__":
    sys.exit(main())
