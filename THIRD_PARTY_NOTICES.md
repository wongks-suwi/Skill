# Third-party notices

Project skills under `.claude/` that come from other repositories. Files are copied unchanged unless noted.

## Compound Writing

- **Source:** https://github.com/EveryInc/compound-writing
- **Author:** Every
- **Vendored commit:** `90f043ca8c1b7dc86974babc0305cbc64b320e4f` (version 2.4.1)
- **License:** MIT, as declared in the upstream `.claude-plugin/plugin.json`. The upstream repository has no separate LICENSE file at this commit.
- **Copied to:**
  - `skills/cw-*` → `.claude/skills/cw-*` (33 skills)
  - `agents/{feedback,generation,review,workflow}/*.md` → `.claude/agents/` (18 agents, folders flattened)
  - `commands/*.md` → `.claude/commands/`
  - `references/context-contract.md` → `.claude/references/` (the skills read it as `../../references/`)
  - `defaults/` → `.claude/defaults/` (`cw-setup-project` copies its writing-home template from here)

## narrative-nonfiction

- **Source:** https://github.com/rhavekost/author-toolkit (`skills/narrative-nonfiction`)
- **Author:** rhavekost
- **Vendored commit:** `304467c`
- **License:** MIT. The upstream root `LICENSE` is copied to `.claude/skills/narrative-nonfiction/LICENSE`.
- **Copied to:** `.claude/skills/narrative-nonfiction/`

## Written for this repository

`.claude/skills/thai-proofread/` and `.claude/skills/book-copyright-check/` were written here. The Thai misspelling list in `thai-proofread/data/common_misspellings.json` follows the Royal Institute (ราชบัณฑิตยสถาน) dictionary and transliteration rules. It is a screening aid: check every match in context.
