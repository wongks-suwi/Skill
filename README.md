# Skill

Personal Claude Code skills marketplace.

## Install

In Claude Code (terminal, VS Code, or Desktop → Code), run one at a time:

```
/plugin marketplace add wongks-suwi/Skill
/plugin install watch@wongks-skills
```

Then ask Claude to use the `watch` skill on a video URL or file.
Requires `ffmpeg`, `yt-dlp`, and Python 3.10+ on your machine.

`watch` is from [bradautomates/claude-video](https://github.com/bradautomates/claude-video) (MIT, see `skills/watch/LICENSE`).

## Book-writing skills (project skills)

These load automatically when Claude Code opens this repository (they live in `.claude/`, like the `ig-*` skills). They are built for writing a Thai nonfiction book. Sources and licenses: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

| งาน | สกิล | ใช้ตอนไหน |
|---|---|---|
| 7. กำหนดเนื้อหาของเล่ม | `narrative-nonfiction` (blueprint ทั้งเล่ม: คำสัญญากับผู้อ่าน เส้นทางการเปลี่ยนแปลงของผู้อ่าน โครงบท), `cw-brainstorm`, `cw-interview`, `cw-thesis`, `cw-promise`, `cw-outline` | ก่อนเริ่มเขียน และเมื่อโครงเล่มเปลี่ยน |
| 1. แต่งหนังสือ | `cw-scribe` (จุดเริ่มต้น เลือกขั้นตอนให้เอง), `cw-draft`, `cw-hook`, `cw-transition`, `cw-analogy`, `cw-simplify`, `narrative-nonfiction` (โหมด Exercise Designer, Voice Editor) | ระหว่างเขียนทีละบท |
| 5. ผู้อ่านทดลอง | `cw-reader` (อ่านแบบผู้อ่านครั้งแรก), `cw-panel` (ผู้อ่านหลายมุมมองแยกกันอ่าน แล้วสรุปรวม), `cw-mom`, `cw-nemesis`, `cw-objections` | เมื่อร่างบทเสร็จ |
| 6. ตรวจทาน | `cw-dev-edit` (โครงสร้าง ข้อโต้แย้ง หลักฐาน), `cw-line-edit`, `cw-ai-check`, `cw-voice-check`, `thai-proofread` (พิสูจน์อักษรภาษาไทย + สคริปต์ตรวจ), `cw-final-pass` | ก่อนส่งสำนักพิมพ์ / ก่อนพิมพ์ |
| 2, 4. ตรวจลิขสิทธิ์เนื้อหา ภาพ ปก ฟอนต์ | `book-copyright-check` (ทะเบียนสิทธิ์ ร่างจดหมายขออนุญาต หน้าเครดิตภาพ หน้าลิขสิทธิ์) | ก่อนจัดหน้า และอีกครั้งก่อนพิมพ์ |
| 3. ภาพประกอบ | สกิลภาพที่มีในบัญชีอยู่แล้ว เช่น `social-media-skills:image-prompt`, `nano-banana`, `canva`; ส่งภาพทุกภาพเข้า `book-copyright-check` | ระหว่างทำภาพ |

เริ่มง่ายที่สุด: บอก Claude ว่า "ช่วยวางโครงหนังสือ ..." (`narrative-nonfiction`) หรือ "ช่วยเขียนบทที่ 1 ..." (`cw-scribe`)

The Thai proofreading checker runs on its own too:

```
python3 .claude/skills/thai-proofread/scripts/thai_lint.py manuscript.docx --out proofread/lint-report.md
```
