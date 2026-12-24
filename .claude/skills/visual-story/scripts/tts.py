"""Free Thai narration through Microsoft Edge's online voices (pip install edge-tts; no account or key).
stdin: {"voice","rate","pitch","items":[{"text","out","voice","rate","pitch"}]}. Writes each mp3, prints the word timings as JSON."""
import asyncio, json, os, sys

import certifi
# Behind a TLS proxy the extra CA is named by these variables; edge-tts itself only looks at certifi.
ca = next((os.environ[k] for k in ("SSL_CERT_FILE", "REQUESTS_CA_BUNDLE", "NODE_EXTRA_CA_CERTS")
           if os.path.isfile(os.environ.get(k, ""))), None)
if ca:
    certifi.where = lambda: ca
import edge_tts


async def speak(job, item):
    c = edge_tts.Communicate(item["text"], item.get("voice") or job["voice"], rate=item.get("rate") or job.get("rate", "+0%"),
                             pitch=item.get("pitch") or job.get("pitch", "+0Hz"), boundary="WordBoundary")
    words = []
    with open(item["out"], "wb") as f:
        async for x in c.stream():
            if x["type"] == "audio":
                f.write(x["data"])
            elif x["type"] == "WordBoundary":
                words.append([x["offset"] / 1e7, x["duration"] / 1e7, x["text"]])
    return words


async def main():
    job = json.load(sys.stdin)
    gate = asyncio.Semaphore(3)

    async def one(i):
        async with gate:
            for n in range(3):  # the free service drops a connection now and then
                try:
                    return await speak(job, i)
                except Exception:
                    if n == 2:
                        raise
                    await asyncio.sleep(1 + n)
    print(json.dumps(await asyncio.gather(*[one(i) for i in job["items"]]), ensure_ascii=False))

asyncio.run(main())
