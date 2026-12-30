#!/usr/bin/env python3
"""Build the standalone 4:3 PPT presentation web app from verified 408 sources."""
from __future__ import annotations

import argparse
import html
import json
import re
import shutil
import sys
from pathlib import Path

from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parents[1]
SLIDES_SRC = ROOT / "slides"
TYPST_ROOT = ROOT / "typst"
KATEX_DIST = ROOT / "node_modules/katex/dist"

if str(Path(__file__).resolve().parent) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

from build_papers import prepare  # noqa: E402

MD = MarkdownIt("gfm-like", {"html": False, "breaks": False, "linkify": False})

SCORE_PREFIX_RE = re.compile(r"^\s*[（(]\s*(\d+)\s*分\s*[）)]\s*")
INLINE_CODE_RE = re.compile(r"(`+)(.+?)\1", re.DOTALL)
FENCED_CODE_RE = re.compile(r"(^```[^\n]*\n.*?^```[ \t]*$)", re.MULTILINE | re.DOTALL)
BLOCK_MATH_RE = re.compile(r"\$\$(.+?)\$\$", re.DOTALL)
INLINE_MATH_RE = re.compile(r"(?<!\\)\$(?!\$)([^\n$]+?)(?<!\\)\$")
TAG_RE = re.compile(r"<[^>]+>")


def _protect_math_and_code(text: str) -> tuple[str, list[tuple[str, bool]]]:
    """Protect LaTeX math spans from Markdown parsing while keeping code spans intact."""
    code_tokens: list[str] = []

    def stash_code(match: re.Match[str]) -> str:
        idx = len(code_tokens)
        code_tokens.append(match.group(0))
        return f"@@CODE_SLOT_{idx}@@"

    text = FENCED_CODE_RE.sub(stash_code, text)
    text = INLINE_CODE_RE.sub(stash_code, text)

    math_tokens: list[tuple[str, bool]] = []

    def stash_block_math(match: re.Match[str]) -> str:
        idx = len(math_tokens)
        math_tokens.append((match.group(1).strip(), True))
        return f"\n\n@@MATH_SLOT_{idx}@@\n\n"

    def stash_inline_math(match: re.Match[str]) -> str:
        inner = match.group(1).strip()
        if not inner:
            return match.group(0)
        idx = len(math_tokens)
        math_tokens.append((inner, False))
        return f"@@MATH_SLOT_{idx}@@"

    text = BLOCK_MATH_RE.sub(stash_block_math, text)
    text = INLINE_MATH_RE.sub(stash_inline_math, text)

    for idx, original in enumerate(code_tokens):
        text = text.replace(f"@@CODE_SLOT_{idx}@@", original)

    return text, math_tokens


def _restore_math(rendered: str, math_tokens: list[tuple[str, bool]]) -> str:
    for idx, (tex, is_block) in enumerate(math_tokens):
        placeholder = f"@@MATH_SLOT_{idx}@@"
        escaped = html.escape(tex, quote=True)
        if is_block:
            replacement = f'<div class="math-block" data-math="{escaped}"></div>'
            rendered = rendered.replace(f"<p>{placeholder}</p>", replacement)
            rendered = rendered.replace(placeholder, replacement)
        else:
            replacement = f'<span class="math-inline" data-math="{escaped}"></span>'
            rendered = rendered.replace(placeholder, replacement)
    return rendered


def render_markdown(source: str, referenced_assets: set[str], *, inline: bool = False) -> str:
    """Render reviewed Markdown with protected KaTeX math and tracked figure assets."""
    if not source or not source.strip():
        return ""
    protected, math_tokens = _protect_math_and_code(source.strip())
    rendered = MD.renderInline(protected) if inline else MD.render(protected)
    rendered = _restore_math(rendered, math_tokens)

    def track_img(match: re.Match[str]) -> str:
        src = match.group(1)
        if src.startswith("assets/"):
            referenced_assets.add(src)
        return f'<img src="{html.escape(src, quote=True)}" class="slide-figure" loading="lazy" alt="题目配图">'

    rendered = re.sub(r'<img\s+src="([^"]+)"[^>]*>', track_img, rendered)
    return rendered.strip()


def render_answer_nodes(nodes: list[dict], referenced_assets: set[str]) -> str:
    """Render structured Typst answer nodes (2009-2024 JSON format) to clean HTML."""
    parts: list[str] = []
    for node in nodes:
        kind = node["kind"]
        if kind == "text":
            parts.append(html.escape(node["value"]))
        elif kind == "markdown":
            parts.append(render_markdown(node["value"], referenced_assets))
        elif kind == "math":
            tex = html.escape(node["value"].strip(), quote=True)
            if node.get("block", False):
                parts.append(f'<div class="math-block" data-math="{tex}"></div>')
            else:
                parts.append(f'<span class="math-inline" data-math="{tex}"></span>')
        elif kind == "p":
            inner = render_answer_nodes(node.get("children", []), referenced_assets)
            parts.append(f"<p>{inner}</p>")
        elif kind == "group":
            parts.append(render_answer_nodes(node.get("children", []), referenced_assets))
        elif kind == "strong":
            parts.append(f"<strong>{render_answer_nodes(node.get('children', []), referenced_assets)}</strong>")
        elif kind == "em":
            parts.append(f"<em>{render_answer_nodes(node.get('children', []), referenced_assets)}</em>")
        elif kind == "sup":
            parts.append(f"<sup>{render_answer_nodes(node.get('children', []), referenced_assets)}</sup>")
        elif kind == "sub":
            parts.append(f"<sub>{render_answer_nodes(node.get('children', []), referenced_assets)}</sub>")
        elif kind == "overline":
            parts.append(f'<span class="overline">{render_answer_nodes(node.get("children", []), referenced_assets)}</span>')
        elif kind == "br":
            parts.append("<br>")
        elif kind == "fraction":
            top = render_answer_nodes(node.get("top", []), referenced_assets)
            bottom = render_answer_nodes(node.get("bottom", []), referenced_assets)
            parts.append(f'<span class="frac"><span class="frac-top">{top}</span><span class="frac-bot">{bottom}</span></span>')
        elif kind == "matrix":
            rows_html = "".join(
                "<tr>" + "".join(f"<td>{render_answer_nodes(cell, referenced_assets)}</td>" for cell in row) + "</tr>"
                for row in node.get("rows", [])
            )
            parts.append(f'<table class="matrix-table">{rows_html}</table>')
        elif kind == "code":
            code_escaped = html.escape(node["value"])
            if node.get("block", False):
                lang = html.escape(node.get("lang") or "text", quote=True)
                parts.append(f'<pre><code class="language-{lang}">{code_escaped}</code></pre>')
            else:
                parts.append(f"<code>{code_escaped}</code>")
        elif kind == "image":
            src = node["path"]
            if src.startswith("assets/"):
                referenced_assets.add(src)
            parts.append(f'<figure class="slide-figure-wrap"><img src="{html.escape(src, quote=True)}" class="slide-figure" loading="lazy" alt="解析配图"></figure>')
        elif kind == "table":
            parts.append(_render_structured_table(node, referenced_assets))
        elif kind == "list":
            tag = "ol" if node.get("ordered") else "ul"
            items_html = "".join(f"<li>{render_answer_nodes(item, referenced_assets)}</li>" for item in node.get("items", []))
            parts.append(f"<{tag}>{items_html}</{tag}>")
        elif kind == "heading":
            parts.append(f"<h4>{render_answer_nodes(node.get('children', []), referenced_assets)}</h4>")
        else:
            raise ValueError(f"Unsupported answer node kind: {kind}")
    return "".join(parts)


def _render_structured_table(node: dict, referenced_assets: set[str]) -> str:
    cells = node.get("cells", [])
    rows: dict[int, list[dict]] = {}
    for cell in cells:
        rows.setdefault(int(cell["y"]), []).append(cell)
    tr_list: list[str] = []
    for y in sorted(rows):
        row_cells = sorted(rows[y], key=lambda c: int(c["x"]))
        tds: list[str] = []
        for cell in row_cells:
            tag = "th" if cell.get("header") else "td"
            attrs = ""
            if int(cell.get("colspan", 1)) > 1:
                attrs += f' colspan="{int(cell["colspan"])}"'
            if int(cell.get("rowspan", 1)) > 1:
                attrs += f' rowspan="{int(cell["rowspan"])}"'
            inner = render_answer_nodes(cell.get("children", []), referenced_assets)
            tds.append(f"<{tag}{attrs}>{inner}</{tag}>")
        tr_list.append(f"<tr>{''.join(tds)}</tr>")
    return f"<table><tbody>{''.join(tr_list)}</tbody></table>"


def _strip_tags(html_str: str) -> str:
    text = TAG_RE.sub(" ", html_str)
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def _choose_option_columns(raw_options: list[str]) -> int:
    if not raw_options:
        return 1
    if any("\n" in opt or "```" in opt or "|" in opt for opt in raw_options):
        return 1
    max_len = max(len(re.sub(r"\$[^$]*\$", "XXXX", opt)) for opt in raw_options)
    return 2 if max_len <= 24 else 1


def build_os_deck(referenced_assets: set[str]) -> dict:
    """Build the complete Operating Systems (2009-2026) slide deck payload."""
    topic_cfg = json.loads((SLIDES_SRC / "os-topics.json").read_text(encoding="utf-8"))
    topics_by_id = {t["id"]: t for t in topic_cfg["topics"]}
    q_topics: dict[str, dict] = topic_cfg["questions"]

    questions: list[dict] = []
    years_seen: list[int] = []
    topic_counts: dict[str, int] = {t["id"]: 0 for t in topic_cfg["topics"]}

    for year in range(2009, 2027):
        paper = prepare(str(year))
        answers_by_num = {a["number"]: a for a in paper.get("answers", [])}
        essay_scores = paper.get("essay_scores", [])
        year_has_os = False

        for q in paper["questions"]:
            qid = f"{year}-{q['number']}"
            if qid not in q_topics:
                continue
            year_has_os = True
            meta = q_topics[qid]
            topic_id = meta["topic"]
            topic_counts[topic_id] += 1

            is_choice = q["number"] <= 40
            raw_body = q["body"]
            if is_choice:
                score = 2
            else:
                score_match = SCORE_PREFIX_RE.match(raw_body)
                if score_match:
                    score = int(score_match.group(1))
                    raw_body = raw_body[score_match.end():].strip()
                elif essay_scores and 41 <= q["number"] <= 47:
                    score = essay_scores[q["number"] - 41]
                else:
                    score = 0

            stem_html = render_markdown(raw_body, referenced_assets)
            options_data = []
            if is_choice:
                for idx, opt_raw in enumerate(q["options"]):
                    multiline = "\n" in opt_raw or "```" in opt_raw
                    opt_html = render_markdown(opt_raw, referenced_assets, inline=not multiline)
                    options_data.append({
                        "label": chr(65 + idx),
                        "html": opt_html,
                        "plain": _strip_tags(opt_html),
                    })

            ans = answers_by_num.get(q["number"])
            if not ans:
                raise ValueError(f"Missing answer for {qid}")
            if "nodes" in ans and ans["nodes"]:
                answer_html = render_answer_nodes(ans["nodes"], referenced_assets)
            elif ans.get("body"):
                answer_html = render_markdown(ans["body"], referenced_assets)
            else:
                answer_html = ""

            if not answer_html.strip():
                raise ValueError(f"Missing explanation content for OS question {qid}")

            choice_letter = ans.get("choice") if is_choice else None
            if is_choice and choice_letter not in ("A", "B", "C", "D"):
                raise ValueError(f"Invalid choice answer for {qid}: {choice_letter}")

            plain_parts = [
                f"{year} 第{q['number']}题",
                topics_by_id[topic_id]["name"],
                " ".join(meta.get("tags", [])),
                _strip_tags(stem_html),
                " ".join(o["plain"] for o in options_data),
                _strip_tags(answer_html),
            ]
            questions.append({
                "id": qid,
                "year": year,
                "number": q["number"],
                "type": "choice" if is_choice else "essay",
                "score": score,
                "topic": topic_id,
                "topicName": topics_by_id[topic_id]["name"],
                "topicShort": topics_by_id[topic_id]["short"],
                "tags": meta.get("tags", []),
                "stemHtml": stem_html,
                "options": options_data,
                "optionColumns": _choose_option_columns(q["options"]) if is_choice else 1,
                "choice": choice_letter,
                "answerHtml": answer_html,
                "hasCode": "<pre>" in stem_html or "<pre>" in answer_html or any("<pre>" in o["html"] for o in options_data),
                "hasTable": "<table>" in stem_html or "<table>" in answer_html,
                "hasFigure": "slide-figure" in stem_html or "slide-figure" in answer_html,
                "searchText": " ".join(plain_parts).lower(),
            })

        if year_has_os:
            years_seen.append(year)

    topics_summary = [
        {**t, "count": topic_counts[t["id"]]}
        for t in topic_cfg["topics"]
    ]

    return {
        "subject": {
            "id": "os",
            "code": "OS",
            "name": "操作系统",
            "years": years_seen,
            "questionCount": len(questions),
            "choiceCount": sum(1 for q in questions if q["type"] == "choice"),
            "essayCount": sum(1 for q in questions if q["type"] == "essay"),
        },
        "topics": topics_summary,
        "questions": questions,
    }


def _copy_katex(out_dir: Path) -> None:
    if not (KATEX_DIST / "katex.min.js").is_file():
        raise FileNotFoundError("KaTeX bundle missing in node_modules/katex/dist; run 'npm install' first.")
    vendor = out_dir / "vendor/katex"
    vendor.mkdir(parents=True, exist_ok=True)
    shutil.copy2(KATEX_DIST / "katex.min.css", vendor / "katex.min.css")
    shutil.copy2(KATEX_DIST / "katex.min.js", vendor / "katex.min.js")
    fonts_dst = vendor / "fonts"
    if fonts_dst.exists():
        shutil.rmtree(fonts_dst)
    shutil.copytree(KATEX_DIST / "fonts", fonts_dst)


def build_slides(out_dir: Path) -> dict:
    """Build complete static 4:3 PPT presentation app into out_dir."""
    out_dir.mkdir(parents=True, exist_ok=True)
    referenced_assets: set[str] = set()
    os_deck = build_os_deck(referenced_assets)

    data_dir = out_dir / "data"
    data_dir.mkdir(parents=True, exist_ok=True)
    (data_dir / "os-deck.json").write_text(
        json.dumps(os_deck, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    deck_index = {
        "defaultSubject": "os",
        "subjects": [
            {
                "id": "os",
                "code": "OS",
                "name": "操作系统",
                "status": "ready",
                "dataUrl": "data/os-deck.json",
                "questionCount": os_deck["subject"]["questionCount"],
                "choiceCount": os_deck["subject"]["choiceCount"],
                "essayCount": os_deck["subject"]["essayCount"],
                "years": [min(os_deck["subject"]["years"]), max(os_deck["subject"]["years"])],
            },
            {"id": "ds", "code": "DS", "name": "数据结构", "status": "planned"},
            {"id": "co", "code": "CO", "name": "计算机组成原理", "status": "planned"},
            {"id": "cn", "code": "CN", "name": "计算机网络", "status": "planned"},
        ],
    }
    (data_dir / "deck-index.json").write_text(
        json.dumps(deck_index, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    for rel in sorted(referenced_assets):
        src = (TYPST_ROOT / rel).resolve()
        if not src.is_relative_to(TYPST_ROOT / "assets") or not src.is_file():
            raise FileNotFoundError(f"Missing referenced slide asset: {rel}")
        dst = out_dir / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)

    brand_dir = out_dir / "assets/brand"
    brand_dir.mkdir(parents=True, exist_ok=True)
    for brand_file in ("favicon.svg", "logo.svg"):
        shutil.copy2(ROOT / "source/_static" / brand_file, brand_dir / brand_file)

    for app_file in ("index.html", "app.css", "app.js"):
        src = SLIDES_SRC / app_file
        if src.is_file():
            shutil.copy2(src, out_dir / app_file)

    _copy_katex(out_dir)
    return {
        "questions": os_deck["subject"]["questionCount"],
        "assets": len(referenced_assets),
        "out_dir": str(out_dir),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build 4:3 classroom presentation web app.")
    parser.add_argument(
        "--out",
        type=Path,
        default=ROOT / "build/dirhtml/slides",
        help="Output directory for the built slides web app.",
    )
    args = parser.parse_args()
    summary = build_slides(args.out)
    print(
        f"Built 4:3 OS slide app: {summary['questions']} questions "
        f"({summary['questions'] * 2} slides), {summary['assets']} figures -> {summary['out_dir']}"
    )


if __name__ == "__main__":
    main()
