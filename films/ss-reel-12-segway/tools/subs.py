"""Subtitle intervals (same times as CUES in film.js) -> out/subs.json."""
import json, os
D = os.path.dirname(os.path.abspath(__file__)) + '/..'
CUES = [('v1',0.20,3.16,'Meant to replace walking. Almost nobody bought one.',2.92),
('v2',3.16,6.55,"Lean forward to go, back to stop. Dean Kamen's Segway.",3.35),
('v3',6.55,9.16,'It grew from his iBOT self-balancing wheelchair.',2.57),
('v4',9.16,11.37,'For months, it hid as Ginger, and IT.',2.17),
('v5',11.37,15.55,'3 December 2001. Bryant Park, New York.',4.14),
('v6',15.55,18.59,'Price: about $5,000, for trips people could walk.',3.00),
('v7',18.59,22.25,'Hope: 100,000 sales. By 2003, 6,000.',3.62),
('v8',22.25,26.38,'Production ended in 2020. E-scooters kept the balance idea.',4.09),
('v9',26.38,28.60,'Where did you first see one in the wild?',1.84)]
cues=[]
for cid,t0,t1,text,spoken in CUES:
    hold=t1-t0
    assert hold>=1.8 and hold>=spoken-1e-6,(cid,hold,spoken)
    cues.append({'t0':t0,'t1':t1,'text':text})
os.makedirs(f'{D}/out',exist_ok=True)
json.dump(cues,open(f'{D}/out/subs.json','w'),indent=1)
print(len(cues),'cues ok')
