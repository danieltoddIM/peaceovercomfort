"""Convert the approved Design canvas files (*.dc.html) into page content for Next.js.

Usage: python3 scripts/convert-designs.py <folder with Main.dc.html, BookResources.dc.html, BookThankYou.dc.html>

Writes content/<page>.js modules that export the page's CSS and HTML exactly as designed,
with image paths, internal links, loops and forms adapted for the live site.
"""
import json
import re
import sys
from pathlib import Path

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / "content"

IMAGES = {
    "/_blob/0822db4fb720acd50ad31a3bfdd19b58": "/images/book-cover.jpg",
    "/_blob/c279836bd79ba1e50ac6a2363d4c45d9": "/images/daniel-todd.jpg",
    "/_blob/9e44ba98e7c3aabb85d56c0dbf8a3997": "/images/mountain-sunrise.jpg",
    "/_blob/4372d1efea3ef5825dd3c464dcd0b284": "/images/bg-mountains.jpg",
    "/_blob/91747d6fe5846ae1c7880d6d7ed339ea": "/images/bg-glow.jpg",
}

PAGES = {
    "Main": {"out": "sales", "form": "sales"},
    "BookResources": {"out": "bookresources", "form": "bookresources"},
    "BookThankYou": {"out": "bookthankyou", "form": None},
}

FIELDS = {
    "Your first name": ('firstName', 'given-name', True),
    "Your last name": ('lastName', 'family-name', True),
    "you@example.com": ('email', 'email', True),
    "112-1234567-1234567": ('orderNumber', 'off', False),
}


def tracks_from_script(src):
    m = re.search(r"tracks:\s*\[(.*?)\]\s*\}", src, re.S)
    items = []
    for obj in re.findall(r"\{([^{}]*)\}", m.group(1)):
        items.append(dict(re.findall(r"(\w+):\s*'([^']*)'", obj)))
    return items


def expand_loop(html, tracks):
    def repl(m):
        body = m.group(1)
        out = []
        for t in tracks:
            row = body
            for k, v in t.items():
                row = row.replace("{{t.%s}}" % k, v.replace("&", "&amp;"))
            out.append(row)
        return "".join(out)
    return re.sub(r'<sc-for list="\{\{tracks\}\}" as="t"[^>]*>(.*?)</sc-for>', repl, html, flags=re.S)


def convert(name, cfg):
    src = (SRC / f"{name}.dc.html").read_text()
    helmet = re.search(r"<helmet>(.*?)</helmet>", src, re.S).group(1)
    css = "\n".join(re.findall(r"<style>(.*?)</style>", helmet, re.S))
    body = re.search(r"</helmet>(.*?)</x-dc>", src, re.S).group(1).strip()

    # Body-level <style> blocks move into the page CSS; inline scripts are handled by React.
    css += "\n" + "\n".join(re.findall(r"<style>(.*?)</style>", body, re.S))
    body = re.sub(r"<style>.*?</style>\n?", "", body, flags=re.S)
    body = re.sub(r"<script>.*?</script>\n?", "", body, flags=re.S)

    # Hover on form buttons (the design used links inside forms).
    css = css.replace(",form a{", ",form a,form button{").replace(",form a:hover{", ",form a:hover,form button:hover{")

    if "<sc-for" in body:
        body = expand_loop(body, tracks_from_script(src))

    for blob, path in IMAGES.items():
        body = body.replace(blob, path)
        css = css.replace(blob, path)
    assert "/_blob/" not in body + css, f"unmapped image in {name}"

    body = body.replace('data-year=""', "data-year").replace("<span data-year>", '<span data-year="">')

    if cfg["form"]:
        body = body.replace("<form ", f'<form data-funnel-form="{cfg["form"]}" novalidate ', 1)
        for placeholder, (field, auto, required) in FIELDS.items():
            tag = f'<input type="'
            m = re.search(r'<input type="(\w+)" placeholder="%s"' % re.escape(placeholder), body)
            if not m:
                continue
            req = " required" if required else ""
            body = body.replace(m.group(0), f'<input type="{m.group(1)}" name="{field}" autocomplete="{auto}"{req} placeholder="{placeholder}"', 1)
        # The submit control was a link to the thank-you page in the design.
        m = re.search(r'<a href="BookThankYou\.dc\.html" style="([^"]*)"([^>]*)>(.*?)</a>', body, re.S)
        body = body.replace(
            m.group(0),
            f'<button type="submit" style="{m.group(1)}; width: 100%; border: none; cursor: pointer; display: block; -webkit-appearance: none; appearance: none"{m.group(2)}>{m.group(3)}</button>',
        )
    assert ".dc.html" not in body, f"design link left in {name}"
    assert "{{" not in body, f"template value left in {name}"

    title = re.search(r"<title>(.*?)</title>", src).group(1)
    module = (
        "// Generated from the approved design by scripts/convert-designs.py. Edit the design, then re-run.\n"
        f"export const title = {json.dumps(title, ensure_ascii=False)};\n"
        f"export const css = {json.dumps(css, ensure_ascii=False)};\n"
        f"export const html = {json.dumps(body, ensure_ascii=False)};\n"
    )
    (OUT / f"{cfg['out']}.js").write_text(module)
    print(f"{name}: {len(body):,} chars html, {len(css):,} chars css")


OUT.mkdir(exist_ok=True)
for name, cfg in PAGES.items():
    convert(name, cfg)
