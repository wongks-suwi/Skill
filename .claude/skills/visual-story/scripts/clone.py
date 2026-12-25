"""Narration in the user's own voice, made on this machine with F5-TTS-THAI (free, CC BY 4.0).
Needs: pip install f5-tts, and about 1.4 GB for the model on first use. Nothing is uploaded.
stdin: {"ref","refText","speed","items":[{"text","out","mood"}]}, writes a wav per item."""
import json, sys

import soundfile as sf
from cached_path import cached_path
from f5_tts.api import F5TTS

job = json.load(sys.stdin)
repo = "hf://VIZINTZOR/F5-TTS-THAI/"
tts = F5TTS(model="F5TTS_Base", ckpt_file=job.get("model") or str(cached_path(repo + "model_1000000.pt")),
            vocab_file=job.get("vocab") or str(cached_path(repo + "vocab.txt")))
for i in job["items"]:
    # A fixed seed gives the same reading each time, so re-running one scene does not change the others.
    wav, rate, _ = tts.infer(job["ref"], job["refText"], i["text"], seed=job.get("seed", 7),
                             speed=i.get("speed") or job.get("speed") or 1.0, show_info=lambda *a: None)
    if i.get("mood", "calm") != "calm":
        from mood import feel
        wav = feel(wav, rate, i["mood"])
    sf.write(i["out"], wav, rate)
    print(i["out"], file=sys.stderr, flush=True)
