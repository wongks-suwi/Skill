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
