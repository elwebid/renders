"""Fetch self-hosted OFL fonts (IBM Plex Mono, IBM Plex Sans, Source Serif 4) from Google Fonts into fonts/.
Usage: python -I tools/fonts.py <film_dir>"""
import sys, os, re, urllib.request, urllib.parse

D = sys.argv[1]
OUT = os.path.join(D, 'fonts')
os.makedirs(OUT, exist_ok=True)
latin = ''.join(chr(c) for c in range(32, 127)) + '°′″·×→−—–’‘“”•©≥≤±'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'

def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60).read()

SPECS = [
    ('IBM Plex Mono', 400, 'IBMPlexMono-400.woff2'),
    ('IBM Plex Mono', 500, 'IBMPlexMono-500.woff2'),
    ('IBM Plex Mono', 600, 'IBMPlexMono-600.woff2'),
    ('IBM Plex Sans', 400, 'IBMPlexSans-400.woff2'),
    ('IBM Plex Sans', 500, 'IBMPlexSans-500.woff2'),
    ('IBM Plex Sans', 600, 'IBMPlexSans-600.woff2'),
    ('Source Serif 4', 400, 'SourceSerif4-400.woff2'),
    ('Source Serif 4', 600, 'SourceSerif4-600.woff2'),
]

for fam, w, fn in SPECS:
    url = 'https://fonts.googleapis.com/css2?family=' + urllib.parse.quote(fam) + f':wght@{w}&text=' + urllib.parse.quote(latin)
    css = get(url).decode('utf-8')
    urls = re.findall(r'url\((https://[^)]+)\)', css)
    assert urls, f'no font url in {css[:300]}'
    data = get(urls[0])
    with open(os.path.join(OUT, fn), 'wb') as f:
        f.write(data)
    print(fn, len(data), 'bytes')

for fam, fn in (
    ('ibmplexmono', 'OFL-ibmplexmono.txt'),
    ('ibmplexsans', 'OFL-ibmplexsans.txt'),
    ('sourceserif4', 'OFL-sourceserif4.txt'),
):
    data = get(f'https://raw.githubusercontent.com/google/fonts/main/ofl/{fam}/OFL.txt')
    with open(os.path.join(OUT, fn), 'wb') as f:
        f.write(data)

for sub, fn in (
    ('ibmplexmono/IBMPlexMono-Regular.ttf', 'IBMPlexMono-Regular.ttf'),
    ('ibmplexmono/IBMPlexMono-Medium.ttf', 'IBMPlexMono-Medium.ttf'),
    ('ibmplexmono/IBMPlexMono-Bold.ttf', 'IBMPlexMono-Bold.ttf'),
    ('ibmplexsans/IBMPlexSans%5Bwdth,wght%5D.ttf', 'IBMPlexSans-VF.ttf'),
    ('sourceserif4/SourceSerif4%5Bopsz,wght%5D.ttf', 'SourceSerif4-VF.ttf'),
):
    try:
        data = get(f'https://github.com/google/fonts/raw/main/ofl/{sub}')
        with open(os.path.join(OUT, fn), 'wb') as f:
            f.write(data)
        print(fn, len(data), 'bytes')
    except Exception as e:
        print('optional ttf skip:', fn, e)

print('fonts ready')
