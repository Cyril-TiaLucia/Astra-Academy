"""Build the offline edition with no third-party dependencies (Python 3.9+)."""
from pathlib import Path
import json
import base64

ROOT = Path(__file__).resolve().parent

def read(name):
    return (ROOT / name).read_text(encoding="utf-8")

def insert(source, token, value):
    if source.count(token) != 1:
        raise ValueError(f"Expected a single {token}")
    return source.replace(token, value, 1)

def curriculum():
    rows = []
    part = None
    for line in read("music/lessons.txt").splitlines():
        if line.startswith("# "):
            part = line[2:]
        elif line.strip():
            title, summary, detail, practice, q, a, b, c, correct, why, preset = line.split("|")
            root, shape = preset.split()
            if not part or not all(line.split("|")) or len({a,b,c}) != 3 or not 0 <= int(root) < 12:
                raise ValueError(title)
            rows.append(dict(id=len(rows)+1, part=part, title=title, summary=summary,
                             detail=detail, practice=practice, quiz=dict(q=q, choices=[a,b,c],
                             answer="ABC".index(correct), why=why), root=int(root), shape=shape))
    if len(rows) != 50 or len(set(r["title"] for r in rows)) != len(rows):
        raise ValueError("Expected 50 distinct chapters")
    return dict(meta=dict(module="music.guitar", version="4.2", targetChapters=50,
                          availableChapters=len(rows), fretboard=True), chapters=rows)

def theme(page):
    css = read("theme/academy.css")
    for name in ("dome", "study-window", "dean", "pupil"):
        picture = (ROOT / "theme" / (name + ".webp")).read_bytes()
        css = insert(css, "@@" + name.upper() + "@@", base64.b64encode(picture).decode("ascii"))
    crest = "".join(line.strip() for line in read("theme/crest.svg").splitlines())
    if "'" in crest or "</script" in crest:
        raise ValueError("Crest must be safe for an inline string")
    return insert(insert(page, "@@THEME@@", css), "@@CREST@@", crest)

def build():
    music = json.dumps(curriculum(),ensure_ascii=False,separators=(",",":")).replace("<",r"\u003c")
    data = insert(read("host/data.json"), '"@@GUITAR@@"', music)
    parts = [read(f"host/dictionary-{i}.json").strip() for i in range(1,4)]
    data = insert(data, '"@@DICTIONARY@@"', "[" + ",".join(p[1:-1] for p in parts) + "]")
    if len(json.loads(data)["dictionary"]["items"]) != 15000:
        raise ValueError("Dictionary fragments are incomplete")
    scripts = "\n".join(read(f"music/{name}.js") for name in ("core", "guitar", "sound", "workbench", "view"))
    scripts = insert(scripts, "@@TIA@@", base64.b64encode((ROOT/"music/tia.webp").read_bytes()).decode("ascii"))
    page = insert(theme(read("host/shell.html")), "@@MUSIC@@", scripts)
    page = insert(page, "@@CSS@@", read("music/music.css"))
    page = insert(page, "@@DATA@@", data)
    out = ROOT/"dist"/"Astra-Academy.html"
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(page.encode())
    print(out)

if __name__ == "__main__":
    build()
