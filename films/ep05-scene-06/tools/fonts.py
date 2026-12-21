"""Download self-hosted OFL fonts for ep05-scene-06 into fonts/:
IBM Plex Mono 400/500/600/700, IBM Plex Sans 400/500/600, Source Serif 4 400/600, plus OFL licence texts.
Usage: python -I tools/fonts.py <film_dir>
"""
import sys, os, re, urllib.request, urllib.parse

D = sys.argv[1]
FDIR = os.path.join(D, 'fonts')
os.makedirs(FDIR, exist_ok=True)

latin = ''.join(chr(c) for c in range(32, 127)) + '·×→←−—≠“”’°§…✓'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60).read()

SPECS = [
    ('IBM Plex Mono', 400, 'IBMPlexMono-400.woff2'),
    ('IBM Plex Mono', 500, 'IBMPlexMono-500.woff2'),
    ('IBM Plex Mono', 600, 'IBMPlexMono-600.woff2'),
    ('IBM Plex Mono', 700, 'IBMPlexMono-700.woff2'),
    ('IBM Plex Sans', 400, 'IBMPlexSans-400.woff2'),
    ('IBM Plex Sans', 500, 'IBMPlexSans-500.woff2'),
    ('IBM Plex Sans', 600, 'IBMPlexSans-600.woff2'),
    ('Source Serif 4', 400, 'SourceSerif4-400.woff2'),
    ('Source Serif 4', 600, 'SourceSerif4-600.woff2'),
]

for fam, w, out in SPECS:
    url = 'https://fonts.googleapis.com/css2?family=' + urllib.parse.quote(fam) + f':wght@{w}&text=' + urllib.parse.quote(latin)
    css = get(url).decode('utf-8')
    urls = re.findall(r'url\((https://[^)]+)\)', css)
    assert len(urls) == 1, f'Unexpected CSS for {fam} {w}: {css[:300]}'
    data = get(urls[0])
    open(os.path.join(FDIR, out), 'wb').write(data)
    print(f'{out:28s} {len(data):7d} bytes')

for repo_fam, out in [
    ('ibmplexmono', 'OFL-ibmplexmono.txt'),
    ('ibmplexsans', 'OFL-ibmplexsans.txt'),
    ('sourceserif4', 'OFL-sourceserif4.txt'),
]:
    open(os.path.join(FDIR, out), 'wb').write(
        get(f'https://raw.githubusercontent.com/google/fonts/main/ofl/{repo_fam}/OFL.txt')
    )
print('fonts and OFL licences ready')
