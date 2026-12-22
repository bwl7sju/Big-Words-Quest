"""Rewrite the QUESTS block in side-quests/index.html from data/quests/*.json, then build Word Smash+.
Run: python3 tools/build-quests.py"""
import json, pathlib, re, subprocess, sys

root = pathlib.Path(__file__).resolve().parent.parent
page = root / 'side-quests' / 'index.html'
data = root / 'data' / 'quests'
START, END = '/*QUESTS:start*/', '/*QUESTS:end*/'
# Order of the quests on the page.
ORDER = '''geology earth-science chemistry biology engineering architecture women-artists men-artists
finance cities countries american-history european-history asian-history pop-80s pop-90s pop-2000s
animals insects birds physics biophysics genetics microbiology meteorology zoology ecology
environmental-science astronomy astrology mathematics logic statistics computer-science psychology
sociology anthropology economics geography'''.split()


def js(s):
    """Single-quoted JS string, non-ASCII as \\uXXXX."""
    out = []
    for c in s.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n').replace('</', '<\\/'):
        if ord(c) < 128:
            out.append(c)
        else:
            b = c.encode('utf-16-be')
            out += ['\\u%04X' % int.from_bytes(b[i:i + 2], 'big') for i in range(0, len(b), 2)]
    return "'" + ''.join(out) + "'"


def entry(e):
    fields = [e['word'], e['meaning']]
    if 'q' in e:
        fields += [e['q'], *e['a'], e['spell']]
    return '[' + ','.join(map(js, fields)) + ']'


def quest(q):
    head = ','.join('%s:%s' % (k, js(q[k])) for k in ('id', 'name', 'grp', 'c', 'blurb'))
    src = ','.join('{title:%s,url:%s}' % (js(s['title']), js(s['url'])) for s in q['src'])
    return '{%s,src:[%s],w:[\n%s]}' % (head, src, ',\n'.join(map(entry, q['w'])))


found = {p.stem for p in data.glob('*.json')}
if found != set(ORDER):
    sys.exit('data/quests does not match ORDER: missing %s, extra %s'
             % (sorted(set(ORDER) - found), sorted(found - set(ORDER))))
quests = [json.loads((data / (i + '.json')).read_text(encoding='utf-8')) for i in ORDER]
block = '%s\nconst QUESTS=[\n%s\n];\n%s' % (START, ',\n'.join(map(quest, quests)), END)

html = page.read_text(encoding='utf-8')
assert html.count(START) == 1 and html.count(END) == 1, 'expected one QUESTS block in ' + str(page)
html = re.sub(re.escape(START) + '.*?' + re.escape(END), lambda m: block, html, flags=re.S)
page.write_text(html, encoding='utf-8')
print('wrote %d quests to %s' % (len(quests), page.relative_to(root)))
subprocess.run([sys.executable, str(root / 'word-smash-plus' / 'build.py')], check=True)
