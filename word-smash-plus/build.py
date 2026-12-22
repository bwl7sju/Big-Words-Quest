"""Build word-smash-plus/index.html = Word Smash base + Side Quests module.
Run: python3 word-smash-plus/build.py
Quest data and Sage art come from side-quests/index.html, and shared code from shared/, so they are written once."""
import re, pathlib
here = pathlib.Path(__file__).parent
base = (here / 'word-smash-base.html').read_text(encoding='utf-8')
mod = (here / 'sq-module.html').read_text(encoding='utf-8')
sq = (here.parent / 'side-quests' / 'index.html').read_text(encoding='utf-8')

def part(name):
    return re.search(r'<!--%s-->\n(.*?)<!--/%s-->' % (name, name), mod, re.S).group(1)

quests = re.search(r'const QUESTS=(\[.*?\n\]);', sq, re.S).group(1)
sage = re.search(r'const SAGE=`(.*?)`;', sq, re.S).group(1).replace('class="sage"', 'class="sq-sage"')
magic = (here.parent / 'shared' / 'sage-magic.html').read_text(encoding='utf-8')
daily = '<script>\n%s</script>\n' % (here.parent / 'shared' / 'daily-words.js').read_text(encoding='utf-8')
js = daily + magic + part('JS').replace('/*QUESTS*/', quests).replace('/*SAGE*/', sage)

def swap(s, old, new):
    assert s.count(old) == 1, 'expected exactly one: ' + old[:70]
    return s.replace(old, new)

def splice(s, start, end, inner):
    """Replace the one block from start to end with start + inner + end."""
    assert s.count(start) == 1 and s.count(end) == 1, 'expected exactly one %s ... %s block' % (start, end)
    new, n = re.subn(re.escape(start) + '.*?' + re.escape(end), lambda m: start + inner + end, s, flags=re.S)
    assert n == 1, 'expected exactly one %s ... %s block' % (start, end)
    return new

SEARCH = ('<meta name="claude:search" content="Word Smash, a word game of Greek, Latin and English prefixes and suffixes '
          'with a free daily puzzle, Root Hunt, Frankenword and a free Astronomy Side Quest. Word Smash+ members unlock 39 subject '
          'vocabulary trivia quests where Sage the Owl casts wizard spells and earns a pentagon of stars: all at once yearly, or one new quest each month. '
          'Dark plum night look with yellow tiles, like a daily word puzzle or vocabulary quiz app.">')
s = base
s = splice(s, '<!-- legal:start -->', '<!-- legal:end -->', '\n' + (here.parent / 'shared' / 'legal.html').read_text(encoding='utf-8'))
s = swap(s, '<title>Big Words Quest: Word Smash</title>', '<title>Big Words Quest: Word Smash</title>\n' + SEARCH)
s = swap(s, '<a href="#frankenword" data-v="frankenword">Frankenword</a>',
         '<a href="#frankenword" data-v="frankenword">Frankenword</a><a href="#side-quests" data-v="side-quests">Side Quests</a>')
s = swap(s, '<a class="mode" href="#plus"><h3>Word Smash+</h3><p>No ads and test-prep packs.</p></a>',
         '<a class="mode" href="#side-quests"><h3>Side Quests</h3><p>39 subject quests with Sage the Wizard. Astronomy is free; Word Smash+ members get the rest.</p></a>'
         '<a class="mode" href="#plus"><h3>Word Smash+</h3><p>No ads and all Side Quests.</p></a>')
s = swap(s, '<li>Test-prep packs: SAT, GRE, LSAT and medical terms</li>',
         '<li>Side Quests: all 39 with yearly, or a new one every month with monthly</li>')
s = swap(s, '<button class="btn-main" style="width:100%;margin-top:16px;opacity:.7;cursor:not-allowed" aria-disabled="true">Coming soon</button>',
         '<div id="sqPlus"></div>')
s = swap(s, '   <p class="sample" style="margin-top:8px">Subscriptions open when the app launches. Prices shown are placeholders.</p>\n', '')
s = swap(s, '</head>', part('CSS') + '</head>')
s = swap(s, '</main>', part('HTML') + '</main>')
s = swap(s, '<script>\n{\nconst SRC', js + '<script>\n{\nconst SRC')
s = swap(s, 'const VIEWS = ["home","play","root-hunt","frankenword","leagues","profile","plus"];',
         'const VIEWS = ["home","play","root-hunt","frankenword","leagues","profile","plus","side-quests","sq"];')
s = swap(s, 'function route(){ const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";',
         'function route(){ let h = location.hash.slice(1); if (h.startsWith("sq-")) { if (window.SQ && SQ.owns(h.slice(3))) h = "sq"; else { location.replace("#side-quests"); return; } } '
         'const v = VIEWS.includes(h) ? h : "home";')
s = swap(s, 'if (a.dataset.v === v) a.setAttribute', 'if (a.dataset.v === (v === "sq" ? "side-quests" : v)) a.setAttribute')
s = swap(s, 'if (v === "root-hunt") rhInit(); window.scrollTo(0,0); }',
         'if (v === "root-hunt") rhInit(); if (v === "side-quests") SQ.hub(); if (v === "sq") SQ.quest(location.hash.slice(4)); if (v === "plus") SQ.plus(); window.scrollTo(0,0); }')
assert 'test-prep' not in s.lower()
(here / 'index.html').write_text(s, encoding='utf-8')
print('built', len(s), 'bytes')
