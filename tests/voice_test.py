"""Contract tests with dummy PCM, no microphones, model or private profile."""
import io
import json
import pathlib
import sys
import threading
import unittest
import wave
from http.client import HTTPConnection
from types import SimpleNamespace

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from voice.xingnai import ADDRESS, ORIGIN, Bridge, japanese


def pcm_wav(raw):
    out = io.BytesIO()
    with wave.open(out, "wb") as reply:
        reply.setparams((1, 2, 24000, 0, "NONE", ""))
        reply.writeframes(raw)
    return out.getvalue()


class Fake:
    def voices(self):
        return {"profile": "test-cpu", "voices": [{"id": "sample", "name": "模拟音色"}]}

    def speak(self, key, text):
        assert key == "sample"
        return pcm_wav(bytes(7200))


class Contract(unittest.TestCase):
    def test_model(self):
        audio = SimpleNamespace(samples=lambda b: b, encode=lambda a: bytes(a.size * 2), wav=pcm_wav)
        def clone(**options):
            self.assertEqual(options["language"], "Japanese")
            self.assertEqual(options["text"], "おはよう")
            self.assertEqual(options["voice_clone_prompt"]["ref_audio"], (b"sample", 24000))
            return [[0.0, .01, -.01]], 24000
        engine = SimpleNamespace(model=SimpleNamespace(
            create_voice_clone_prompt=lambda **options: options, generate_voice_clone=clone))
        wavefile = japanese(engine, SimpleNamespace(pcm=b"sample", text="テスト"), "おはよう", audio, 24000)
        self.assertTrue(wavefile.startswith(b"RIFF"))

    def test_loopback(self):
        with Bridge(b"<head></head>", Fake()) as bridge:
            task = threading.Thread(target=bridge.serve_forever, daemon=True)
            task.start()
            try:
                def call(route, body=None, change=None):
                    conn = HTTPConnection(*ADDRESS, timeout=4)
                    try:
                        headers = {"Content-Type": "application/json", "Origin": ORIGIN,
                                   "X-Academia": bridge.key}
                        headers.update(change or {})
                        conn.request("POST" if body is not None else "GET", route,
                                     json.dumps(body) if body is not None else None, headers)
                        reply = conn.getresponse()
                        return reply.status, reply.read()
                    finally:
                        conn.close()
                self.assertIn(bridge.key.encode(), call("/")[1])
                self.assertEqual(call("/other")[0], 404)
                path = "/xingnai/say"
                phrase = {"text": "きょう", "voice": "sample"}
                self.assertEqual(call(path, phrase, {"Origin": "null"})[0], 403)
                self.assertEqual(call(path, phrase, {"X-Academia": ""})[0], 403)
                self.assertEqual(call(path, phrase, {"Host": "other"})[0], 403)
                self.assertIn(b"sample", call("/xingnai/voices", {})[1])
                self.assertEqual(call(path, dict(phrase, voice="other"))[0], 400)
                self.assertEqual(call(path, dict(phrase, text="x"*201))[0], 400)
                self.assertEqual(call(path, phrase)[1][:4], b"RIFF")
            finally:
                bridge.shutdown()
                task.join()


if __name__ == "__main__":
    if "--fixture" in sys.argv:
        page = pathlib.Path(__file__).resolve().parents[1] / "dist" / "Astra-Academy.html"
        with Bridge(page.read_bytes(), Fake()) as bridge:
            print("Ready", flush=True)
            bridge.serve_forever()
    else:
        unittest.main()
