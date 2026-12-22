"""Download Barlow Condensed fonts (SIL OFL 1.1) from github.com/google/fonts for films/ep06-scene-02/."""
import os, sys, urllib.request

D = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = os.path.join(D, 'fonts')
os.makedirs(F, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120 Safari/537.36'}

for w in ('Regular', 'Medium', 'SemiBold', 'Bold'):
    p = os.path.join(F, f'BarlowCondensed-{w}.ttf')
    if not os.path.exists(p):
        url = f'https://github.com/google/fonts/raw/main/ofl/barlowcondensed/BarlowCondensed-{w}.ttf'
        data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        open(p, 'wb').write(data)
        print('fetched', p, len(data), 'bytes')
    else:
        print('exists', p)
print('fonts ok')
