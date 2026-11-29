# -*- coding: utf-8 -*-
"""按 id 打印题目详情。用法: python qshow.py s395 s539 ..."""
import json
import sys
from pathlib import Path

ROOT = Path(r"D:\6  题库")
src = json.loads((ROOT / "题库1-src.json").read_text(encoding="utf-8"))
by = {q["id"]: q for q in src}
newids = {q["id"] for q in json.loads((ROOT / "题库1-new.json").read_text(encoding="utf-8"))}
for qid in sys.argv[1:]:
    q = by.get(qid)
    if not q:
        print("[%s] 不存在" % qid)
        continue
    flag = "新增" if qid in newids else "已有"
    print("[%s] (%s) %s" % (qid, flag, q["stem"]))
    for o in q["options"]:
        print("    %s. %s" % (o["label"], o["text"]))
    print()
