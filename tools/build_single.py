#!/usr/bin/env python3
"""Build next/bedtime-single.html: the new site as ONE shareable file
(CSS, JS and all lesson data inlined). Run from the repo root."""
import json, glob, pathlib
n = pathlib.Path('next')
lessons = []
for f in sorted(glob.glob('next/data/*.json')): lessons += json.load(open(f, encoding='utf-8'))
html = (n/'index.html').read_text(encoding='utf-8')
css = (n/'style.css').read_text(encoding='utf-8')
js = (n/'app.js').read_text(encoding='utf-8')
data = json.dumps(lessons, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '</style>')
html = html.replace('<script src="app.js"></script>', '<script>window.LESSONS=' + data + ';</script>\n<script>\n' + js + '</script>')
(n/'bedtime-single.html').write_text(html, encoding='utf-8')
print('wrote next/bedtime-single.html', len(html)//1024, 'KB,', len(lessons), 'lessons')
