"""Rewrite the QUESTS block (from data/quests/*.json), the daily engine (from shared/daily-words.js)
and the Legal panel (from shared/legal.html) in side-quests/index.html, then build Word Smash+.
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
    for c in s.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n').replace('\r', '\\r').replace('</', '<\\/'):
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


def splice(html, start, end, inner):
    """Replace the one block from start to end with start + inner + end."""
    new, n = re.subn(re.escape(start) + '.*?' + re.escape(end), lambda m: start + inner + end, html, flags=re.S)
    if n != 1 or html.count(start) != 1 or html.count(end) != 1:
        sys.exit('expected exactly one %s ... %s block in %s' % (start, end, page))
    return new


found = {p.stem for p in data.glob('*.json')}
if found != set(ORDER):
    sys.exit('data/quests does not match ORDER: missing %s, extra %s'
             % (sorted(set(ORDER) - found), sorted(found - set(ORDER))))
quests = [json.loads((data / (i + '.json')).read_text(encoding='utf-8')) for i in ORDER]
block = '\nconst QUESTS=[\n%s\n];\n' % ',\n'.join(map(quest, quests))
engine = (root / 'shared' / 'daily-words.js').read_text(encoding='utf-8')

html = page.read_text(encoding='utf-8')
html = splice(html, START, END, block)
html = splice(html, '<!-- daily-words:start -->', '<!-- daily-words:end -->', '\n<script>\n%s</script>\n' % engine)
html = splice(html, '<!-- legal:start -->', '<!-- legal:end -->', '\n' + (root / 'shared' / 'legal.html').read_text(encoding='utf-8'))
page.write_text(html, encoding='utf-8')
print('wrote %d quests to %s' % (len(quests), page.relative_to(root)))
subprocess.run([sys.executable, str(root / 'word-smash-plus' / 'build.py')], check=True)
