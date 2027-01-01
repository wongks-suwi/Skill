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


## Bundled third-party skills

In `.claude/skills/`, loaded automatically when this repository is open:

- `humanizer` from [blader/humanizer](https://github.com/blader/humanizer) 5.0.2 (MIT, see its `LICENSE`).
- `hyperframes`, `hyperframes-cli`, `media-use` from [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) 0.10.74 (Apache-2.0). Set `HYPERFRAMES_NO_TELEMETRY=1` to turn off usage reporting.
- `huashu-motion` from [alchaincyf/huashu-motion](https://github.com/alchaincyf/huashu-motion) 0.6.1 (MIT). Ends films with a small "Made with huashu-motion" signature; ask for it off if you do not want it.
- `rossark-motion-skill` from [rossark0/rossark-motion-skill](https://github.com/rossark0/rossark-motion-skill) at `dc7bd50` (MIT), without its README and demo clips.
- `take-one` from [talsiach/take-one](https://github.com/talsiach/take-one) at `501b38e` (MIT, some files Apache-2.0, see its `THIRD_PARTY.md`).
- `reanimate` from [NiazMorshed2007/reanimate](https://github.com/NiazMorshed2007/reanimate) at `3f7a55a` (MIT). Needs [Bun](https://bun.sh).
- `argo-guide` from [shreyaskarnik/argo](https://github.com/shreyaskarnik/argo) 0.43.0 (MIT).
- `explainroo` from [vincentsch/explainroo](https://github.com/vincentsch/explainroo) 0.6.2 (MIT). Puts an "explainroo.com" watermark on videos unless `video.json` has `"watermark": false`.
- `video-director` from [win4r/video-director](https://github.com/win4r/video-director) at `4ea7a14` (MIT).
- `earshot`, `real-sound` from [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) 1.0.0 (MIT). Install the tool from GitHub as the skill says: `earshot` on PyPI is a different project.
- `ui-ux-pro-max`, `ui-styling`, `design`, `design-system`, `brand`, `slides`, `banner-design` from [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) at `c5bf3c9` (MIT).
- `design-taste-frontend`, `taste-copywriting` from [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) at `033b4aa` (MIT). `design-taste-frontend` runs a `Stop` hook (`scripts/gate.mjs`) once it is used.
- `impeccable` from [pbakaus/impeccable](https://github.com/pbakaus/impeccable) at `e614994` (Apache-2.0).
- 45 marketing skills from [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) at `47035bb` (MIT).
- 7 Vercel skills from [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) at `18e8440` (MIT).
- 16 Stitch skills from [google-labs-code/stitch-skills](https://github.com/google-labs-code/stitch-skills) at `5f0a59a` (Apache-2.0). The blanket `Bash` entry was removed from their `allowed-tools`.
- 12 skills from [anthropics/skills](https://github.com/anthropics/skills) at `719bc4d` (see each `LICENSE.txt`).
- `frontend-slides` from [zarazhangrui/frontend-slides](https://github.com/zarazhangrui/frontend-slides) at `9906a34` (MIT).
- `guizang-ppt-skill` from [op7418/guizang-ppt-skill](https://github.com/op7418/guizang-ppt-skill) at `93d21bf` (AGPL-3.0).
- 20 `baoyu-*` skills from [JimLiu/baoyu-skills](https://github.com/JimLiu/baoyu-skills) at `bf1ff07` (MIT), without the two `baoyu-danger-*` skills.
- `fireworks-tech-graph` from [yizhiyanhua-ai/fireworks-tech-graph](https://github.com/yizhiyanhua-ai/fireworks-tech-graph) at `8a6972b` (MIT).

The video skills also need Node, `ffmpeg` and Chrome. In a Claude Code cloud session, `reanimate` and `argo-guide` need `cdn.playwright.dev`, `explainroo`'s free voice and `earshot`'s listening need `huggingface.co`, and `real-sound` downloads its recordings from Freesound and Mixkit (`freesound.org`, `cdn.freesound.org`, `mixkit.co`, `assets.mixkit.co`). Add the ones you use to the environment's allowed hosts.
