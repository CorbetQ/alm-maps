"""Contrôle du catalogue, des liens et des photos lues par l’atlas dans le PDF V9."""
import json
from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
docs = root / 'docs'
index = (docs/'README.md').read_text()
catalog = json.loads((docs/'rapports.json').read_text())
paths = {r['fichier'] for r in catalog}
assert len(catalog) == len(paths) == len({r['version'] for r in catalog})
assert paths == {p.relative_to(docs).as_posix() for p in docs.rglob('*.pdf')}
assert f"{len(paths)} PDF · {sum(r['pages'] for r in catalog)} pages" in index
for link in re.findall(r'\]\(([^)#]+)\)', index):
    if '://' not in link:
        assert (docs / link).exists(), link
for r in catalog:
    path = r['fichier']
    assert re.fullmatch(r'(?:(?:versions|atlas)/)?[A-Za-z0-9._-]+\.pdf', path), path
    assert f"]({path}) | {r['pages']} | {r['resume']}" in index, path
    raw = (docs / path).read_bytes()
    assert raw.startswith(b'%PDF-') and raw.rstrip().endswith(b'%%EOF'), path
    assert b'.chatgpt.site' not in raw.lower(), path

atlas = root/'app/src/main/assets/atlas'
original = (atlas/'rapport-v9.pdf').read_bytes()
public = (docs/'atlas/rapport-v9.pdf').read_bytes()
visits = json.loads((atlas/'data/visites.json').read_text())
count = 0
for visit in visits:
    for start, n in visit['images'].values():
        image = public[start:start+n]
        assert len(image) == n and image == original[start:start+n], visit['id']
        assert image.startswith(b'\xff\xd8'), visit['id']
        count += 1
print(len(catalog), 'rapports,', len(visits), 'visites,', count, 'images V9 identiques au lot de référence.')
