# Schreibt die Dateiliste in sw.js neu. Nach JEDER Änderung vor dem Hochladen ausführen, sonst sehen installierte Spiele die alte Fassung.
import hashlib, json, os, re
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = {}
for r, d, fs in os.walk(W):
    d[:] = sorted(x for x in d if x not in ('.git', 'werkzeug', 'node_modules') and not x.startswith('.'))
    for f in sorted(fs):
        q = os.path.join(r, f); p = os.path.relpath(q, W).replace(os.sep, '/')
        if p in ('sw.js', '.nojekyll') or p.endswith('.md') or f.startswith('.'): continue
        b = open(q, 'rb').read(); F[p] = [hashlib.sha256(b).hexdigest()[:12], len(b)]
s = open(W + '/sw.js', encoding='utf8').read()
s, n = re.subn(r'const FILES = \{.*?\};', lambda m: 'const FILES = ' + json.dumps(F, separators=(',', ':')) + ';', s, count=1, flags=re.S); assert n == 1
open(W + '/sw.js', 'w', encoding='utf8').write(s); print(len(F), 'Dateien,', round(sum(v[1] for v in F.values()) / 1e6, 1), 'MB')
