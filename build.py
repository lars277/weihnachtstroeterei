#!/usr/bin/env python3
"""Baut index.html (eine einzige, offline-taugliche Datei) aus src/.

    python3 build.py
"""
import base64
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
YEAR_NOW = 2026

FONTS = [
    ("Lora", "italic", 400), ("Lora", "italic", 600), ("Lora", "italic", 700),
    ("Lora", "normal", 400), ("Lora", "normal", 600), ("Lora", "normal", 700),
    ("Nunito", "normal", 600), ("Nunito", "normal", 700), ("Nunito", "normal", 800),
]

ICONS = {
    "star": '<path d="M12 2.6l2.85 6 6.55.8-4.85 4.55 1.25 6.5L12 17.2l-5.8 3.25 1.25-6.5L2.6 9.4l6.55-.8z"/>',
    "info": '<path fill-rule="evenodd" d="M12 2a10 10 0 110 20 10 10 0 010-20zm1 8h-2v7h2zm0-3.5h-2v2h2z"/>',
    "chev": '<path d="M6.7 8.3L12 13.6l5.3-5.3 1.4 1.4L12 16.4 5.3 9.7z"/>',
    "check": '<path d="M9.5 16.2L5.3 12l-1.4 1.4 5.6 5.6L20.1 8.4 18.7 7z"/>',
    "list": '<path d="M4 5.5h2.5V8H4zm4.5 0H20V8H8.5zM4 10.75h2.5v2.5H4zm4.5 0H20v2.5H8.5zM4 16h2.5v2.5H4zm4.5 0H20v2.5H8.5z"/>',
    "dice": '<path fill-rule="evenodd" d="M5.5 3h13A2.5 2.5 0 0121 5.5v13a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 18.5v-13A2.5 2.5 0 015.5 3zM8 6.3a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4zm8 0a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4zm-4 4a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4zm-4 4a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4zm8 0a1.7 1.7 0 100 3.4 1.7 1.7 0 000-3.4z"/>',
    "x": '<path d="M6.4 5L5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z"/>',
    "heart": '<path d="M12 21s-7.4-4.5-9.5-9.1C1 8.4 3.1 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.8 0 5.9 3.9 4.4 7.4C19.4 16.5 12 21 12 21z"/>',
    "note": '<path d="M9 3.5v10.3a3.6 3.6 0 102 3.2V8.2h6.5V3.5z"/>',
    "note1": '<path d="M11 2.5h2c.4 2.6 2 3.8 3.6 5.1 1.7 1.4 3 3.2 2.1 6.2-.3-2.3-1.9-3.7-4.1-4.2-.6-.1-1.1-.2-1.6-.2v8.3a3.9 3.4-18 11-2-3V2.5z"/>',
    "note2": '<path d="M8.4 6.6L20.6 3.4v12.1a3.4 2.9-18 11-2-2.6V8.1L10.4 10.1v8.4a3.4 2.9-18 11-2-2.6z"/>',
    "doc": '<path fill-rule="evenodd" d="M6 2h8.5L20 7.5V20a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2zm7.5 1.8V8.5h4.7zM7 12h10v1.6H7zm0 3.5h10v1.6H7z"/>',
    "moon": '<path d="M20.2 14.6A8.6 8.6 0 019.4 3.8a8.6 8.6 0 1010.8 10.8z"/>',
}


def esc(s):
    return html.escape(s, quote=True)


def b64(path):
    return base64.b64encode(path.read_bytes()).decode("ascii")


def font_css():
    out = []
    for fam, style, weight in FONTS:
        f = SRC / "assets" / f"{fam.lower()}-{style}-{weight}.woff2"
        out.append(
            "@font-face{font-family:'%s';font-style:%s;font-weight:%d;font-display:swap;"
            "src:url(data:font/woff2;base64,%s) format('woff2')}" % (fam, style, weight, b64(f))
        )
    return "\n".join(out)


def icon_sprite():
    syms = "".join(f'<symbol id="i-{k}" viewBox="0 0 24 24">{v}</symbol>' for k, v in ICONS.items())
    return f'<svg width="0" height="0" style="position:absolute" aria-hidden="true">{syms}</svg>'


def ico(name):
    return f'<svg class="ico" aria-hidden="true"><use href="#i-{name}"/></svg>'


def info_box(s):
    rows = "".join(f"<dt>{esc(k)}</dt><dd>{esc(v)}</dd>" for k, v in s["credits"])
    pills = []
    if s.get("year"):
        pills.append(f'<span class="pill">🕰️ {YEAR_NOW - s["year"]} Jahre alt</span>')
    if s.get("origin"):
        pills.append(f'<span class="pill">📍 {esc(s["origin"])}</span>')
    return (
        f'<div class="info" id="info-{s["nr"]}"><div class="info__wrap"><div class="info__box">'
        f'<dl class="info__credits">{rows}</dl>'
        f'<div class="info__meta">{"".join(pills)}</div>'
        f'<p class="info__fact"><b>Wusstest du?</b>{esc(s["fact"])}</p>'
        f"</div></div></div>"
    )


def actions(s):
    tune = s["type"] == "tune"
    what = "das Stück" if tune else "das Lied"
    done = "Gehört" if tune else "Mitgesungen"
    return (
        '<div class="actions">'
        f'<button class="chip chip--info" type="button" aria-expanded="false" aria-controls="info-{s["nr"]}">'
        f'{ico("info")}<span>Über {what}</span></button>'
        f'<button class="chip chip--stamp" type="button" aria-pressed="false" data-nr="{s["nr"]}">'
        f'{ico("check")}<span>{done}</span></button>'
        "</div>"
    )


def stamp(s):
    if s["type"] == "tune":
        return '<span class="stamp" aria-hidden="true"><span><b>♪</b>gehört</span></span>'
    return '<span class="stamp" aria-hidden="true"><span><b>♥</b>gesungen</span></span>'


def song_html(s):
    nr = s["nr"]
    if s["type"] == "tune":
        return (
            f'<article class="tune reveal" id="nr-{nr}" data-nr="{nr}">{stamp(s)}'
            f'<div class="tune__row"><span class="tune__nr">{nr}</span><h2 class="tune__title">{esc(s["title"])}</h2></div>'
            '<span class="tune__hint"><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>zum Zuhören &amp; Mitsummen</span>'
            f'<p class="tune__src">{esc(s["src"])}</p>'
            f"{actions(s)}{info_box(s)}</article>"
        )
    verses = []
    for v in s["verses"]:
        lines = []
        for ln in v["lines"]:
            cls = "l" + (" l--ref" if ln.get("ref") else "") + (" l--hint" if ln.get("hint") else "")
            lines.append(f'<span class="{cls}">{esc(ln["t"])}</span>')
        vcls = "verse verse--ref" if v["ref"] else "verse"
        verses.append(
            f'<div class="{vcls}"><span class="verse__label">{esc(v["label"])}</span>'
            f'<p class="verse__lines">{"".join(lines)}</p></div>'
        )
    finale = s.get("finale")
    kicker = '<p class="finale-kicker">Zum Schluss singen wir alle zusammen</p>' if finale else ""
    cls = "song song--finale reveal" if finale else "song reveal"
    return (
        f'<article class="{cls}" id="nr-{nr}" data-nr="{nr}">{stamp(s)}{kicker}'
        f'<header class="song__head"><span class="song__nr">{nr}</span><h2 class="song__title">{esc(s["title"])}</h2></header>'
        f'<div class="song__body">{"".join(verses)}</div>'
        f'<p class="song__src">{esc(s["src"])}</p>'
        f"{actions(s)}{info_box(s)}</article>"
    )


def app_data(songs, games):
    slim = []
    for s in songs:
        d = {"nr": s["nr"], "title": s["title"], "type": s["type"], "emoji": s["emoji"]}
        if s.get("year"):
            d["year"] = s["year"]
        if s["type"] == "song":
            d["verses"] = [[ln["t"] for ln in v["lines"] if not ln.get("hint")] for v in s["verses"]]
        slim.append(d)
    data = {"songs": slim, "quiz": games["quiz"], "bingo": games["bingo"]}
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def main():
    songs = json.loads((SRC / "songs.json").read_text("utf-8"))
    games = json.loads((SRC / "games.json").read_text("utf-8"))
    tpl = (SRC / "template.html").read_text("utf-8")
    parts = {
        "FONTS": font_css(),
        "CSS": (SRC / "style.css").read_text("utf-8"),
        "ICONS": icon_sprite(),
        "COVER": "data:image/jpeg;base64," + b64(SRC / "assets" / "cover.jpg"),
        "ORNAMENT": "data:image/jpeg;base64," + b64(SRC / "assets" / "ornament.jpg"),
        "SONGS": "\n".join(song_html(s) for s in songs),
        "DATA": app_data(songs, games),
        "JS": (SRC / "app.js").read_text("utf-8"),
    }
    for name in ICONS:
        parts[f"ICO_{name.upper()}"] = ico(name)
    out = tpl
    for k, v in parts.items():
        out = out.replace("{{" + k + "}}", v)
    leftover = re.findall(r"\{\{[A-Z_]+\}\}", out)
    if leftover:
        raise SystemExit(f"Unersetzte Platzhalter in template.html: {leftover}")
    (ROOT / "index.html").write_text(out, "utf-8")
    print(f"index.html geschrieben ({len(out.encode('utf-8')) // 1024} KB)")


if __name__ == "__main__":
    main()
