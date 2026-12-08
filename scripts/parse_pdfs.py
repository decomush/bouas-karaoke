"""Lê os PDFs do catálogo (NACIONAL / INTERNACIONAL) e gera data/songs.json.
Uso: python3 scripts/parse_pdfs.py NACIONAL.pdf INTERNACIONAL.pdf [saida.json]
Requer pdftotext (poppler-utils)."""
import json, re, subprocess, sys, unicodedata
from datetime import date

LINE = re.compile(r'^\s*(?P<artist>\S.*?)\s{2,}(?P<code>\d{3,6})\s+(?P<title>\S.*?)\s*$')
LINE1 = re.compile(r'^\s*(?P<artist>\S.*?)\s+(?P<code>\d{4,6})\s+(?P<title>\S.*?)\s*$')
# artista longo colado no código: "...Orchestra62869 I've Got..."
LINE2 = re.compile(r'^\s*(?P<artist>\S.*?\D)(?P<code>\d{5})\s+(?P<title>\S.*?)\s*$')
# linha só com código e título (artista veio na linha anterior)
CONT = re.compile(r'^\s{10,}(?P<code>\d{4,6})\s*(?P<title>\S.*?)\s*$')
CONTRACTION = re.compile(r"(?<=[A-Za-z])(['’`])(S|T|M|D|Ll|LL|Ve|VE|Re|RE)\b")
SKIP = re.compile(r'^\s*(TAURUS KARAOK|\(\d\d\)|Intérprete\s+Código|\d+\s*$|$)')

# correções de linhas que o PDF quebra de um jeito impossível de ler sozinho
OVERRIDES = {('71477', 'I'): {'title': 'The South',
             'artist': 'The Cadillac Three, Florida Georgia Line, Dierks Bentley, Mike Eli'}}

def fix_case(s):
    s = s.replace('\\_', "'").replace('`', "'").replace('_S ', "'S ")
    letters = [c for c in s if c.isalpha()]
    if letters and sum(c.isupper() for c in letters) / len(letters) > 0.9 and len(letters) > 3:
        s = ' '.join(w[:1].upper() + w[1:].lower() for w in s.split(' '))
    s = CONTRACTION.sub(lambda m: "'" + m[2].lower(), s)
    return re.sub(r'\s+', ' ', s).strip()

def parse(pdf, cat):
    txt = subprocess.run(['pdftotext', '-layout', pdf, '-'], capture_output=True, text=True, check=True).stdout
    out, bad, pending = [], [], None
    for ln in txt.splitlines():
        ln = ln.replace('\f', '')
        if SKIP.match(ln):
            continue
        c = CONT.match(ln)
        if c and pending:
            out.append({'code': c['code'], 'title': fix_case(c['title']), 'artist': fix_case(pending), 'cat': cat})
            pending = None; continue
        m = LINE.match(ln) or LINE1.match(ln) or LINE2.match(ln)
        if not m:
            if not ln.startswith(' '):
                pending = ln.strip()
            bad.append(ln); continue
        pending = None
        out.append({'code': m['code'], 'title': fix_case(m['title']), 'artist': fix_case(m['artist']), 'cat': cat})
    return out, bad

def main():
    nac, intl = sys.argv[1], sys.argv[2]
    dest = sys.argv[3] if len(sys.argv) > 3 else 'data/songs.json'
    songs, bad = [], []
    for pdf, cat in ((nac, 'N'), (intl, 'I')):
        s, b = parse(pdf, cat); songs += s; bad += [(cat, x) for x in b]
    seen, uniq = set(), []
    for s in songs:
        k = (s['code'], s['cat'])
        if k in seen: continue
        seen.add(k); s.update(OVERRIDES.get(k, {})); uniq.append(s)
    # formato compacto: [código, título, artista, categoria]
    rows = [[s['code'], s['title'], s['artist'], s['cat']] for s in uniq]
    with open(dest, 'w', encoding='utf-8') as f:
        f.write('{"updated":"%s","fields":["code","title","artist","cat"],"songs":[\n' % date.today().isoformat())
        f.write(',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows))
        f.write('\n]}\n')
    bad = [(c, x) for c, x in bad if not any(x.strip().startswith(s['artist'][:12]) for s in uniq[-1:])]
    print(f'{len(uniq)} músicas ({sum(s["cat"]=="N" for s in uniq)} N, {sum(s["cat"]=="I" for s in uniq)} I); '
          f'{len(songs)-len(uniq)} duplicadas; {len(bad)} linhas não reconhecidas', file=sys.stderr)
    for cat, x in bad[:40]:
        print(' ?', cat, repr(x), file=sys.stderr)

if __name__ == '__main__':
    main()
