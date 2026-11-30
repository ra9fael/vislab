#!/usr/bin/env python3
"""扫描 demos/*/meta.json 与 tutorials/*/meta.json，生成根目录 demos.json。

用法：
    python3 tools/build_index.py            # 生成 demos.json
    python3 tools/build_index.py --check    # 只检查根路径引用，不写文件

设计要点：
- 生成的所有 url 都是相对路径，且以目录 URL 结尾（不带文件名），
  因此站点挂在 / 或 /<repo>/ 下都能工作。
- 顺带扫描 HTML 里以 "/" 开头的 src/href —— 这是项目站点最典型的 404 来源。
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GROUPS = {"demo": "demos", "tutorial": "tutorials"}
ROOT_REF = re.compile(r'(?:src|href)\s*=\s*["\']/(?!/)[^"\']*["\']', re.I)


def load_items():
    items = []
    for kind, folder in GROUPS.items():
        base = ROOT / folder
        if not base.is_dir():
            continue
        for meta_path in sorted(base.glob("*/meta.json")):
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
            slug = meta.get("slug") or meta_path.parent.name
            entry = meta.get("entry", "index.html")
            if not (meta_path.parent / entry).exists():
                print(f"  ! 跳过 {meta_path.parent.name}：找不到 {entry}", file=sys.stderr)
                continue
            items.append({
                "kind": meta.get("kind", kind),
                "slug": slug,
                "title": meta.get("title", slug),
                "description": meta.get("description", ""),
                "tags": meta.get("tags", []),
                "date": meta.get("date", ""),
                "preview": meta.get("preview", ""),
                "featured": bool(meta.get("featured", False)),
                "url": f"{folder}/{slug}/",
            })
    items.sort(key=lambda x: (x.get("date", ""), x["slug"]), reverse=True)
    return items


def check_root_refs():
    bad = []
    for html in ROOT.rglob("*.html"):
        for i, line in enumerate(html.read_text(encoding="utf-8").splitlines(), 1):
            for m in ROOT_REF.finditer(line):
                bad.append((html.relative_to(ROOT), i, m.group(0)))
    return bad


def main():
    check_only = "--check" in sys.argv
    bad = check_root_refs()
    if bad:
        print("发现根路径引用（项目站点子路径下会 404）：")
        for f, i, ref in bad:
            print(f"  {f}:{i}  {ref}")
    else:
        print("路径检查通过：未发现以 / 开头的资源引用。")

    items = load_items()
    print(f"索引到 {len(items)} 个条目：")
    for it in items:
        print(f"  [{it['kind']:<8}] {it['title']}  ->  {it['url']}")

    if check_only:
        return 1 if bad else 0

    payload = {
        "generated": "tools/build_index.py",
        "items": items,
    }
    (ROOT / "demos.json").write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print("已写入 demos.json")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
