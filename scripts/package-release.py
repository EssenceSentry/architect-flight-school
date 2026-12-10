"""Package the desktop offline app, installable static site and private classroom."""
import argparse
import json
import re
from pathlib import Path
from shutil import copy2
from zipfile import ZIP_DEFLATED, ZipFile

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
out = parser.parse_args().output.resolve()
out.mkdir(parents=True, exist_ok=True)
root = Path(__file__).resolve().parents[1]
built = root / "dist"
shell = "architect-flight-school.html"
web_shell = built / "classroom.html"
match = re.search(r'<script type="application/json" id="plate-index">([^<]+)</script>',
                  web_shell.read_text())
if match is None:
    raise ValueError("Missing illustration manifest in the classroom build")
packs = json.loads(match.group(1))["files"]
assets = ["app.webmanifest", "sw.js", *[f"icons/flight-{size}.png" for size in (180, 192, 512)]]
copy2(built / shell, out / shell)
for edition in ("pwa", "classroom"):
    target = out / f"architect-flight-school-{edition}.zip"
    with ZipFile(target, "w", ZIP_DEFLATED, compresslevel=9) as archive:
        prefix = "" if edition == "pwa" else "architect-flight-school/"
        html = ((built / "pages.html") if edition == "pwa" else web_shell).read_bytes()
        archive.writestr(prefix + shell, html)
        for name in [*packs, *assets]:
            archive.write(built / name, prefix + name)
        if edition == "pwa":
            archive.writestr("index.html", html)
        else:
            archive.write(built / "server/study-schema.mjs", prefix + "dist/server/study-schema.mjs")
            for name in ("README.md", "docs/exam-coverage.md", "public/infographics/1.1--0.webp", "Start Flight School.command",
                         "Start Mobile Classroom.command", "server/classroom.mjs", "server/mobile.mjs", "server/tutor-protocol.json"):
                archive.write(root / name, prefix + name)
    with ZipFile(target) as archive:
        assert archive.testzip() is None
        assert archive.read(prefix + shell) == html
        for name in packs:
            assert archive.read(prefix + name) == (built / name).read_bytes()
        if edition == "classroom":
            assert archive.getinfo(prefix + "Start Mobile Classroom.command").external_attr >> 16 & 0o111
