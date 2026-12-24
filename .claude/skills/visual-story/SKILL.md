---
name: visual-story
description: >-
  Turn a story, tip or idea into a finished vertical video (Reels, TikTok, Shorts) without the user
  appearing on camera: Thai script, 2D or 3D animated characters that act it out (eat, sit, stand, walk, bow,
  look around, talk), Thai narration, captions, cover and post text, all with free tools. Use whenever the
  user wants a faceless video, an animated or cartoon explainer, a 2D or 3D character clip, or says things like
  "มีเรื่องอยากเล่าแต่ไม่อยากออกกล้อง", "ทำคลิปให้หน่อย", "ทำวิดีโอเล่าเรื่อง", "ทำการ์ตูน/แอนิเมชัน",
  "คลิปไม่เห็นหน้า", "พากย์เสียงให้ด้วย". Not for editing footage the user already filmed.
---

# visual-story

The user has something to tell and does not want to be filmed. They give the idea; you return a clip they
can post. Everything here is free: no accounts, no keys. Talk to them in their language, plainly.

`scripts/story.cjs` does the making. You write the script and direct the characters.

```bash
S=<this folder>/scripts/story.cjs
node $S voice  <story>   # narration, one file per scene   (needs: pip install edge-tts)
node $S styles <story>   # scene 1 in every look           -> out/styles.png
node $S cast   <story>   # the characters, front, side and pleased -> out/cast.jpg
node $S board  <story>   # storyboard: pictures, words, action -> out/board-1.jpg, ...
node $S sheet  <story>   # one still per scene             -> out/sheet.png
node $S motion <story>   # a frame every 0.4 s             -> out/motion.jpg
node $S video  <story>   # -> out/video.mp4 (1080x1920) and out/cover.jpg
```

It needs ffmpeg, Node and Playwright with Chromium. If `python3` lacks edge-tts, make a venv and point
`STORY_PYTHON` at its Python. A 30-second 3D clip takes roughly 7 minutes to render on 4 cores without a
graphics card, so run `video` in the background and settle everything with `sheet` and `motion` first.

## Standing rule: packed backgrounds

The owner of this skill wants every clip to have a full, detailed background, with no empty areas. Follow it without being
asked, in every scene:

- Use the packed sets with `cartoon`: `study`, `village`, `forest`, `sky` (see `references/directing.md`), and start from
  `examples/next-year-2d`. If a story needs another place, draw a new packed set in `scripts/scenery.js`.
- `studio` and other plain walls or floors are not acceptable. In another look, fill the frame with a detailed `backdrop`
  or many props.
- Fill the top, both sides, the floor and the foreground, and let small things move. Titles, captions and faces stay readable.
- Check `sheet` for bare areas before rendering, and fill any you find.

- Full does not mean loud: the set gets softer colours and thinner lines than the characters, so faces and words come first.

Only a direct request for a plain background overrides this.

## Iron rule (กฎเหล็ก): clips must earn followers so the page can earn money

The owner's first priority for every clip, in every look, without being asked: people follow, so the page can reach
monetization. Every script and every edit is judged by this. Before rendering, check all of these:

1. **First 2 seconds**: open on the result or a surprise, already moving. No greeting.
2. **Really teaches**: the viewer can do it afterwards. For software, show where to press and what to choose, step by step
   (`teach` kind `screen` in `sitcom`). Any length is fine, but every line is short and none is filler.
3. **Worth saving**: one card with the steps or the exact words to copy.
4. **Worth commenting**: one easy question, such as what they want taught free next.
5. **Worth following**: number the series ("ตอน 2/7"), say what the next clip brings, then ask for the follow out loud and
   on screen (`badge`, `follow`). Ask for the share last.
6. **Safe for monetization**: original script and pictures, no copied clips, music or logos, no near-duplicate posts; remind
   the user to turn on the platform's AI label.

Keep it true: promise only a next clip that is planned, say what costs money, and never tell the user or viewers that
follows or income are guaranteed.

## Steps

1. **Find the one thing the story says.** If the idea is thin, ask one question: what happened, or what do
   people get wrong? Check any fact you state (health, money, law) and phrase it no more strongly than the
   source does.
2. **Write the script**: 5-7 scenes, 20-45 seconds, unless the user wants everything in one clip:
   `examples/twelve-nights` is a 23-scene, step-by-step guide of 2 min 40 s. Thai narration runs near 11 consonants-and-vowels a
   second, so 30 seconds is about 6 lines of 45-60 characters. Scene 1 is the hook: a question or a
   surprise, already in motion on the first frame. One idea per scene. The last scene asks for something
   small. Write the way people talk; read it aloud in your head.
3. **Make the story folder** outside the skill, in the user's working directory: copy
   `examples/next-year-2d/story.json` and rewrite it. Read `references/directing.md` first; it lists every
   character, action, prop and set, and what makes acting readable.
4. **Voice, then look.** Run `voice` first because its length sets the timing of every scene. Run `styles`
   and show the picture so the user can choose, unless they already did.
5. **Check before rendering.** Look at `sheet` for layout and `motion` for acting. Fix what you see: a hand
   inside a head, a caption over a face, an action the scene ends before. Heed every `note:` printed.
6. **Render, watch, deliver.** Pull a few frames from the finished video and confirm it has sound. Send
   `video.mp4` and `cover.jpg`, with post text: a first line that works alone, 2-3 short lines, and 3-5
   specific hashtags.

For a longer story, or when the user wants to approve it first, show `cast` and `board` and wait for a yes before
rendering. `"name"` and `"note"` on a scene, and `"board": [0.1, 0.5, 0.9]` (which moments to picture), fill the cards;
`"name"` and `"about"` on a cast member do the same for `cast`.

If the user is away or said to just make it, choose for them, say what you chose, and deliver the clip.

## Looks

| Name | Feel | Good for |
|---|---|---|
| `cartoon` | 2D, flat colour and ink outlines | how-to, lists, longer explainers, anyone who asks for 2D; has packed scenery sets (`study`, `village`, `forest`, `sky`) |
| `clay` | soft hand-made clay | everyday life, food, family (the default) |
| `toon` | bold outlines, bright | jokes, kids, energy |
| `toy` | shiny vinyl figure | products, shops, trends |
| `paper` | folded low-poly | history, nature, calm explaining |
| `night` | moonlight and warm lamp | sleep, feelings, late-night stories |
| `popup` | a storybook that opens on a real desk; paper scenery springs up, pages really turn, the hero can jump out | a story with a journey, a strong ending, showing a printed product on the desk |
| `sitcom` | thick wobbly ink lines, loud packed sets, characters who bicker; lesson cards | jokes, teaching by conversation, a series with a cast (read `references/sitcom.md`) |

Characters really act in all eight; `popup` is built differently, so read `references/popup-book.md` before using it. `cartoon` is the same rig seen as a flat drawing. There are also five still-drawing looks, `sticker`, `sketch`, `pastel`,
`comic` and `chalk`, for diagrams and lists; drawings there only pop in, float or draw themselves, so do
not choose them when the user asked for movement. `references/flat-art.md` covers drawing for them.

## Voice

Set `"voice"` in story.json:

- `"scenes"`: one file per scene. `voice` makes them in `voice/auto/` with a Microsoft Edge voice: `th-TH-NiwatNeural` (male) or `th-TH-PremwadeeNeural` (female). The script text goes to
  Microsoft's free online service, which sometimes refuses one voice for a while; try the other. Match
  ครับ/ค่ะ to the voice. Where the voice misreads a word, give that scene a `"tts"` spelling.
- `"my-voice.m4a"`: the user's own recording of the whole script. Give them the lines to read with a
  one-second pause between scenes; the cuts land in those pauses. Per-scene phone recordings also work:
  save them as `voice/1.m4a` and so on, and use `"scenes"`. A recording there replaces the
  computer's version of that scene.
- left out: silent, with captions.

**Record once, use in every clip** (free, runs on this machine, uploads nothing). Ask the user for 6-12
seconds of clear speech in a quiet room and the exact words they said. Put the file in the story folder:
`"narrator": {"clone": "me.m4a", "cloneText": "คำที่พูดในไฟล์"}` with `"voice": "scenes"`, then run `voice`.
It needs `pip install torch torchaudio torchcodec --index-url https://download.pytorch.org/whl/cpu` and then
`pip install f5-tts`, in a venv named by `STORY_PYTHON`; the model is a 1.4 GB download on first use. Without
a graphics card each scene takes a few minutes, so run it in the background. Keep the sample for next time.
Let the user hear the result before rendering. The model is F5-TTS-THAI by VIZINTZOR, CC BY 4.0.

Say when a voice is computer-made if the user asks, and never clone anyone's voice but the user's own.

## The user's own pictures

Backgrounds (`backdrop`), a product (`shot`) and characters in several poses (`sprites`) can all come from the user;
`references/directing.md` gives the fields. Copy the files into the story folder, from wherever they keep them. A
single drawing of a character can only bounce and breathe: ask for 4-6 poses, on a transparent background. For
anything being sold, ask whether they may use the picture commercially, and do not commit their pictures to a public
repository.

## What it cannot do

Be straight about this when it matters: characters are stylised toys built from simple shapes, not
photoreal people, and cannot look like a specific person. Fingers do not move. New actions and props are a
few lines each in `scripts/actors.js`, so add what a story needs rather than bending the story.
