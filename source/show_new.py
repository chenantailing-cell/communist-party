# -*- coding: utf-8 -*-
"""打印 题库1-new.json 中的新增题：python show_new.py <single|multiple|judge|blank> [起] [止]"""
import json
import sys
from pathlib import Path

new = json.loads(Path(r"D:\6  题库\题库1-new.json").read_text(encoding="utf-8"))


def main():
    t = sys.argv[1]
    a = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    b = int(sys.argv[3]) if len(sys.argv) > 3 else 10 ** 9
    qs = [q for q in new if q["type"] == t and a <= q["no"] <= b]
    for q in qs:
        opts = "  ".join("%s.%s" % (o["label"], o["text"]) for o in q["options"])
        print("%s|%s|%s" % (q["id"], q["stem"], opts))
    print("--- 本批 %d 题 ---" % len(qs))


if __name__ == "__main__":
    main()
