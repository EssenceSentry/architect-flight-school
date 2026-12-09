"""Package the desktop offline app, installable static site and private classroom."""
import argparse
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
assets = ["app.webmanifest", "sw.js", *[f"icons/flight-{size}.png" for size in (180, 192, 512)]]
copy2(built / shell, out / shell)
for edition in ("pwa", "classroom"):
    target = out / f"architect-flight-school-{edition}.zip"
    with ZipFile(target, "w", ZIP_DEFLATED, compresslevel=9) as archive:
        prefix = "" if edition == "pwa" else "architect-flight-school/"
        for name in [shell, *assets]:
            archive.write(built / name, prefix + name)
        if edition == "pwa":
            archive.write(built / shell, "index.html")
        else:
            archive.write(built / "server/study-schema.mjs", prefix + "dist/server/study-schema.mjs")
            for name in ("README.md", "docs/exam-coverage.md", "Start Flight School.command",
                         "Start Mobile Classroom.command", "server/classroom.mjs", "server/mobile.mjs"):
                archive.write(root / name, prefix + name)
    with ZipFile(target) as archive:
        assert archive.testzip() is None
        assert archive.read(prefix + shell) == (out / shell).read_bytes()
        if edition == "classroom":
            assert archive.getinfo(prefix + "Start Mobile Classroom.command").external_attr >> 16 & 0o111
