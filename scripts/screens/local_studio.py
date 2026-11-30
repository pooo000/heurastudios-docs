"""A throwaway Studio for the docs' screenshots: the real app (a checkout of heurastudios-app), run in this process on
127.0.0.1 with the stand-ins its own browser tests use: a trainer that takes seconds and no model. Answers come from
quarry.py. Nothing here touches production or a real account.

    python3 scripts/screens/local_studio.py --app ../heurastudios-app --state /tmp/heura-shots --port 8765

Prints the address and keeps serving until stopped. capture.py runs it for you.
"""
import argparse
import json
import os
import re
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent


def start(app, state, port=0, step_seconds=0.25):
    """-> (url, stop). step_seconds: how long each of the stand-in trainer's 12 steps takes, unless the state folder's
    step_seconds file says otherwise"""
    app = Path(app).resolve()
    sys.path.insert(0, str(app))
    sys.path.append(str(HERE))
    os.chdir(app)   # (the app reads web/ and its fixtures relative to itself)
    import config
    state = Path(state)
    config.STUDIO_DIR = state / "studio_data"
    os.environ["HEURA_MASTER_KEY_FILE"] = str(state / "keys" / "master.key")

    import web
    from http.server import ThreadingHTTPServer
    import threading
    from studio import bases, engine, training
    import quarry

    def lesson_answer(question):
        """a lesson's own answer (the examples the script makes, a fix): what a trained model would say"""
        lessons = {}
        for f in Path(config.STUDIO_DIR).rglob("examples.jsonl"):
            for line in f.read_text().splitlines():
                row = json.loads(line) if line.strip() else {}
                if row.get("q"):
                    lessons[row["q"]] = row.get("a")
        return quarry.lookup(question, lessons)

    class DemoEngine(engine.FakeEngine):
        """the stand-in model: Quarry's answers from quarry.py, by the version asked"""
        def generate(self, adapter_key, adapter_path, messages, stream=None, max_new_tokens=None, temperature=None,
                     avoid=None, names=False, base=None):
            base = base or bases.ARCHE
            self._settle(base)
            with self._turn():
                self.calls.append((adapter_key, messages))
                question = next((m.get("content", "") for m in reversed(messages or []) if m.get("role") == "user"), "")
                k = str(adapter_key or "base")
                m = re.search(r":v(\d+)$", k)
                stage = int(m.group(1)) if m else ("candidate" if ":round" in k else "base")
                question = question if isinstance(question, str) else ""
                brief = str((messages or [{}])[0].get("content", "")) if (messages or [{}])[0].get("role") == "system" else ""
                if stage == "candidate":   # (a round checks its lessons: their own answers come first)
                    reply = lesson_answer(question) or quarry.answer(question, stage, brief) or quarry.FALLBACK
                else:
                    reply = quarry.answer(question, stage, brief) or lesson_answer(question) or quarry.FALLBACK
                if os.environ.get("HEURA_SHOTS_LOG"):
                    with open(os.environ["HEURA_SHOTS_LOG"], "a") as log:
                        log.write(json.dumps({"key": str(adapter_key), "path": str(adapter_path), "q": question[:80],
                                              "a": reply[:60], "n": len(messages or []),
                                              "sys": str((messages or [{}])[0].get("content", ""))[:700]}) + "\n")
                words = reply.split(" ")
                if stream:
                    for i in range(1, len(words) + 1):
                        stream(" ".join(words[:i]))
                self.last_speed = f"{len(words)} words (stand-in)"
                return reply

    def runner(cmd, on_chunk):
        out = Path(cmd[cmd.index("--out") + 1])
        total = 12
        pace = state / "step_seconds"   # (capture.py holds a run part way to photograph it, then lets it go)
        for step in range(1, total + 1):
            waited = 0.0
            while waited < (float(pace.read_text()) if pace.exists() else step_seconds):
                time.sleep(0.05)
                waited += 0.05
            pct = 100 * step // total
            on_chunk(f"\r{pct:3d}%|{'#' * (pct // 10):<10}| {step}/{total} [00:{step:02d}<00:{total - step:02d}]")
            if step % 4 == 0:
                on_chunk("\n{'loss': '%.3f', 'epoch': '%.2f'}\n" % (2.2 / (1 + step / 4), step / total))
        out.mkdir(parents=True, exist_ok=True)
        (out / "adapter_config.json").write_text("{}")
        lora_file(out / "adapter_model.safetensors")
        return 0, False

    def lora_file(path, params=49_283_072):
        """a LoRA file the size of Heura Arche's (r=32, float32: about 49M parameters, 188 MiB), all zeros, written
        sparse so it takes no room on disk: the pages show its real size"""
        import struct
        header = json.dumps({"lora_A.weight": {"dtype": "F32", "shape": [params // 64, 64], "data_offsets": [0, 4 * params]}}).encode()
        header += b" " * (-len(header) % 8)
        with open(path, "wb") as f:
            f.write(struct.pack("<Q", len(header)) + header)
            f.truncate(8 + len(header) + 4 * params)

    engine.set_engine(DemoEngine())
    training.set_runner(runner, mix_fn=lambda: [])
    server_class = type("ShotsServer", (ThreadingHTTPServer,), {"request_queue_size": web.LISTEN_BACKLOG})
    srv = server_class(("127.0.0.1", port), web.make_handler(web.WebAgent(None)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    def stop():
        srv.shutdown()
        srv.server_close()
    return f"http://127.0.0.1:{srv.server_address[1]}", stop


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--app", required=True, help="a checkout of heurastudios-app")
    ap.add_argument("--state", required=True, help="a folder for this Studio's data (made if missing)")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--step-seconds", type=float, default=0.25)
    args = ap.parse_args()
    url, _ = start(args.app, args.state, args.port, args.step_seconds)
    print(json.dumps({"url": url}), flush=True)
    while True:
        time.sleep(3600)
