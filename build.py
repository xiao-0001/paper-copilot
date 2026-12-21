"""從速查手冊（venue-handbook）的資料產生 data/rules.js。

速查手冊的每條規定都已經由它的 build.py 比對過官方原文，這裡只轉格式，不改內容。
用法：python3 build.py ../../week9/venue-handbook
"""
import json, sys
from pathlib import Path

SECTIONS = {"pages": "頁數與格式", "anonymity": "匿名與預印本", "appendix": "附錄與補充材料",
            "llm": "LLM／生成式 AI 規定", "rebuttal": "Rebuttal 與作者回覆", "special": "特有規定"}
src = Path(sys.argv[1] if len(sys.argv) > 1 else "../../week9/venue-handbook") / "data" / "venues"
venues, rules = [], []
for f in sorted(src.glob("*.json"), key=lambda p: json.loads(p.read_text())["order"]):
    v = json.loads(f.read_text(encoding="utf-8"))
    urls = {s["file"]: s["url"] for s in v["sources"]}
    venues.append({"id": v["id"], "name": v["name"], "edition": v["edition"], "summary": v["summary"]})
    for key, facts in v["sections"].items():
        for i, fact in enumerate(facts):
            rules.append({"v": v["id"], "s": key, "first": i == 0, "zh": fact["zh"], "quote": fact["quote"],
                          "url": urls.get(fact["file"], "")})
# 官方文件全文切段（RAG 用）：800 字元左右一段，重疊 150，盡量在段落邊界切
PREFIX = {"acl": "acl-arr", "arr": "acl-arr", "cvpr": "cvpr", "emnlp": "emnlp", "iclr": "iclr", "icml": "icml", "neurips": "neurips", "aaai": "aaai", "iccv": "iccv", "eccv": "eccv"}
chunks, docs = [], []
# 只收各會議目前版本用到的文件（舊年份的檔案留在 sources/ 但不放進搜尋）
current = {x["file"] for f2 in src.glob("*.json") for x in json.loads(f2.read_text(encoding="utf-8"))["sources"]}
for f in [p for p in sorted((src.parent.parent / "sources").glob("*.txt")) if p.name in current] + sorted(Path("docs").glob("*.txt")):
    lines = f.read_text(encoding="utf-8").splitlines()
    title = lines[0].replace("文件：", "").replace("_", " ")
    url = lines[1].replace("來源：", "").split("（")[0].strip()
    venue = next(v for k, v in PREFIX.items() if f.stem.startswith(k))
    body = "\n".join(lines[2:]).strip()
    paras = [p.strip() for p in body.split("\n") if p.strip()]
    buf = ""
    for para in paras:
        if len(buf) + len(para) > 800 and buf:
            chunks.append({"v": venue, "doc": title, "url": url, "t": buf.strip()})
            buf = buf[-150:] + " "
        buf += para + "\n"
    if buf.strip():
        chunks.append({"v": venue, "doc": title, "url": url, "t": buf.strip()})
    docs.append({"v": venue, "title": title, "url": url})

# 課程筆記：第 10 週 RAG LLM Wiki 的重點（每條附原文）
import re
notes = []
wiki = src.parent.parent.parent.parent / "week10" / "rag-wiki" / "wiki"
for f in sorted(wiki.glob("*.md")):
    if f.stem in ("index", "log"):
        continue
    text = f.read_text(encoding="utf-8")
    page = text.splitlines()[0].lstrip("# ").strip()
    for m in re.finditer(r"^- (.+?)〔來源：([^〕]+)〕\s*\n  > (.+)$", text, re.M):
        notes.append({"page": page, "slug": f.stem, "zh": m[1].strip(), "src": m[2], "quote": m[3].strip()})

out = "window.DATA=" + json.dumps({"sections": SECTIONS, "venues": venues, "rules": rules, "chunks": chunks, "docs": docs, "notes": notes}, ensure_ascii=False) + ";"
Path("data/rules.js").write_text(out, encoding="utf-8")
print(f"data/rules.js：{len(venues)} 個會議、{len(rules)} 條規定、{len(docs)} 份官方文件切成 {len(chunks)} 段、{len(notes)} 條課程筆記")
