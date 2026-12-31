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

The video skills also need Node, `ffmpeg` and Chrome. In a Claude Code cloud session, `reanimate` and `argo-guide` need `cdn.playwright.dev`, `explainroo`'s free voice and `earshot`'s listening need `huggingface.co`, and `real-sound` downloads its recordings from Freesound and Mixkit (`freesound.org`, `cdn.freesound.org`, `mixkit.co`, `assets.mixkit.co`). Add the ones you use to the environment's allowed hosts.
