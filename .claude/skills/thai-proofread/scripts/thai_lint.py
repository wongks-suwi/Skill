#!/usr/bin/env python3
"""Mechanical checks for Thai manuscripts (.txt, .md, .docx).

Finds problems a human proofreader misses because they look right on screen:
mis-ordered Thai Unicode (tone mark typed before a vowel), a doubled sara e typed
in place of sara ae, a nikhahit + sara aa pair typed in place of sara am,
floating marks, invisible characters, doubled spaces, common misspellings and
inconsistent house style (mai yamok spacing, Thai vs Arabic digits, quotes).

It never edits the manuscript. It prints a report for a person to review.

Usage:
  python3 thai_lint.py FILE [FILE ...] [--out report.md] [--json] [--no-dict]
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
from dataclasses import dataclass, asdict
from pathlib import Path
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
DICT_PATH = HERE.parent / "data" / "common_misspellings.json"

CONS = "\u0e01-\u0e2e"                     # ก-ฮ
UPPER_LOWER_VOWELS = "\u0e31\u0e34-\u0e3a\u0e47"  # ั ิ ี ึ ื ุ ู ฺ ็
TONES = "\u0e48-\u0e4b"                    # ่ ้ ๊ ๋
MARKS = "\u0e31\u0e34-\u0e3a\u0e47-\u0e4e"  # every non-spacing Thai mark

SEVERITY_ORDER = {"error": 0, "warn": 1, "info": 2}
SEVERITY_TH = {"error": "ผิดแน่", "warn": "ควรตรวจ", "info": "ข้อสังเกต"}


@dataclass
class Finding:
    file: str
    location: str
    rule: str
    severity: str
    found: str
    suggestion: str
    message: str
    context: str


# --------------------------------------------------------------------------- input

W_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def read_docx(path: Path) -> list[tuple[str, str]]:
    with zipfile.ZipFile(path) as zf:
        root = ET.fromstring(zf.read("word/document.xml"))
    units = []
    for n, para in enumerate(root.iter(f"{W_NS}p"), 1):
        parts = []
        for el in para.iter():
            if el.tag == f"{W_NS}t" and el.text:
                parts.append(el.text)
            elif el.tag == f"{W_NS}tab":
                parts.append("\t")
            elif el.tag in (f"{W_NS}br", f"{W_NS}cr"):
                parts.append("\n")
        text = "".join(parts)
        if text.strip():
            units.append((f"ย่อหน้า {n}", text))
    return units


def read_units(path: Path) -> list[tuple[str, str]]:
    if path.suffix.lower() == ".docx":
        return read_docx(path)
    text = path.read_text(encoding="utf-8-sig", errors="replace")
    return [(f"บรรทัด {i}", line) for i, line in enumerate(text.splitlines(), 1) if line.strip()]


# --------------------------------------------------------------------------- rules

def snippet(text: str, start: int, end: int, pad: int = 18) -> str:
    a, b = max(0, start - pad), min(len(text), end + pad)
    s = text[a:b].replace("\n", " ").replace("\t", " ")
    return ("…" if a > 0 else "") + s + ("…" if b < len(text) else "")


def visible(s: str) -> str:
    """Show invisible or combining characters as code points."""
    out = []
    for ch in s:
        cp = ord(ch)
        if ch.isspace() or cp in (0x200B, 0x200C, 0x200D, 0x2060, 0xFEFF, 0x00AD) or (0x0E31 <= cp <= 0x0E4E and cp not in (0x0E32, 0x0E33, 0x0E40, 0x0E41, 0x0E42, 0x0E43, 0x0E44, 0x0E45, 0x0E46, 0x0E4F)):
            out.append(f"U+{cp:04X}")
        else:
            out.append(ch)
    return " ".join(out) if any(o.startswith("U+") for o in out) else s


REGEX_RULES = [
    # (rule id, severity, pattern, suggestion builder, message, show code points)
    ("U1-double-sara-e", "error", re.compile("\u0e40\u0e40"),
     lambda m: "\u0e41", "พิมพ์ เ สองตัวแทน แ (ตาเหมือนกันแต่ค้นหาและตัดคำไม่เจอ)", False),
    ("U2-nikhahit-sara-aa", "error", re.compile("\u0e4d\u0e32"),
     lambda m: "\u0e33", "พิมพ์ ํ + า แทนสระ ำ", True),
    ("U3-tone-before-vowel", "error", re.compile(f"([{TONES}])([{UPPER_LOWER_VOWELS}])"),
     lambda m: m.group(2) + m.group(1), "ลำดับการพิมพ์ผิด: วรรณยุกต์มาก่อนสระบน/ล่าง (ต้องเป็น พยัญชนะ + สระ + วรรณยุกต์)", True),
    ("U4-repeated-mark", "error", re.compile(f"([{MARKS}])\\1"),
     lambda m: m.group(1), "สระหรือวรรณยุกต์ซ้ำซ้อน", True),
    ("U5-two-tones", "error", re.compile(f"[{TONES}]{{2,}}"),
     lambda m: "(เลือกวรรณยุกต์ตัวเดียว)", "วรรณยุกต์สองตัวซ้อนกัน", True),
    ("U8-sara-am-before-tone", "error", re.compile(f"\u0e33([{TONES}])"),
     lambda m: m.group(1) + "\u0e33", "ลำดับการพิมพ์ผิด: สระอำมาก่อนวรรณยุกต์ (ต้องเป็น พยัญชนะ + วรรณยุกต์ + ำ เช่น น้ำ)", True),
    ("U6-floating-mark", "error", re.compile(f"(?:^|(?<=[^{CONS}{MARKS}\u0e24\u0e26\u0e33]))[{MARKS}]"),
     lambda m: "(ลบ หรือใส่พยัญชนะที่หายไป)", "สระ/วรรณยุกต์ลอย ไม่มีพยัญชนะรองรับ", True),
    ("U7-invisible-char", "warn", re.compile("[\u200b\u200c\u200d\u2060\ufeff\u00ad]"),
     lambda m: "(ลบ ถ้าไม่ได้ตั้งใจใส่)", "อักขระล่องหน (zero-width/soft hyphen) บางโปรแกรมจัดหน้าใช้ตั้งใจเพื่อตัดคำ ให้ตรวจว่าตั้งใจหรือไม่", True),
    ("S1-double-space", "warn", re.compile("(?<=\\S) {2,}(?=\\S)"),
     lambda m: " ", "เว้นวรรคซ้ำสองครั้งขึ้นไป", True),
    ("S2-repeated-yamok", "warn", re.compile("\u0e46\\s*\u0e46"),
     lambda m: "\u0e46", "ไม้ยมกซ้ำ", False),
    ("S3-malformed-laeo", "warn", re.compile("\u0e2f(?:\\s+\u0e25\\s*|\u0e25\\s+)\u0e2f"),
     lambda m: "\u0e2f\u0e25\u0e2f", "เขียน ฯลฯ ไม่ถูกรูป", False),
    ("S4-repeated-word", "info", re.compile("(?<!\\S)(\\S{2,})\\s+\\1(?!\\S)"),
     lambda m: m.group(1), "คำเดียวกันซ้ำติดกัน (อาจตั้งใจ)", False),
]


def load_dictionary() -> list[dict]:
    if not DICT_PATH.exists():
        return []
    data = json.loads(DICT_PATH.read_text(encoding="utf-8"))
    return data.get("entries", [])


def dictionary_findings(text: str, entries: list[dict]) -> list[tuple[int, int, dict]]:
    # spans already covered by a correct spelling: a wrong form inside them is fine
    correct_spans = []
    for e in entries:
        for m in re.finditer(re.escape(e["right"]), text):
            correct_spans.append((m.start(), m.end()))
    hits = []
    for e in entries:
        for m in re.finditer(re.escape(e["wrong"]), text):
            s, t = m.start(), m.end()
            if any(a <= s and t <= b for a, b in correct_spans):
                continue
            hits.append((s, t, e))
    # keep the longest match where wrong forms overlap
    hits.sort(key=lambda h: (h[0], -(h[1] - h[0])))
    kept, last_end = [], -1
    for h in hits:
        if h[0] >= last_end:
            kept.append(h)
            last_end = h[1]
    return kept


def lint_file(path: Path, use_dict: bool) -> tuple[list[Finding], dict]:
    units = read_units(path)
    entries = load_dictionary() if use_dict else []
    findings: list[Finding] = []
    stats = {"yamok_attached": [], "yamok_spaced": [], "thai_digits": 0, "arabic_digits": 0,
             "ellipsis_dots": 0, "ellipsis_char": 0, "straight_quotes": 0, "curly_quotes": 0}

    for loc, text in units:
        for rule, sev, pat, sugg, msg, show_cp in REGEX_RULES:
            for m in pat.finditer(text):
                found, suggestion = m.group(0), sugg(m)
                if show_cp:
                    found = visible(found)
                    if not suggestion.startswith("("):
                        suggestion = visible(suggestion)
                findings.append(Finding(str(path), loc, rule, sev, found, suggestion, msg,
                                        snippet(text, m.start(), m.end())))
        for s, t, e in dictionary_findings(text, entries):
            note = e.get("note", "")
            findings.append(Finding(str(path), loc, "D1-spelling", "warn", text[s:t], e["right"],
                                    ("คำที่มักเขียนผิด" + (f" ({note})" if note else "")),
                                    snippet(text, s, t)))
        # house-style counters
        for m in re.finditer("[^\\s\u0e46]\u0e46", text):
            stats["yamok_attached"].append(loc)
        for m in re.finditer("\\s\u0e46", text):
            stats["yamok_spaced"].append(loc)
        stats["thai_digits"] += len(re.findall("[\u0e50-\u0e59]", text))
        stats["arabic_digits"] += len(re.findall("[0-9]", text))
        stats["ellipsis_dots"] += len(re.findall("\\.\\.\\.", text))
        stats["ellipsis_char"] += text.count("\u2026")
        stats["straight_quotes"] += text.count('"')
        stats["curly_quotes"] += text.count("\u201c") + text.count("\u201d")

    style_notes = []
    a, s = len(stats["yamok_attached"]), len(stats["yamok_spaced"])
    if a and s:
        minority, where = ("ติดคำหน้า", stats["yamok_attached"]) if a < s else ("เว้นวรรคหน้า", stats["yamok_spaced"])
        style_notes.append(f"ไม้ยมกใช้ปนกันสองแบบ: ติดคำหน้า {a} ครั้ง, เว้นวรรคหน้า {s} ครั้ง "
                           f"(หลักราชบัณฑิตยสถาน: เว้นวรรคทั้งหน้าและหลัง ๆ) แบบที่ใช้น้อยกว่า ({minority}) อยู่ที่: "
                           + ", ".join(sorted(set(where), key=where.index)[:15]))
    elif a:
        style_notes.append(f"ไม้ยมกเขียนติดคำหน้าทั้งเล่ม ({a} ครั้ง) สม่ำเสมอดี แต่ต่างจากหลักราชบัณฑิตยสถานที่ให้เว้นวรรคหน้า ๆ ให้ตัดสินใจและบันทึกในสไตล์ชีต")
    if stats["thai_digits"] and stats["arabic_digits"]:
        style_notes.append(f"ใช้ทั้งเลขไทย ({stats['thai_digits']} ตัว) และเลขอารบิก ({stats['arabic_digits']} ตัว) ควรเลือกแบบเดียวหรือกำหนดกติกาในสไตล์ชีต")
    if stats["ellipsis_dots"] and stats["ellipsis_char"]:
        style_notes.append(f"จุดไข่ปลาใช้ทั้ง ... ({stats['ellipsis_dots']} ครั้ง) และ … ({stats['ellipsis_char']} ครั้ง)")
    if stats["straight_quotes"] and stats["curly_quotes"]:
        style_notes.append(f"อัญประกาศใช้ทั้งแบบตรง \" ({stats['straight_quotes']}) และแบบโค้ง “ ” ({stats['curly_quotes']})")

    return findings, {"units": len(units), "style_notes": style_notes}


# --------------------------------------------------------------------------- output

def to_markdown(results: list[tuple[Path, list[Finding], dict]]) -> str:
    out = ["# รายงานตรวจทานเชิงกลไก (thai_lint)", "",
           "สคริปต์นี้ตรวจเฉพาะสิ่งที่ตรวจด้วยกฎได้ ไม่ได้ตรวจความหมาย ไวยากรณ์ หรือสำนวน "
           "ทุกข้อในหมวด \"ควรตรวจ\" ต้องดูตามบริบทก่อนแก้ (เช่น ชื่อเฉพาะ ชื่อแบรนด์ ชื่อบุคคล ให้คงตามต้นฉบับ)", ""]
    for path, findings, meta in results:
        out.append(f"## {path.name}")
        counts = {k: sum(1 for f in findings if f.severity == k) for k in SEVERITY_ORDER}
        out.append(f"ตรวจ {meta['units']} บรรทัด/ย่อหน้า · ผิดแน่ {counts['error']} · ควรตรวจ {counts['warn']} · ข้อสังเกต {counts['info']}")
        out.append("")
        if meta["style_notes"]:
            out.append("### ความสม่ำเสมอของรูปแบบ")
            out.extend(f"- {n}" for n in meta["style_notes"])
            out.append("")
        if findings:
            out.append("### รายการ")
            out.append("| ตำแหน่ง | ระดับ | พบ | เสนอ | เหตุผล | บริบท |")
            out.append("|---|---|---|---|---|---|")
            for f in findings:
                cells = [f.location, SEVERITY_TH[f.severity], f.found, f.suggestion, f"{f.message} `{f.rule}`", f.context]
                out.append("| " + " | ".join(c.replace("|", "\\|") for c in cells) + " |")
        else:
            out.append("ไม่พบปัญหาเชิงกลไก")
        out.append("")
    return "\n".join(out)


def main() -> int:
    ap = argparse.ArgumentParser(description="Mechanical Thai proofreading checks (report only, never edits).")
    ap.add_argument("files", nargs="+", type=Path)
    ap.add_argument("--out", type=Path, help="write the report to this file instead of stdout")
    ap.add_argument("--json", action="store_true", help="emit JSON instead of Markdown")
    ap.add_argument("--no-dict", action="store_true", help="skip the common-misspellings list")
    args = ap.parse_args()

    results = []
    for p in args.files:
        if not p.exists():
            print(f"ไม่พบไฟล์: {p}", file=sys.stderr)
            return 2
        findings, meta = lint_file(p, use_dict=not args.no_dict)
        findings.sort(key=lambda f: (SEVERITY_ORDER[f.severity], 0))  # stable: keeps document order inside a severity
        results.append((p, findings, meta))

    if args.json:
        payload = [{"file": str(p), "meta": m, "findings": [asdict(f) for f in fs]} for p, fs, m in results]
        report = json.dumps(payload, ensure_ascii=False, indent=2)
    else:
        report = to_markdown(results)

    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(report, encoding="utf-8")
        total = sum(len(fs) for _, fs, _ in results)
        print(f"เขียนรายงานแล้ว: {args.out} ({total} รายการ)")
    else:
        sys.stdout.write(report + "\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
