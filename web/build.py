#!/usr/bin/env python3
"""Inline the sources into single-file HTML builds.
dist/index.html          -> web / artifact build (loads Barlow from Google Fonts, falls back to system fonts)
dist/android/index.html  -> offline Android build (no external requests at all),
                           also copied to app/src/main/assets/www/index.html when run inside the Android project"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
ORDER = ["exercises.js", "engine.js", "presets.js", "store.js", "ui.js", "app.js", "views.js", "main.js"]
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600;700&display=swap" rel="stylesheet">')


def build(fonts: bool) -> str:
    css = (SRC / "styles.css").read_text()
    js = "\n".join(f"/* ---- {n} ---- */\n" + (SRC / n).read_text() for n in ORDER)
    if "</script" in js.lower():
        sys.exit("script text must not contain </script")
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#111315">
<meta name="description" content="Overload: an adaptive workout tracker.">
<title>Overload</title>
{FONTS if fonts else ''}
<style>
{css}
</style>
</head>
<body>
<div id="root"><div style="padding:48px 20px;font:600 18px system-ui;color:#888">Loading Overload</div></div>
<script>
(function () {{
'use strict';
{js}
}})();
</script>
</body>
</html>
"""


if __name__ == "__main__":
    out = ROOT / "dist"
    (out / "android").mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(build(True))
    (out / "android" / "index.html").write_text(build(False))
    assets = ROOT.parent / "app" / "src" / "main" / "assets" / "www"
    if assets.parent.exists():
        assets.mkdir(parents=True, exist_ok=True)
        (assets / "index.html").write_text(build(False))
        print("updated", assets / "index.html")
    print("built", (out / "index.html").stat().st_size, "bytes")
