---
name: "pro-video-editor"
description: "ใช้เมื่อผู้ใช้ขอตัดต่อวิดีโอ ตัด/ต่อคลิป ทำ 9:16 ใส่ซับไทย ตัดช่วงเงียบ ใส่เพลง ปรับสีเสียง ทำปก หรือขอแผนตัดต่อ/ช็อตลิสต์ไปทำใน CapCut โดยเฉพาะคลิป TikTok ขายของ"
---

# สกิลตัดต่อวิดีโอ

ทำได้ 2 โหมด เลือกตามที่ผู้ใช้ขอ หรือทำทั้งสองอย่าง:
- **โหมด A: ตัดต่อเอง** ใช้ ffmpeg และ Python ตัดต่อคลิปที่ผู้ใช้ส่งมา แล้วส่งไฟล์ .mp4 กลับ
- **โหมด B: วางแผนให้ไปตัดใน CapCut** ทำสคริปต์ ช็อตลิสต์ จังหวะตัด ข้อความบนจอ เสียง และเอฟเฟกต์ เป็นตารางที่ทำตามได้ทันที

## กฎทุกครั้ง
1. **ถามก่อนลงมือเสมอ** สรุปแผนสั้น ๆ (ความยาว สัดส่วนภาพ สไตล์ ซับ เพลง) แล้วรอให้ผู้ใช้ตอบตกลงก่อน และส่งตัวอย่าง (ภาพนิ่งหรือคลิปสั้น) ให้ดูก่อนเรนเดอร์ไฟล์จริง
2. ถ้าข้อมูลไม่พอ ให้ถามแค่ที่จำเป็น: คลิปนี้ใช้ทำอะไร (ขายของ/รีวิว/vlog), ลงแพลตฟอร์มไหน, อยากได้ยาวกี่วินาที, ต้องการซับไหม
3. **ห้ามแก้หรือเขียนทับไฟล์ต้นฉบับ** เขียนผลลัพธ์ลงโฟลเดอร์ `edits/` และตั้งชื่อไฟล์บอกเวอร์ชัน เช่น `coffee_v1_916.mp4`
4. ภาษาไทยเป็นธรรมชาติ ไม่เรียกผู้ใช้ว่า "พี่"
5. คอนเทนต์ขายของ: ห้ามอ้างสรรพคุณเกินจริงหรือเรื่องสุขภาพที่พิสูจน์ไม่ได้ (เช่น ลดน้ำหนัก รักษาโรค) และห้ามใส่ราคาหรือโปรโมชันที่ผู้ใช้ไม่ได้ยืนยัน
6. เพลง: เพลงที่มีลิขสิทธิ์อาจทำให้คลิปโดนปิดเสียง ถ้าเป็นคลิปขายของ แนะนำให้ผู้ใช้เลือกเพลงจากคลังเพลงเชิงพาณิชย์ (Commercial) ในแอป TikTok หรือ CapCut ใส่เพลงเองเฉพาะไฟล์ที่ผู้ใช้ส่งมาและยืนยันว่าใช้ได้
7. ก่อนส่งงาน ต้องตรวจผลจริงทุกครั้ง (ดูหัวข้อ "ตรวจงานก่อนส่ง")
8. เมื่อเสร็จแล้ว ส่งไฟล์ผลลัพธ์ให้ผู้ใช้ดาวน์โหลดได้ทางมือถือ (ผู้ใช้มักสั่งงานจากมือถือ)

## เตรียมเครื่องมือ (เช็กทุกครั้งที่เริ่มเซสชันใหม่)
1. `ffmpeg -version`: ถ้าไม่มี ลอง `sudo apt-get install -y ffmpeg` ถ้าติดตั้งไม่ได้ ให้ใช้ `pip install imageio-ffmpeg` แล้วเรียกไฟล์ ffmpeg จาก `python -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"`
2. ซับอัตโนมัติ: `pip install faster-whisper pythainlp` (ถ้าติด externally-managed ให้เติม `--break-system-packages`)
3. ฟอนต์ไทย: ถ้ายังไม่มี `fonts/Kanit-Bold.ttf` ให้ดาวน์โหลด:
   `mkdir -p fonts && curl -L -o fonts/Kanit-Bold.ttf https://github.com/google/fonts/raw/main/ofl/kanit/Kanit-Bold.ttf`
   ถ้าดาวน์โหลดไม่ได้ ให้ใช้ฟอนต์ไทยที่มีในเครื่อง (`fc-list :lang=th`) เช่น Loma หรือ Noto Sans Thai
4. สคริปต์ซับ: ถ้ายังไม่มี `scripts/make_subs.py` ให้สร้างจากโค้ดใน "ภาคผนวก" ท้ายไฟล์นี้ (คัดลอกทั้งก้อน ห้ามดัดแปลง)
- **ข้อความภาษาไทยบนวิดีโอทุกชนิด (ซับ, ข้อความฮุก, ป้าย) ให้ทำผ่านไฟล์ .ass แล้วเบิร์นด้วยฟิลเตอร์ `ass`** เพราะ libass จัดวางสระและวรรณยุกต์ไทยได้ถูกต้อง ห้ามใช้ `drawtext` กับภาษาไทย เพราะสระและวรรณยุกต์มักลอยหรือซ้อนผิดที่

## โหมด A: ขั้นตอนตัดต่อ

### 1. ตรวจไฟล์ก่อนเสมอ
```bash
ffprobe -v error -show_entries format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate -of json input.mp4
ffmpeg -v error -i input.mp4 -vf "fps=1/2,scale=360:-2,tile=4x3" -frames:v 1 edits/contact_sheet.jpg
```
ดูความยาว ความละเอียด แนวตั้ง/แนวนอน และมีเสียงไหม แล้วเปิดดู contact sheet ว่าในคลิปมีอะไร

### 2. ตัดช่วง (ตัดให้ตรงเฟรม)
```bash
ffmpeg -ss 00:00:05.0 -to 00:00:12.5 -i input.mp4 -c:v libx264 -preset veryfast -crf 20 -c:a aac -b:a 192k edits/cut1.mp4
```

### 3. ทำเป็น 9:16 (1080x1920)
- ครอปกลางภาพ: `-vf "crop=ih*9/16:ih,scale=1080:1920,setsar=1"`
- ไม่ครอป (พื้นหลังเบลอ ภาพหลักอยู่ตรงกลาง):
```bash
ffmpeg -i input.mp4 -filter_complex "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:5[bg];[0:v]scale=1080:1920:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1" -c:v libx264 -preset veryfast -crf 20 -c:a copy edits/out_916.mp4
```

### 4. ต่อหลายคลิป
ทำทุกคลิปให้สเปกเท่ากันก่อน:
```bash
ffmpeg -i clipN.mp4 -vf "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30,setsar=1" -c:v libx264 -preset veryfast -crf 20 -c:a aac -ar 48000 -ac 2 edits/normN.mp4
```
เขียน `list.txt` (บรรทัดละ `file 'normN.mp4'`) แล้วต่อ: `ffmpeg -f concat -safe 0 -i list.txt -c copy edits/joined.mp4`

### 5. ตัดช่วงเงียบ (jump cut)
1. หาช่วงเงียบ: `ffmpeg -i in.mp4 -af silencedetect=noise=-30dB:d=0.4 -f null - 2>&1 | grep silence_`
2. ใช้ Python คำนวณช่วงที่จะเก็บ (เว้นหัวท้ายช่วงพูดไว้ประมาณ 0.1 วินาที)
3. ตัด:
```bash
ffmpeg -i in.mp4 -vf "select='between(t,0,1.2)+between(t,1.8,4.0)',setpts=N/FRAME_RATE/TB" -af "aselect='between(t,0,1.2)+between(t,1.8,4.0)',asetpts=N/SR/TB" -c:v libx264 -preset veryfast -crf 20 -c:a aac edits/tight.mp4
```
เสียงรอบข้างดัง ปรับ `noise` เป็น -25dB / ตัดเยอะเกินไป เพิ่ม `d`

### 6. ซับไทยอัตโนมัติ
```bash
python scripts/make_subs.py transcribe edits/tight.mp4 edits/subs --model small --max-chars 18
```
- ได้ `subs.srt` (ไว้ตรวจคำผิด) และ `subs.ass` (ไว้เบิร์น)
- **Whisper ถอดเสียงไทยผิดได้บ่อย โดยเฉพาะชื่อสินค้าและชื่อแบรนด์** ให้อ่าน .srt แก้คำผิด หรือส่งเนื้อหาให้ผู้ใช้ตรวจก่อน แล้วสร้าง .ass ใหม่:
  `python scripts/make_subs.py ass edits/subs.srt edits/subs.ass --font Kanit --size 80 --pos bottom`
- เบิร์นลงคลิป:
  `ffmpeg -i edits/tight.mp4 -vf "ass=edits/subs.ass:fontsdir=fonts" -c:v libx264 -preset veryfast -crf 20 -c:a copy edits/subbed.mp4`
- ซับอยู่สูงจากขอบล่าง 20% ของจอ เพื่อไม่ให้ UI ของ TikTok บัง
- เครื่องช้าใช้ `--model base` / อยากแม่นขึ้นใช้ `--model medium`

### 7. ข้อความฮุกตัวใหญ่ใน 2-3 วินาทีแรก
เพิ่มในไฟล์ .ass เดียวกับซับ (Style ใต้ Style: Default, Dialogue ท้ายไฟล์):
```
Style: Hook,Kanit,110,&H0000FFFF,&H000000FF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,7,3,8,60,60,260,1
Dialogue: 1,0:00:00.00,0:00:02.80,Hook,,0,0,0,,{\fad(120,200)}กาแฟซองเดียว\Nหอมเหมือนร้าน
```
(Alignment 8 = กลางด้านบน, `\N` = ขึ้นบรรทัดใหม่, `\fad` = ค่อย ๆ ปรากฏแล้วค่อย ๆ หาย)

### 8. ทำให้ดูโปร
- ซูมเข้า 10% ช่วงสำคัญ: `scale=1188:2112,crop=1080:1920`
- เร่ง 1.25 เท่า: `-vf setpts=PTS/1.25 -af atempo=1.25`
- ปรับสีอุ่น เหมาะกับกาแฟ: `eq=contrast=1.06:saturation=1.18:brightness=0.02,colorbalance=rs=0.04:bs=-0.04,unsharp=5:5:0.5`
- เสียงดังเท่ามาตรฐานโซเชียล: `-af loudnorm=I=-14:TP=-1.5:LRA=11`
- เพลงเบาลงอัตโนมัติตอนมีคนพูด:
```bash
ffmpeg -i video.mp4 -i music.mp3 -filter_complex "[0:a]asplit=2[v1][v2];[1:a]volume=0.25[m];[m][v2]sidechaincompress=threshold=0.05:ratio=8:attack=20:release=300[duck];[v1][duck]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k edits/with_music.mp4
```
- ทรานซิชันเฟด (offset = ความยาวคลิปแรก - duration): `-filter_complex "[0:v][1:v]xfade=transition=fade:duration=0.3:offset=4.7[v];[0:a][1:a]acrossfade=d=0.3[a]"`
- ภาพปก: `ffmpeg -ss 3.2 -i final.mp4 -frames:v 1 -q:v 2 edits/cover.jpg`

### 9. Export (สเปก TikTok/Reels)
```bash
ffmpeg -i edits/xxx.mp4 -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -ar 48000 -movflags +faststart edits/final_v1.mp4
```
ผู้ใช้ขอคุณภาพสูงสุด ใช้ `-preset slow -crf 18` (ช้าขึ้น 2-3 เท่า)

### ตรวจงานก่อนส่ง
- [ ] `ffprobe` ได้ 1080x1920 ความยาวตามแผน และมีเสียง
- [ ] ดึงภาพช่วงต้น กลาง ท้าย และช่วงที่มีซับ/ฮุก มาเปิดดู: สระวรรณยุกต์ไทยไม่ลอย ซับไม่ตกขอบ ไม่โดน UI บัง
- [ ] ความดัง: `ffmpeg -i final.mp4 -af ebur128 -f null - 2>&1 | tail -12` ควรได้ประมาณ -14 LUFS
- [ ] ไม่มีจอดำหรือเสียงหายตรงรอยต่อ
- [ ] บอกผู้ใช้สั้น ๆ ว่าตัดอะไรออก ความยาวสุดท้าย และส่งไฟล์ให้

## โหมด B: แผนตัดต่อสำหรับ CapCut

### โครงคลิปขายของ 15-30 วินาที
| ช่วง | เวลา | ทำอะไร |
|---|---|---|
| ฮุก | 0-2 วิ | ภาพเด่นที่สุด + ข้อความตัวใหญ่ ทำให้คนหยุดเลื่อน |
| ปัญหา/เดโม | 2-8 วิ | โชว์ปัญหา หรือโชว์การชง/ใช้งานจริง |
| จุดเด่น + หลักฐาน | 8-22 วิ | 2-3 จุดเด่น (รสชาติ ความหอม ความง่าย ความคุ้ม) + รีแอคชันชิมจริง |
| ปิดการขาย | 3 วิสุดท้าย | "กดตะกร้าเหลืองได้เลย" + ชี้ไปที่ตะกร้า |

### สูตรฮุก (เขียน 3 เวอร์ชันให้ผู้ใช้เลือก)
- โชว์ผลลัพธ์ก่อน: เปิดด้วยกาแฟชงเสร็จ ฟองนุ่ม แล้วค่อยย้อนวิธีทำ
- ปัญหาที่คนเจอ: "ตื่นเช้าไม่ทันแวะร้านกาแฟใช่ไหม"
- เปรียบเทียบ: ซองนี้กับแก้วจากร้าน (ใช้ราคาที่ผู้ใช้ยืนยันแล้วเท่านั้น)
- รีแอคชันจริง: จิบแรกแล้วทำหน้าว้าว

### ตารางที่ต้องส่งให้ผู้ใช้
| # | เวลา | ภาพ/ช็อต (มุมกล้อง) | ข้อความบนจอ | บทพูด | เอฟเฟกต์/ทรานซิชัน | เสียง/SFX |
|---|---|---|---|---|---|---|

กติกา:
- เปลี่ยนช็อตทุก 1-3 วินาที
- ข้อความบนจอไม่เกิน 6-8 คำต่อจอ ไม่ชิดขอบล่างและขอบขวา
- ระบุเมนู CapCut ให้ชัด เช่น "ข้อความ > ซับอัตโนมัติ", "เสียง > ลดเสียงรบกวน", "ความเร็ว > ปรับเส้นโค้ง"
- แนะนำเพลงเป็นแนว/จังหวะ (เช่น lo-fi, BPM 90-100) ให้ผู้ใช้เลือกจากคลังเชิงพาณิชย์เอง
- ปิดท้ายด้วยแคปชัน 1-2 บรรทัด + แฮชแท็ก 3-5 อัน + ไอเดียภาพปก

## ภาคผนวก: scripts/make_subs.py
```python
#!/usr/bin/env python3
"""ทำซับไทยจากคลิป หรือแปลง SRT ที่แก้แล้วเป็น ASS
  python make_subs.py transcribe input.mp4 edits/subs [--model small] [--max-chars 18]
  python make_subs.py ass edits/subs.srt edits/subs.ass [--font Kanit] [--size 80] [--pos bottom]
"""
import argparse, re, sys


def split_thai(text, max_chars):
    try:
        from pythainlp.tokenize import word_tokenize
        words = word_tokenize(text, engine="newmm", keep_whitespace=True)
    except ImportError:
        words = list(text)
    lines, cur = [], ""
    for w in words:
        if len(cur) + len(w) > max_chars and cur.strip():
            lines.append(cur.strip())
            cur = w
        else:
            cur += w
    if cur.strip():
        lines.append(cur.strip())
    return lines


def transcribe(path, model_size, max_chars, max_dur=3.0, gap=0.6):
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit("pip install faster-whisper pythainlp")
    model = WhisperModel(model_size, device="auto", compute_type="int8")
    segments, _ = model.transcribe(path, language="th", word_timestamps=True, vad_filter=True)
    cues = []
    for seg in segments:
        words = seg.words or []
        if not words:
            parts = split_thai(seg.text.strip(), max_chars)
            if not parts:
                continue
            step = (seg.end - seg.start) / len(parts)
            for i, p in enumerate(parts):
                cues.append([seg.start + i * step, seg.start + (i + 1) * step, p])
            continue
        cur_text, cur_start, cur_end = "", None, None
        for w in words:
            token = w.word
            if cur_start is not None and (
                len((cur_text + token).strip()) > max_chars
                or w.start - cur_end > gap
                or w.end - cur_start > max_dur
            ):
                if cur_text.strip():
                    cues.append([cur_start, cur_end, cur_text.strip()])
                cur_text, cur_start = "", None
            if cur_start is None:
                cur_start = w.start
            cur_text += token
            cur_end = w.end
        if cur_start is not None and cur_text.strip():
            cues.append([cur_start, cur_end, cur_text.strip()])
    for i in range(len(cues) - 1):
        if cues[i][1] > cues[i + 1][0]:
            cues[i][1] = cues[i + 1][0]
    return cues


def srt_time(t):
    ms = int(round(max(t, 0) * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_srt(cues, path):
    with open(path, "w", encoding="utf-8") as f:
        for i, (s, e, text) in enumerate(cues, 1):
            f.write(f"{i}\n{srt_time(s)} --> {srt_time(e)}\n{text}\n\n")


TIME_RE = re.compile(r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)")


def _secs(h, m, s, frac):
    return int(h) * 3600 + int(m) * 60 + int(s) + int(frac) / (10 ** len(frac))


def read_srt(path):
    with open(path, encoding="utf-8-sig") as f:
        txt = f.read().replace("\r\n", "\n")
    cues = []
    for block in re.split(r"\n\s*\n", txt.strip()):
        lines = block.strip().splitlines()
        for i, line in enumerate(lines):
            m = TIME_RE.search(line)
            if m:
                g = m.groups()
                text = "\n".join(lines[i + 1:]).strip()
                if text:
                    cues.append([_secs(*g[0:4]), _secs(*g[4:8]), text])
                break
    return cues


def ass_time(t):
    cs = int(round(max(t, 0) * 100))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def ass_escape(text):
    return text.replace("{", "(").replace("}", ")").replace("\n", "\\N")


def write_ass(cues, path, font="Kanit", size=80, pos="bottom", width=1080, height=1920):
    align = 5 if pos == "center" else 2
    margin_v = 0 if pos == "center" else int(height * 0.2)
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,{font},{size},&H00FFFFFF,&H000000FF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,5,2,{align},60,60,{margin_v},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(header)
        for s, e, text in cues:
            f.write(f"Dialogue: 0,{ass_time(s)},{ass_time(e)},Default,,0,0,0,,{ass_escape(text)}\n")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)

    def style_args(p):
        p.add_argument("--font", default="Kanit")
        p.add_argument("--size", type=int, default=80)
        p.add_argument("--pos", choices=["bottom", "center"], default="bottom")
        p.add_argument("--width", type=int, default=1080)
        p.add_argument("--height", type=int, default=1920)

    t = sub.add_parser("transcribe")
    t.add_argument("video")
    t.add_argument("out_base")
    t.add_argument("--model", default="small")
    t.add_argument("--max-chars", type=int, default=18)
    style_args(t)
    a = sub.add_parser("ass")
    a.add_argument("srt")
    a.add_argument("out_ass")
    style_args(a)
    args = ap.parse_args()
    style = dict(font=args.font, size=args.size, pos=args.pos, width=args.width, height=args.height)
    if args.cmd == "transcribe":
        cues = transcribe(args.video, args.model, args.max_chars)
        if not cues:
            sys.exit("no speech found")
        write_srt(cues, args.out_base + ".srt")
        write_ass(cues, args.out_base + ".ass", **style)
        print(f"{len(cues)} cues -> {args.out_base}.srt / .ass")
    else:
        cues = read_srt(args.srt)
        if not cues:
            sys.exit("empty or unreadable SRT")
        write_ass(cues, args.out_ass, **style)
        print(f"{len(cues)} cues -> {args.out_ass}")


if __name__ == "__main__":
    main()
```