#!/usr/bin/env python3
"""One-time helper: split the lesson data out of the old single-file index.html
into one JSON file per month in next/data/ (one lesson per line, easy to diff)."""
import json, re, sys, pathlib
src = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'index.html')
out = pathlib.Path('next/data'); out.mkdir(parents=True, exist_ok=True)
html = src.read_text(encoding='utf-8')
m = re.search(r'id="lesson-data">(.*?)</script>', html, re.S)
lessons = json.loads(m.group(1))
by = {}
for l in lessons: by.setdefault(l['date'][:7], []).append(l)
for mon, ls in by.items():
    body = ',\n'.join(json.dumps(l, ensure_ascii=False, separators=(',', ':')) for l in ls)
    (out / f'{mon}.json').write_text('[\n' + body + '\n]\n', encoding='utf-8')
print(len(lessons), 'lessons ->', len(by), 'files')
