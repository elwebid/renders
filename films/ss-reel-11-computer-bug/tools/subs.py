"""Subtitle intervals (same times as CUES in film.js) -> out/subs.json."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [('v1',0.20,2.17,'The first computer bug was a real moth.',1.82),
('v2',2.17,7.24,"On 9 September 1947, Harvard's Mark II relay computer malfunctioned during a test.",4.92),
('v3',7.24,10.07,'Operators traced the fault to Relay 70, Panel F.',2.68),
('v4',10.07,13.48,'A moth was trapped between the contacts, so the relay could not close.',3.26),
('v5',13.48,15.65,'They removed it and taped it into the logbook.',2.02),
('v6',15.65,18.64,'Beside it, they wrote: First actual case of bug being found.',2.84),
('v7',18.64,21.97,'Grace Hopper worked with the team, and she later made the story famous.',3.18),
('v8',21.97,26.20,'But engineers already called faults bugs. Edison used the word in 1878.',4.08),
('v9',26.20,28.85,'What was the strangest bug you ever had to track down?',2.46)]
cues=[]
for cid,t0,t1,text,spoken in CUES:
    hold=t1-t0
    assert hold>=1.8 and hold>=spoken-1e-6,(cid,hold,spoken)
    cues.append({'t0':t0,'t1':t1,'text':text})
os.makedirs(f'{D}/out',exist_ok=True)
json.dump(cues,open(f'{D}/out/subs.json','w'),indent=1)
print(len(cues),'cues ok')
