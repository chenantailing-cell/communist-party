# -*- coding: utf-8 -*-
"""对 题库1-new.json 做结构校验 + 内部重复检测，输出报告。"""
import json
import re
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(r"D:\6  题库")
new = json.loads((ROOT / "题库1-new.json").read_text(encoding="utf-8"))
rep = []


def norm(s):
    return re.sub(r"[\s\W_]+", "", s or "")


issues = defaultdict(list)
for q in new:
    labels = [o["label"] for o in q["options"]]
    texts = [o["text"].strip() for o in q["options"]]
    t = q["type"]
    if t in ("single", "multiple"):
        if len(q["options"]) < 2:
            issues["选项不足"].append((q["id"], len(q["options"]), q["stem"][:40]))
        if labels and labels != sorted(labels):
            issues["选项标号乱序"].append((q["id"], labels))
        if len(set(texts)) != len(texts):
            issues["选项内容重复"].append((q["id"], texts))
        if any(not x for x in texts):
            issues["空选项"].append(q["id"])
    if t == "judge" and q["options"]:
        issues["判断题带选项"].append(q["id"])
    if t == "blank" and "（" not in q["stem"] and "(" not in q["stem"]:
        issues["填空无空格"].append((q["id"], q["stem"][:40]))
    m = re.search(r"(.{2})\1", q["stem"])
    if m:
        issues["疑似重复字"].append((q["id"], m.group(0), q["stem"][:50]))
    if len(q["stem"]) < 8:
        issues["题干过短"].append((q["id"], q["stem"]))

print("新增题数", len(new))
for k, v in issues.items():
    print("\n[%s] %d 条" % (k, len(v)))
    for x in v[:12]:
        print("   ", x)

# 内部重复（题干实质相同）
groups = []
used = set()
for i, q in enumerate(new):
    if i in used:
        continue
    gi = [i]
    n = norm(q["stem"])
    for j in range(i + 1, len(new)):
        if j in used:
            continue
        if SequenceMatcher(None, n, norm(new[j]["stem"])).ratio() >= 0.90:
            gi.append(j)
            used.add(j)
    if len(gi) > 1:
        groups.append([new[k] for k in gi])
print("\n内部重复组:", len(groups))
for g in groups:
    print("  ---")
    for q in g:
        print("   ", q["id"], q["type"], q["stem"][:60])
