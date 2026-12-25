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

## ha-ngern

หาเงินจากคลิปสอนฟรี: พิมพ์ `/ha-ngern` แล้ว Claude จะเลือกงานที่มีโอกาสได้เงินที่สุดหนึ่งงาน ทำให้เสร็จ และจดผลไว้ปรับรอบหน้า (ไม่รับประกันรายได้)

## phut-san

พูดสั้น กระชับ ได้ใจความ: พิมพ์ `/phut-san` หรือบอกว่า "พูดสั้นๆ" แล้วทุกคำตอบในแชตนั้นจะสั้นลง

## visual-story

Tell a story without going on camera: `.claude/skills/visual-story` turns an idea into a vertical video with 2D or 3D
characters that act it out, Thai narration, captions and a cover. All free tools, no accounts or keys.

Open this repo in Claude Code and say, for example, "ทำคลิป 30 วินาที เรื่องกินช้า ๆ ดีกว่า ไม่ต้องออกกล้อง".

- 13 looks: `sitcom`, a loud ink cartoon with a cast and lesson cards; `popup`, a storybook that opens on a desk; 2D `cartoon`; 3D `clay`, `toon`, `toy`, `paper`, `night`; flat `sticker`, `sketch`, `pastel`, `comic`, `chalk`
- 6 characters: cat, dog, rabbit, bear, girl, boy
- Voice: a free computer voice, your own recording, a free clone of your voice, or none

Needs `ffmpeg`, Node with Playwright, and `pip install edge-tts` for the computer voice. Bundles
[three.js](https://threejs.org) (MIT) and the Mitr, Mali and IBM Plex Sans Thai fonts (OFL).
