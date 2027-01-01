"""Optional loopback voice edition. Run with an installed HachiMic runtime.
No upstream service modifications, microphone, remote API, or persistent audio files.
"""
import json
import os
import secrets
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
ADDRESS = ("127.0.0.1", 8797)
HOST = "%s:%d" % ADDRESS
ORIGIN = "http://" + HOST


def japanese(engine, profile, text, audio, rate):
    """Use the model underneath HachiMic to set Japanese explicitly."""
    import numpy as np
    prompt = engine.model.create_voice_clone_prompt(
        ref_audio=(audio.samples(profile.pcm), rate), ref_text=profile.text,
        x_vector_only_mode=False)
    waves, hz = engine.model.generate_voice_clone(
        text=text, language="Japanese", voice_clone_prompt=prompt,
        max_new_tokens=min(768, 72 + len(text) * 12))
    if hz != rate or len(waves) != 1:
        raise ValueError("Invalid format")
    samples = np.asarray(waves[0], dtype=np.float32).squeeze()
    if samples.ndim != 1 or not samples.size or not np.isfinite(samples).all():
        raise ValueError("Invalid samples")
    return audio.wav(audio.encode(samples))


class Hachi:
    def __init__(self):
        from studio import audio, library, models, settings
        settings.validate_home()
        cfg = settings.config()
        self.profile = cfg.get("profile")
        if not settings.WINDOWS or self.profile not in settings.CATALOG["profiles"]:
            raise RuntimeError("请先用 Windows 版 HachiMic 的 voice.cmd 完成配音安装。")
        desc = settings.CATALOG["profiles"][self.profile]
        self.device = desc["device"]
        self.folder = models.locate(desc["model"], cfg, verify=True)
        if not self.folder:
            raise RuntimeError("找不到已校验的模型。请运行 voice.cmd doctor 检查。")
        self.library, self.audio, self.settings = library, audio, settings
        self.preset = models.preset(cfg)
        self.engine = None

    def book(self):
        # The official library reads saved, user-authorized profiles only.
        return self.library.Library(self.preset)

    def voices(self):
        return dict(profile=self.profile, voices=self.book().listing())

    def speak(self, key, text):
        from studio.torch_engine import TorchSpeech
        text = self.library.validate_text(text, limit=200)
        profile = self.book().get(key)
        if self.engine is None:
            self.engine = TorchSpeech(self.folder, self.device)
        return japanese(self.engine, profile, text, self.audio, self.settings.RATE)


class Bridge(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, page, engine):
        super().__init__(ADDRESS, Handler)
        self.key = secrets.token_hex(32)
        meta = '<meta name="astrorum-voice" content="' + self.key + '">'
        self.page = page.replace(b"<head>", b"<head>" + meta.encode(), 1)
        self.engine = engine
        self.busy = threading.Lock()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(12)

    def respond(self, value, code=200, mime="application/json; charset=utf-8"):
        if not isinstance(value, bytes):
            value = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(value)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        try:
            self.wfile.write(value)
        except OSError:
            pass

    def do_GET(self):
        if self.headers.get("Host") != HOST or self.path != "/":
            return self.respond({}, 404)
        self.respond(self.server.page, mime="text/html; charset=utf-8")

    def do_POST(self):
        if (self.headers.get("Host") != HOST or self.headers.get("Origin") != ORIGIN
                or self.headers.get("Sec-Fetch-Site", "same-origin") != "same-origin"
                or self.headers.get("X-Academia") != self.server.key
                or self.headers.get_content_type() != "application/json"
                or self.headers.get("Transfer-Encoding")):
            return self.respond({}, 403)
        if self.path not in ("/xingnai/say", "/xingnai/voices"):
            return self.respond({}, 404)
        try:
            length = int(self.headers.get("Content-Length", -1))
            if not 2 <= length <= 4096:
                raise ValueError()
            body = json.loads(self.rfile.read(length).decode())
            if not isinstance(body, dict):
                raise ValueError()
        except (ValueError, UnicodeError):
            return self.respond(dict(error="请求格式不正确"), 400)
        engine = self.server.engine
        try:
            if self.path == "/xingnai/voices":
                return self.respond(engine.voices())
            key, text = body.get("voice"), body.get("text")
            if (not isinstance(text, str) or not 1 <= len(text.strip()) <= 200
                    or not isinstance(key, str)
                    or not any(v["id"] == key for v in engine.voices()["voices"])):
                return self.respond(dict(error="请重新选择音色并输入 1–200 字。"), 400)
            if not self.server.busy.acquire(timeout=3):
                return self.respond(dict(error="上一句仍在合成，请稍后试听。"), 429)
            try:
                wav = engine.speak(key, text)
            finally:
                self.server.busy.release()
            return self.respond(wav, mime="audio/wav")
        except Exception as exc:
            print("HachiMic:", type(exc).__name__, flush=True)
            return self.respond(dict(error="请检查 HachiMic 模型、音色和可用内存。"), 503)


def main():
    source = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else HERE / "HachiMic"
    if not (source / "studio/torch_engine.py").is_file():
        raise RuntimeError("请将 HachiMic 文件夹拖到 Start-Voice.cmd 上。")
    sys.path.insert(0, str(source))
    from studio import settings
    exe = settings.runtime_path()
    if not exe.is_file():
        raise RuntimeError("请先运行 voice.cmd 安装配音环境。")
    if Path(sys.executable).resolve() != exe.resolve():
        return subprocess.call([str(exe), "-I", "-X", "utf8", str(Path(__file__).resolve()), str(source)])
    os.environ.update(HF_HUB_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1", TOKENIZERS_PARALLELISM="false")
    page = HERE / "Academia-Astrorum-Picta.html"
    if not page.exists():
        page = HERE / "Academia-Astrorum-Nova.html"
    if not page.exists():
        page = HERE.parent / "dist/Astra-Academy.html"
    print("正在校验 HachiMic 模型，请稍候。")
    with Bridge(page.read_bytes(), Hachi()) as server:
        print("打开 " + ORIGIN + "/  点击星奈调音，选取音色。按 Ctrl+C 退出。")
        webbrowser.open(ORIGIN + "/#/jp/quest")
        server.serve_forever()
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        pass
    except Exception as error:
        print("启动失败", error)
        sys.exit(1)
