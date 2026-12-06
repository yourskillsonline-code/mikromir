# -*- coding: utf-8 -*-
"""Сборка портативной версии игры: все картинки внутри одного HTML (WebP).

Запуск из папки micromir_game:
    python tools/make_portable.py
Нужен Python 3 и библиотека Pillow.
"""
import os, io, base64, json
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, "index.html")
OUT = os.path.join(ROOT, "МИКРОМИР_портативная.html")
ASSETS_DIR = os.path.join(ROOT, "assets")

html = open(HTML, encoding="utf-8").read()

entries = []
total_png = total_webp = 0
for dirpath, _, files in os.walk(ASSETS_DIR):
    for fn in sorted(files):
        if not fn.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
            continue
        p = os.path.join(dirpath, fn)
        rel = os.path.relpath(p, ROOT).replace("\\", "/")
        total_png += os.path.getsize(p)
        im = Image.open(p)
        im.load()
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGBA")
        if max(im.size) > 1200:
            k = 1200 / max(im.size)
            im = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, format="WEBP", quality=82, method=6, alpha_quality=90)
        data = buf.getvalue()
        total_webp += len(data)
        entries.append((rel, "data:image/webp;base64," + base64.b64encode(data).decode("ascii")))

print("Изображений:", len(entries))
print("PNG: %.1f МБ -> WebP: %.1f МБ" % (total_png / 1048576, total_webp / 1048576))

assets_js = "const __MICROMIR_ASSETS__ = {\n" + ",\n".join(
    json.dumps(k, ensure_ascii=False) + ": " + json.dumps(v) for k, v in entries
) + "\n};"

patch = """<script>
%s
(function () {
  var map = __MICROMIR_ASSETS__;
  function resolve(html) {
    if (typeof html !== 'string' || html.indexOf('assets/') === -1) return html;
    return html.replace(/assets\\/[A-Za-z0-9_./-]+\\.(?:png|jpe?g|webp)/g, function (m) {
      return map[m] || m;
    });
  }
  var htmlDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  Object.defineProperty(Element.prototype, 'innerHTML', {
    configurable: true,
    get: function () { return htmlDesc.get.call(this); },
    set: function (value) { htmlDesc.set.call(this, resolve(value)); }
  });
  var srcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    configurable: true,
    get: function () { return srcDesc.get.call(this); },
    set: function (value) {
      if (typeof value === 'string' && map[value]) value = map[value];
      srcDesc.set.call(this, value);
    }
  });
})();
</script>
""" % assets_js

html = html.replace("</head>", patch + "</head>", 1)
open(OUT, "w", encoding="utf-8").write(html)
print("Портативный HTML: %.1f МБ" % (os.path.getsize(OUT) / 1048576))
