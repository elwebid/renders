"""Subtitle intervals (same times as CUES in film.js) -> out/subs.json."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [('v1',0.2,3.3,'People once said I love you in numbers: 143.',2.886),('v2',3.3,6.2,'A pager only showed digits, so users invented a code.',2.709),('v3',6.2,10.4,'Al Gross patented the first telephone pager in 1949, for doctors.',3.991),('v4',10.4,12.75,"Motorola's Pageboy made beepers mass-market.",2.165),('v5',12.75,16.3,'By the 1990s pagers were everywhere, and 143 was famous.',3.356),('v6',16.3,20.25,'143 counted the letters. Flip 07734 over and it reads hello.',3.748),('v7',20.25,25.65,'Texting took over, but hospitals kept theirs: about 130,000 in the NHS in 2019.',5.162),('v8',25.65,28.0,"What code did you send to someone's pager?",1.966)]
cues=[]
for cid,t0,t1,text,spoken in CUES:
    hold=t1-t0
    assert hold>=1.8 and hold>=spoken-1e-6,(cid,hold,spoken)
    cues.append({'t0':t0,'t1':t1,'text':text})
os.makedirs(f'{D}/out',exist_ok=True)
json.dump(cues,open(f'{D}/out/subs.json','w'),indent=1)
print(len(cues),'cues ok')
