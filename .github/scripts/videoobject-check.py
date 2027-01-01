#!/usr/bin/env python3
"""Guard: every VideoObject must carry a valid uploadDate (Google required).
Root cause 1 Jan 2027: static category schema generated without uploadDate
and 17 panel videos had empty publishedAt. Run: videoobject-check.py [root]"""
import json, pathlib, re, sys
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
date_re = re.compile(r'^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$')
total = bad = 0
for p in sorted(root.rglob('*.html')):
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', p.read_text(errors='ignore'), re.S):
        try: d = json.loads(m.group(1))
        except Exception: continue
        for it in (d.get('@graph', [d]) if isinstance(d, dict) else []):
            if isinstance(it, dict) and it.get('@type') == 'VideoObject':
                total += 1
                for f in ('name', 'description', 'thumbnailUrl', 'uploadDate', 'contentUrl'):
                    if not it.get(f):
                        print(f'FAIL {p}: VideoObject missing {f}: {it.get("name")}'); bad += 1
                if it.get('uploadDate') and not date_re.match(str(it['uploadDate'])):
                    print(f'FAIL {p}: bad uploadDate {it["uploadDate"]}'); bad += 1
print(f'VideoObject checked {total}, failures {bad}')
sys.exit(1 if bad or not total else 0)
