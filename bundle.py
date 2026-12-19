#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
把 wuwei-h5 打成单文件 HTML：将 assets/js/data.js、assets/js/app.js 内联进 index.html，
并把其中引用的所有 assets/ 资源路径替换为 base64 data URI。
产物：wuwei-h5-standalone.html（单文件，双击即可打开）。
"""
import base64
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
INDEX = os.path.join(ROOT, "index.html")
DATA_JS = os.path.join(ROOT, "assets", "js", "data.js")
APP_JS = os.path.join(ROOT, "assets", "js", "app.js")
OUT = os.path.join(ROOT, "..", "wuwei-h5-standalone.html")

MIME = {
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".mp4": "video/mp4",
    ".mp3": "audio/mpeg",
}

# 用到的全部资源路径（相对项目根），从两个 JS 文件里 grep 出来
RESOURCES = set()
for js in (DATA_JS, APP_JS):
    with open(js, "r", encoding="utf-8") as f:
        txt = f.read()
    for m in re.findall(r"assets/[a-zA-Z0-9_./-]+", txt):
        # 只保留真实文件路径（有扩展名），跳过 assets/audio/ 这类目录片段
        if os.path.splitext(m)[1]:
            RESOURCES.add(m)

def to_data_uri(rel):
    p = os.path.join(ROOT, rel.replace("/", os.sep))
    if not os.path.exists(p):
        print("[WARN] 缺失文件:", rel)
        return None
    with open(p, "rb") as f:
        data = f.read()
    ext = os.path.splitext(rel)[1].lower()
    mime = MIME.get(ext, "application/octet-stream")
    b64 = base64.b64encode(data).decode("ascii")
    return f"data:{mime};base64,{b64}"

print("读取 index.html ...")
with open(INDEX, "r", encoding="utf-8") as f:
    html = f.read()

print("读取 data.js / app.js ...")
with open(DATA_JS, "r", encoding="utf-8") as f:
    data_js = f.read()
with open(APP_JS, "r", encoding="utf-8") as f:
    app_js = f.read()

# 先把两个 JS 里的资源路径替换成 data URI
print("内联资源（共 %d 个文件）..." % len(RESOURCES))
cache = {}
for rel in sorted(RESOURCES, key=len, reverse=True):  # 长路径优先，避免前缀误替换
    uri = to_data_uri(rel)
    if uri is None:
        continue
    cache[rel] = uri

def replace_assets(js):
    for rel, uri in cache.items():
        js = js.replace(rel, uri)
    return js

data_js = replace_assets(data_js)
app_js = replace_assets(app_js)

# 把 <script src="assets/js/data.js"> 等标签替换成内联 <script>
html = html.replace(
    '<script src="assets/js/data.js"></script>',
    '<script>\n' + data_js + '\n</script>'
)
html = html.replace(
    '<script src="assets/js/app.js"></script>',
    '<script>\n' + app_js + '\n</script>'
)

print("写出单文件 ...")
with open(OUT, "w", encoding="utf-8") as f:
    f.write(html)

size = os.path.getsize(OUT)
print("完成: %s (%.2f MB)" % (OUT, size / 1024 / 1024))
